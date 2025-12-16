import {
  Controller,
  Get,
  Patch,
  Body,
  Query,
  Req,
  UseGuards,
  HttpCode,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request } from 'express';
import { NetworkContextGuard } from './guards/network-context.guard';
import { MarkMigratedDto } from './dto/mark-migrated.dto';
import { UsersService } from '../users/users.service';

@Controller('internal')
@UseGuards(NetworkContextGuard)
export class InternalController {
  private readonly logger = new Logger(InternalController.name);

  constructor(private usersService: UsersService) {}

  @Patch('users/mark-migrated')
  @HttpCode(HttpStatus.OK)
  async markMigrated(
    @Body() markMigratedDto: MarkMigratedDto,
    @Req() req: Request,
  ) {
    const origin = req.headers.origin || req.headers.referer || 'unknown';
    const url = req.url;
    const body = {
      user_id: markMigratedDto.user_id,
      provider_user_id: markMigratedDto.provider_user_id,
    };
    const networkSlug = req.networkSlug || 'unknown';

    this.logger.log(
      `[MARK_MIGRATED_START] PATCH ${url} | Origin: ${origin} | Network: ${networkSlug} | Body: ${JSON.stringify(body)}`,
    );

    try {
      // Use network slug as service (lowercase)
      const service = networkSlug.toLowerCase();
      this.logger.log(
        `[MARK_MIGRATED] Looking up user: user_id=${markMigratedDto.user_id}, service=${service}`,
      );

      const user = await this.usersService.markAsMigrated(
        service,
        markMigratedDto.user_id,
        markMigratedDto.provider_user_id,
      );

      this.logger.log(
        `[MARK_MIGRATED_SUCCESS] PATCH ${url} | Status: 200 | User: ${user._id.toString()} | is_migrated: ${user.is_migrated} | provider_user_id: ${user.provider_user_id}`,
      );

      return {
        status: 'ok',
        user_id: user._id.toString(),
        is_migrated: user.is_migrated,
        provider_user_id: user.provider_user_id,
      };
    } catch (error: any) {
      const statusCode = error.status || error.statusCode || 500;
      const errorCode = error.response?.code || error.code || 'UNKNOWN_ERROR';
      const errorMessage =
        error.response?.message || error.message || 'Unknown error';

      this.logger.error(
        `[MARK_MIGRATED_ERROR] PATCH ${url} | Status: ${statusCode} | Code: ${errorCode} | Message: ${errorMessage} | Network: ${networkSlug} | Body: ${JSON.stringify(body)}`,
      );

      throw error;
    }
  }

  @Get('access/resolve')
  resolveAccess(
    @Req() req: Request,
    @Query('email') email?: string,
    @Query('legacy_user_id') legacyUserId?: string,
  ) {
    const slug = req.networkSlug ?? 'UNKNOWN';

    if (slug === 'REGNUM') {
      return {
        network: { slug: 'REGNUM', name: 'Regnum Christi' },
        user: {
          email: email ?? 'x@x.com',
          legacy_user_id: legacyUserId ?? '123',
        },
        options: [
          {
            option_id: 'opt_regnum_estr',
            entity_id: 'school_estr',
            entity_slug: 'ESTRASBURGO',
            entity_name: 'Estrasburgo School',
            callback_url: 'https://colegio1.com/auth/callback',
            persons: [
              {
                person_id: 'child_1',
                name: 'Pepito Perez',
                type: 'student',
                relation: 'child',
                role: 'Student',
              },
              {
                person_id: 'child_2',
                name: 'Juanito Perez',
                type: 'student',
                relation: 'child',
                role: 'Student',
              },
              {
                person_id: 'staff_1',
                name: 'David Perez',
                type: 'staff',
                relation: 'self',
                role: 'Contador',
              },
            ],
          },
        ],
      };
    }

    if (slug === 'COLEGIOSMEXICO') {
      return {
        network: { slug: 'COLEGIOSMEXICO', name: 'Colegios México' },
        user: {
          email: email ?? 'a@b.com',
          legacy_user_id: legacyUserId ?? '999',
        },
        options: [
          {
            option_id: 'opt_cmx_azteca',
            entity_id: 'school_azteca',
            entity_slug: 'AZTECA',
            entity_name: 'Colegio Azteca',
            callback_url: 'https://colegio-mx.com/auth/callback',
            persons: [
              {
                person_id: 'child_10',
                name: 'Maria Lopez',
                type: 'student',
                relation: 'child',
                role: 'Student',
              },
              {
                person_id: 'staff_9',
                name: 'Carlos Lopez',
                type: 'staff',
                relation: 'self',
                role: 'Tutor',
              },
            ],
          },
        ],
      };
    }

    // default
    return {
      network: { slug, name: slug },
      user: {
        email: email ?? null,
        legacy_user_id: legacyUserId ?? null,
      },
      options: [],
    };
  }
}
