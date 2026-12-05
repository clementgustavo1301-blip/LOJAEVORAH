import { createSupabaseAdminClient, createSupabaseServerClient } from '@/lib/supabase/server';

export interface PublicMarketingConfig {
  pixelEnabled: boolean;
  metaPixelId: string | null;
  metaDomainVerification: string | null;
  googleSiteVerification: string | null;
}

export interface ServerMarketingSecrets {
  metaCapiAccessToken: string | null;
  metaTestEventCode: string | null;
}

let cachedPublicConfig: { value: PublicMarketingConfig; expiresAt: number } | null = null;
let cachedSecrets: { value: ServerMarketingSecrets; expiresAt: number } | null = null;

function cleanToken(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (
    !trimmed ||
    trimmed.includes('seu-') ||
    trimmed.includes('your-') ||
    trimmed.includes('...')
  ) {
    return null;
  }
  return trimmed;
}

function cleanVerificationToken(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  const metaMatch = trimmed.match(/content\s*=\s*["']([^"']+)["']/i);
  return cleanToken(metaMatch?.[1] ?? trimmed);
}

function cleanPixelId(value: unknown): string | null {
  const cleaned = cleanToken(value);
  if (!cleaned) return null;
  const digits = cleaned.replace(/\D/g, '');
  return digits.length >= 8 && digits.length <= 24 ? digits : null;
}

export function invalidateMarketingConfigCache() {
  cachedPublicConfig = null;
  cachedSecrets = null;
}

export async function getPublicMarketingConfig(options?: {
  fresh?: boolean;
}): Promise<PublicMarketingConfig> {
  const now = Date.now();
  if (!options?.fresh && cachedPublicConfig && cachedPublicConfig.expiresAt > now) {
    return cachedPublicConfig.value;
  }

  const envPixelId = cleanPixelId(process.env.NEXT_PUBLIC_META_PIXEL_ID);
  const envMetaDomain = cleanVerificationToken(
    process.env.META_DOMAIN_VERIFICATION || process.env.NEXT_PUBLIC_META_DOMAIN_VERIFICATION
  );
  const envGoogleVerify = cleanVerificationToken(
    process.env.GOOGLE_SITE_VERIFICATION || process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
  );

  let dbRow: {
    pixel_enabled?: boolean | null;
    meta_pixel_id?: string | null;
    meta_domain_verification?: string | null;
    google_site_verification?: string | null;
  } | null = null;

  try {
    const adminDb = createSupabaseAdminClient();
    const db = adminDb || (await createSupabaseServerClient());
    if (db) {
      const { data } = await db
        .from('marketing_settings')
        .select('pixel_enabled, meta_pixel_id, meta_domain_verification, google_site_verification')
        .eq('id', 'default')
        .maybeSingle();
      if (data) {
        dbRow = data;
      }
    }
  } catch {
    // Fallback silencioso para variáveis de ambiente
  }

  const resolved: PublicMarketingConfig = {
    pixelEnabled: dbRow?.pixel_enabled ?? true,
    metaPixelId: cleanPixelId(dbRow?.meta_pixel_id) || envPixelId,
    metaDomainVerification: cleanVerificationToken(dbRow?.meta_domain_verification) || envMetaDomain,
    googleSiteVerification: cleanVerificationToken(dbRow?.google_site_verification) || envGoogleVerify,
  };

  cachedPublicConfig = {
    value: resolved,
    expiresAt: now + 60_000,
  };

  return resolved;
}

export async function getServerMarketingSecrets(options?: {
  fresh?: boolean;
}): Promise<ServerMarketingSecrets> {
  const now = Date.now();
  if (!options?.fresh && cachedSecrets && cachedSecrets.expiresAt > now) {
    return cachedSecrets.value;
  }

  const envToken = cleanToken(process.env.META_CAPI_ACCESS_TOKEN);
  const envTestCode = cleanToken(process.env.META_TEST_EVENT_CODE);

  let dbRow: {
    meta_capi_access_token?: string | null;
    meta_test_event_code?: string | null;
  } | null = null;

  try {
    const adminDb = createSupabaseAdminClient();
    if (adminDb) {
      const { data } = await adminDb
        .from('marketing_secrets')
        .select('meta_capi_access_token, meta_test_event_code')
        .eq('id', 'default')
        .maybeSingle();
      if (data) {
        dbRow = data;
      }
    }
  } catch {
    // Fallback silencioso para variáveis de ambiente
  }

  const resolved: ServerMarketingSecrets = {
    metaCapiAccessToken: cleanToken(dbRow?.meta_capi_access_token) || envToken,
    metaTestEventCode: cleanToken(dbRow?.meta_test_event_code) || envTestCode,
  };

  cachedSecrets = {
    value: resolved,
    expiresAt: now + 60_000,
  };

  return resolved;
}

export function maskSecretToken(token: string | null): string | null {
  if (!token) return null;
  if (token.length <= 10) return '••••••••';
  return `${token.slice(0, 6)}••••••••${token.slice(-4)}`;
}
