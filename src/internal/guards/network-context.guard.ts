import {
  CanActivate,
  ExecutionContext,
  Injectable,
  BadRequestException,
  UnauthorizedException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import type { Request } from 'express';
import {
  INTERNAL_KEY_HEADER,
  NETWORK_SLUG_HEADER_CANONICAL,
  NETWORK_SLUG_HEADER_FALLBACKS,
} from '../../common/internal-headers';
import { TenantConfigResolver } from '../../tenancy/tenant-config.resolver';

function headerValue(req: Request, name: string): string | undefined {
  const raw = req.headers[name.toLowerCase()];
  if (Array.isArray(raw)) return raw[0];
  if (typeof raw === 'string') return raw;
  return undefined;
}

@Injectable()
export class NetworkContextGuard implements CanActivate {
  private readonly logger = new Logger(NetworkContextGuard.name);

  constructor(private readonly resolver: TenantConfigResolver) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const method = req.method;
    const url = req.url;
    const origin = req.headers.origin || req.headers.referer || 'unknown';

    this.logger.log(
      `[GUARD_START] ${method} ${url} | Origin: ${origin} | Headers: x-network-slug=${headerValue(req, NETWORK_SLUG_HEADER_CANONICAL) || 'missing'}, x-internal-key=${headerValue(req, INTERNAL_KEY_HEADER) ? '***' : 'missing'}`,
    );

    try {
      const rawSlug =
        headerValue(req, NETWORK_SLUG_HEADER_CANONICAL) ??
        (() => {
          for (const h of NETWORK_SLUG_HEADER_FALLBACKS) {
            const v = headerValue(req, h);
            if (v) return v;
          }
          return undefined;
        })();

      if (!rawSlug) {
        this.logger.warn(`[GUARD_ERROR] ${method} ${url} | NETWORK_SLUG_REQUIRED`);
        throw new BadRequestException({
          code: 'NETWORK_SLUG_REQUIRED',
          message: 'Missing network slug header',
        });
      }

      const slug = rawSlug.trim().toUpperCase();
      this.logger.log(`[GUARD] Normalized slug: ${slug}`);

      if (!/^[A-Z0-9_]+$/.test(slug)) {
        this.logger.warn(`[GUARD_ERROR] ${method} ${url} | NETWORK_SLUG_INVALID | Slug: ${slug}`);
        throw new BadRequestException({
          code: 'NETWORK_SLUG_INVALID',
          message: 'Invalid network slug format',
        });
      }

      const tenant = this.resolver.resolveFromEnv(slug);
      if (!tenant) {
        this.logger.warn(`[GUARD_ERROR] ${method} ${url} | NETWORK_NOT_ALLOWED | Slug: ${slug}`);
        throw new ForbiddenException({
          code: 'NETWORK_NOT_ALLOWED',
          message: 'No ENV config found for this network slug',
        });
      }

      this.logger.log(`[GUARD] Tenant resolved: ${tenant.slug} | MongoDB URI: ${tenant.mongodbUri.substring(0, 30)}...`);

      const internalKey = headerValue(req, INTERNAL_KEY_HEADER);
      if (!internalKey || internalKey !== tenant.internalApiKey) {
        this.logger.warn(`[GUARD_ERROR] ${method} ${url} | INTERNAL_KEY_INVALID | Slug: ${slug}`);
        throw new UnauthorizedException({
          code: 'INTERNAL_KEY_INVALID',
          message: 'Invalid internal key for this network',
        });
      }

      // attach context
      req.networkSlug = tenant.slug;
      req.network = tenant;

      this.logger.log(`[GUARD_SUCCESS] ${method} ${url} | Tenant: ${tenant.slug} | Context attached`);
      return true;
    } catch (error) {
      this.logger.error(`[GUARD_EXCEPTION] ${method} ${url} | Error: ${error.message || error}`);
      throw error;
    }
  }
}

