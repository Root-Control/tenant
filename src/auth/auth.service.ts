import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { normalizeIdentifier } from '../common/normalize';
import { UnauthorizedError } from '../common/errors';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  async register(data: {
    email: string;
    username?: string | null;
    password: string;
    has_admin_role?: boolean;
    metadata?: Record<string, any>;
  }) {
    const user = await this.usersService.create({
      ...data,
      service: 'regnum',
    });

    return {
      id: user._id.toString(),
      service: user.service,
      email: user.email,
      username: user.username,
      has_admin_role: user.has_admin_role,
      is_migrated: user.is_migrated,
      provider_user_id: user.provider_user_id,
      metadata: user.metadata,
    };
  }

  async login(email: string, password: string) {
    const normalized = normalizeIdentifier(email);
    const user = await this.usersService.findByEmailOrUsername(
      'regnum',
      normalized,
    );

    if (!user) {
      throw new UnauthorizedError('INVALID_CREDENTIALS');
    }

    const isValid = await this.usersService.verifyPassword(user, password);

    if (!isValid) {
      throw new UnauthorizedError('INVALID_CREDENTIALS');
    }

    const payload = {
      sub: user._id.toString(),
      service: user.service,
      email: user.email,
    };

    const access_token = this.jwtService.sign(payload);

    return {
      access_token,
      user: {
        id: user._id.toString(),
        service: user.service,
        email: user.email,
        username: user.username,
        has_admin_role: user.has_admin_role,
        is_migrated: user.is_migrated,
        provider_user_id: user.provider_user_id,
        metadata: user.metadata,
      },
    };
  }

  async passwordCheck(email: string, password: string) {
    const normalized = normalizeIdentifier(email);
    const user = await this.usersService.findByEmailOrUsername(
      'regnum',
      normalized,
    );

    if (!user) {
      throw new UnauthorizedError('LEGACY_AUTH_FAILED');
    }

    const isValid = await this.usersService.verifyPassword(user, password);

    if (!isValid) {
      throw new UnauthorizedError('LEGACY_AUTH_FAILED');
    }

    return {
      user_id: user._id.toString(),
      has_admin_role: user.has_admin_role,
      provider_user_id: user.provider_user_id,
      is_migrated: user.is_migrated,
      metadata: user.metadata,
    };
  }

  async validateUser(userId: string) {
    const user = await this.usersService.findById('regnum', userId);
    if (!user) {
      return null;
    }
    return {
      id: user._id.toString(),
      service: user.service,
      email: user.email,
      username: user.username,
      has_admin_role: user.has_admin_role,
      is_migrated: user.is_migrated,
      provider_user_id: user.provider_user_id,
      metadata: user.metadata,
    };
  }
}
