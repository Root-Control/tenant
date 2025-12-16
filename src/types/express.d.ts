import type { TenantConfig } from '../tenancy/tenant-config.resolver';

declare global {
  namespace Express {
    interface Request {
      networkSlug?: string;
      network?: TenantConfig;
    }
  }
}

export {};

