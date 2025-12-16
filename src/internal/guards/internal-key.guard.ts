import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class InternalKeyGuard implements CanActivate {
  constructor(private configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const providedKey = request.headers['x-internal-key'];
    const expectedKey = this.configService.get<string>('DB_REGNUM_INTERNAL_API_KEY');

    if (!expectedKey) {
      throw new UnauthorizedException({
        error: 'internal_error',
        code: 'CONFIG_MISSING',
        message: 'La configuración DB_REGNUM_INTERNAL_API_KEY no está disponible',
      });
    }

    if (!providedKey || providedKey !== expectedKey) {
      throw new UnauthorizedException({
        error: 'unauthorized',
        code: 'INVALID_INTERNAL_KEY',
        message: 'La clave interna proporcionada no es válida',
      });
    }

    return true;
  }
}

