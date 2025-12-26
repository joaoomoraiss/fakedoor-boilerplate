import { MailService } from 'src/mail/mail.service';
import { ConfigService } from '@nestjs/config';
import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcrypt';

import { Request, Response } from 'express';
import { RegisterLoginDto } from './dto/registerLogin.dto';
import { UsersService } from 'src/users/users.service';
import { InvalidTokenException } from './exceptions/token-not-found.exception';
import { UserNotFoundException } from './exceptions/user-not-found.exception';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private configService: ConfigService,
    private mailService: MailService,
  ) {}

  async register(RegisterDto: RegisterLoginDto) {
    const user = await this.usersService.create({
      email: RegisterDto.email,
      password: RegisterDto.password
    });

    const confirmToken = await this.jwtService.signAsync(
      { id: user.id },
      { secret: this.configService.get<string>('JWT_SECRET'), expiresIn: '1d' },
    );

    await this.mailService.sendUserConfirmation(user.email, confirmToken);
  }

  async login(LoginDto: RegisterLoginDto) {
    const user = await this.usersService.findByEmail(LoginDto.email);

    if (!user) {
      throw new Error('Invalid credentials');
    }

    //add provider and if user has password when implement the google login

    const isValidPassword = await bcrypt.compare(
      LoginDto.password,
      user.password,
    );

    if (!isValidPassword) {
      throw new Error('Invalid credentials');
    }

    //get tokens
    const { token, refreshToken } = await this.generateJwtToken(
      user.id,
      user.role,
    );

    return { token, refreshToken };
  }

  async confirmEmail(token: string) {
    //change verified to true
    let userId: string;

    //get token data
    try {
      const jwtData = await this.jwtService.verifyAsync(token, {
        secret: this.configService.get<string>('JWT_SECRET'),
      });

      userId = jwtData.id;
    } catch (error) {
      throw new InvalidTokenException();
    }

    // change user isVerified to true
    const user = await this.usersService.findOne(userId);

    if (!user) {
      throw new UserNotFoundException();
    }

    await this.usersService.update(user.id, { isVerified: true });
  }

  async verifyEmail(email: string) {
    //send email with confirmation link
    const user = await this.usersService.findByEmail(email);

    if (!user) {
      throw new UserNotFoundException();
    }

    const confirmToken = await this.jwtService.signAsync(
      { id: user.id },
      { secret: this.configService.get<string>('JWT_SECRET'), expiresIn: '1d' },
    );

    await this.mailService.sendUserConfirmation(user.email, confirmToken);
  }

  async forgotPassword(email: string) {
    //send email with reset link
    const user = await this.usersService.findByEmail(email);

    if (!user) {
      throw new UserNotFoundException();
    }

    const resetToken = await this.jwtService.signAsync(
      { id: user.id },
      { secret: this.configService.get<string>('JWT_FORGOT_SECRET'), expiresIn: '1h' },
    );

    await this.mailService.sendPasswordReset(user.email, resetToken);
  }

  async resetPassword(token: string, newPassword: string) {
    let userId: string;

    try {
      const jwtData = await this.jwtService.verifyAsync(token, {
        secret: this.configService.get<string>('JWT_FORGOT_SECRET'),
      });
      

      userId = jwtData.id;
    } catch (error) {
      throw new InvalidTokenException();
    }

    const user = await this.usersService.findOne(userId);

    if (!user) {
      throw new UserNotFoundException();
    }

    //add session delete

    await this.usersService.update(user.id, { password: newPassword });
  }

  async refreshToken(res: Response, req: Request) {
    const refreshToken = req.cookies.refreshToken;

    if (!refreshToken) {
      throw new InvalidTokenException();
    }

    let userId: string;

    try {
      const jwtData = await this.jwtService.verifyAsync(refreshToken, {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
      });

      userId = jwtData.id;
    } catch (error) {
      throw new InvalidTokenException();
    }

    const user = await this.usersService.findOne(userId);

    if (!user) {
      throw new UserNotFoundException();
    }

    //get tokens
    const { token, refreshToken: newRefreshToken } =
      await this.generateJwtToken(user.id, user.role);

    //save cookies
    res.cookie('refreshToken', newRefreshToken, {
      httpOnly: true,
      secure: this.configService.get<string>('NODE_ENV') === 'production',
      sameSite: this.configService.get<string>('NODE_ENV') ? 'none' : 'lax',
      maxAge: 30 * 24 * 60 * 60 * 1000, //30 days
      path: '/',
      domain: this.configService.get<string>('NODE_ENV') ? '.' + this.configService.get<string>('DOMAIN') : 'localhost',
    });

    return { token, refreshToken };
  }

  logout() {
    //session delete
    return 'This action logs out a user';
  }

  async generateJwtToken(id, role) {
    const [token, refreshToken] = await Promise.all([
      await this.jwtService.signAsync(
        {
          id: id,
          role: role,
          //sessionId: user.sessionId
        },
        { secret: this.configService.get<string>('JWT_SECRET'), expiresIn: '7d' },
      ),
      await this.jwtService.signAsync(
        {
          id: id,
          role: role,
          //sessionId: user.sessionId
        },
        { secret: this.configService.get<string>('JWT_REFRESH_SECRET'), expiresIn: '30d' },
      ),
    ]);

    return { token, refreshToken };
  }
}