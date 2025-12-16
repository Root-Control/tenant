import { Injectable } from '@nestjs/common';

export type TenantConfig = {
  slug: string;
  mongodbUri: string;
  internalApiKey: string;
  jwtSecret: string;
  jwtExpiresIn: string;
};

type CacheEntry = { expiresAt: number; value: TenantConfig };

@Injectable()
export class TenantConfigResolver {
  private cache = new Map<string, CacheEntry>();

  private ttlMs(): number {
    const raw = process.env.TENANT_CACHE_TTL_SECONDS;
    const seconds = raw ? Number(raw) : 60;
    const safe = Number.isFinite(seconds) && seconds > 0 ? seconds : 60;
    return safe * 1000;
  }

  /**
   * Resuelve config desde ENV usando prefijo DB_<SLUG>_*
   * Retorna null si faltan variables críticas.
   *
   * Nota: Este método NO valida formato del slug (eso lo hace el Guard).
   */
  resolveFromEnv(slug: string): TenantConfig | null {
    const key = slug;

    // cache TTL (sin timers)
    const now = Date.now();
    const cached = this.cache.get(key);
    if (cached && cached.expiresAt > now) return cached.value;
    if (cached && cached.expiresAt <= now) this.cache.delete(key);

    const prefix = `DB_${slug}_`;

    const mongodbUri = process.env[`${prefix}MONGODB_URI`];
    const internalApiKey = process.env[`${prefix}INTERNAL_API_KEY`];
    const jwtSecret = process.env[`${prefix}JWT_SECRET`] ?? '';
    const jwtExpiresIn = process.env[`${prefix}JWT_EXPIRES_IN`] ?? '1d';

    if (!mongodbUri || !internalApiKey) return null;

    const value: TenantConfig = {
      slug,
      mongodbUri,
      internalApiKey,
      jwtSecret,
      jwtExpiresIn,
    };

    this.cache.set(key, { value, expiresAt: now + this.ttlMs() });
    return value;
  }
}

