import {
  Controller,
  Patch,
  Body,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { InternalKeyGuard } from './guards/internal-key.guard';
import { MarkMigratedDto } from './dto/mark-migrated.dto';
import { UsersService } from '../users/users.service';

@Controller('internal/users')
@UseGuards(InternalKeyGuard)
export class InternalController {
  private readonly logger = new Logger(InternalController.name);

  constructor(private usersService: UsersService) {}

  @Patch('mark-migrated')
  @HttpCode(HttpStatus.OK)
  async markMigrated(@Body() markMigratedDto: MarkMigratedDto, @Request() req) {
    const origin = req.headers.origin || req.headers.referer || 'unknown';
    const url = req.url;
    const body = {
      user_id: markMigratedDto.user_id,
      provider_user_id: markMigratedDto.provider_user_id,
    };

    this.logger.log(
      `[MARK_MIGRATED] URL: ${url} | Origin: ${origin} | Body: ${JSON.stringify(body)}`,
    );

    const user = await this.usersService.markAsMigrated(
      'regnum',
      markMigratedDto.user_id,
      markMigratedDto.provider_user_id,
    );

    return {
      status: 'ok',
      user_id: user._id.toString(),
      is_migrated: user.is_migrated,
      provider_user_id: user.provider_user_id,
    };
  }
}
