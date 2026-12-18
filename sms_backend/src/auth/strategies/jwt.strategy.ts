import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

import { UsersService } from '../../users/users.service';
import { UserEntity } from '../../users/entities/user.entity';
import { getJwtSecret } from '../jwt-secret';

export interface JwtPayload {
  sub: number;
  email: string;
  role_id: number;
  username: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    configService: ConfigService,
    private readonly usersService: UsersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: getJwtSecret(configService),
    });
  }

  async validate(payload: JwtPayload): Promise<UserEntity> {
    const user = await this.usersService
      .findById(payload.sub)
      .catch(() => null);

    if (!user || user.status !== 'Active') {
      throw new UnauthorizedException('Your session is no longer valid');
    }

    return user;
  }
}
