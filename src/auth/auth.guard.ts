import { PrismaService } from './../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { CastAbilityService } from 'src/casl/cast-ability/cast-ability.service';
import { Request } from 'express';

@Injectable()
export class AuthGuard implements CanActivate {

  constructor(
    private JwtService: JwtService,
    private PrismaService: PrismaService,
    private AbilityService: CastAbilityService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request: Request = await context.switchToHttp().getRequest();
    const token = request.headers["authorization"]?.split(" ")[1];
    
    if (!token) {
      throw new UnauthorizedException("Invalid Token");
    }

    try {
      const payload = await this.JwtService.verifyAsync(token, {
        algorithms: ['HS256'],
      });

      const user = await this.PrismaService.user.findUnique({
        where: { id: payload.id }
      })

      if (!user) {
        throw new UnauthorizedException("User not found");
      }

      (request as any).user = user;
      this.AbilityService.createForUser(user);

      return true;
    } catch (err) {
      console.error(err);
      throw new UnauthorizedException("Invalid token", { cause: err});
    }

    return false;
  }
}