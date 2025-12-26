import { PrismaService } from './../prisma/prisma.service';
import {
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(private prismaService: PrismaService) {}

  async create(createUserDto: CreateUserDto) {
    //check if user with email already exists
    const existingUser = await this.prismaService.user.findUnique({
      where: { email: createUserDto.email },
    });

    if (existingUser) {
      throw new UnprocessableEntityException(
        'User with this email already exists',
      );
    }

    //create hash password
    const salt = await bcrypt.genSalt();
    const hashedPassword = await bcrypt.hash(createUserDto.password, salt);

    //create user
    const user = await this.prismaService.user.create({
      data: {
        email: createUserDto.email,
        password: hashedPassword,
        role: "USER"
      },
    });

    createUserDto.email = '';
    createUserDto.password = '';

    return user;
  }

  findAll() {
    return this.prismaService.user.findMany();
  }

  async findOne(id: string) {
    //check if user exists
    const user = await this.prismaService.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async update(id: string, updateUserDto: UpdateUserDto) {
    //check if user exists
    const user = await this.prismaService.user.findUnique({ where: { id } });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const data: any = {};

    // Only hash password if provided
    if (updateUserDto.password) {
      const salt = await bcrypt.genSalt();
      data.password = await bcrypt.hash(updateUserDto.password, salt);
    }

    if ('isVerified' in updateUserDto) {
      data.isVerified = updateUserDto['isVerified'];
    }

    return this.prismaService.user.update({
      where: { id },
      data,
    });
  }

  async remove(id: string) {
    //check if user exists
    const user = await this.prismaService.user.findUnique({ where: { id } });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    try {
      return await this.prismaService.user.delete({ where: { id } });
    } catch (err: any) {
      // Prisma throws P2025 when record to delete does not exist
      if (err?.code === 'P2025') {
        throw new NotFoundException('User not found');
      }
      throw err;
    }
  }

  findByEmail(email: string) {
    return this.prismaService.user.findUnique({
      where: { email: email },
    });
  }

}