import { Body, Controller, HttpStatus, Post, Req, Res } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterLoginDto } from './dto/registerLogin.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  async register(@Body() RegisterDto: RegisterLoginDto) {
    return this.authService.register(RegisterDto);
  }

  @Post('login')
  async login(@Body() LoginDto: RegisterLoginDto, @Res() res) {
    const result = await this.authService.login(LoginDto);
    //save cookies

    res.cookie('refreshToken', result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV ? 'none' : 'lax',
      maxAge: 30 * 24 * 60 * 60 * 1000, //30 days
      path: '/',
      domain: process.env.NODE_ENV ? '.' + process.env.DOMAIN : 'localhost',
    });

    return res.status(200).json(result);
  }

  //change the isVerified to true
  @Post('confirm')
  async confirmEmail(@Body('token') token: string) {
    return this.authService.confirmEmail(token);
  }

  //send verification email
  @Post('verify-email')
  async verifyEmail(@Body('email') email: string) {
    return this.authService.verifyEmail(email);
  }

  @Post('forgot-password')
  async forgotPassword(@Body('email') email: string) {
    return this.authService.forgotPassword(email);
  }

  @Post('reset-password')
  async resetPassword(
    @Body('token') token: string,
    @Body('newPassword') newPassword: string,
  ) {
    return this.authService.resetPassword(token, newPassword);
  }

  @Post('refresh-token')
  async refreshToken(@Res() res, @Req() req) {
    return this.authService.refreshToken(res, req);
  }
}
