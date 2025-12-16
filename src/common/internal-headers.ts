export const NETWORK_SLUG_HEADER_CANONICAL = 'x-network-slug' as const;
export const NETWORK_SLUG_HEADER_FALLBACKS = ['x-tenant-slug', 'x-tenant'] as const;

// ⚠️ Si tu repo usa otro header interno en mark-migrated, cambia SOLO aquí:
export const INTERNAL_KEY_HEADER = 'x-internal-key' as const;

