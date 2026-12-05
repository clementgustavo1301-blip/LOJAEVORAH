import { NextResponse } from 'next/server';
import { getAuthorizedAdminDb } from '@/lib/admin-api-auth';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import {
  getPublicMarketingConfig,
  getServerMarketingSecrets,
  invalidateMarketingConfigCache,
  maskSecretToken,
} from '@/lib/marketing-config-server';
import { sendMetaCapiEvent } from '@/lib/meta-capi-server';
import { getSiteUrl } from '@/lib/site-seo';
import { getClientIp } from '@/lib/security-guard';

export async function GET() {
  const { db, error } = await getAuthorizedAdminDb();
  if (error || !db) return error!;

  const [publicCfg, secrets] = await Promise.all([
    getPublicMarketingConfig({ fresh: true }),
    getServerMarketingSecrets({ fresh: true }),
  ]);

  const siteUrl = getSiteUrl();

  return NextResponse.json(
    {
      pixelEnabled: publicCfg.pixelEnabled,
      metaPixelId: publicCfg.metaPixelId || '',
      metaDomainVerification: publicCfg.metaDomainVerification || '',
      googleSiteVerification: publicCfg.googleSiteVerification || '',
      hasCapiAccessToken: Boolean(secrets.metaCapiAccessToken),
      maskedCapiAccessToken: maskSecretToken(secrets.metaCapiAccessToken),
      metaTestEventCode: secrets.metaTestEventCode || '',
      siteUrl,
      feedUrl: `${siteUrl}/api/feeds/meta`,
      sitemapUrl: `${siteUrl}/sitemap.xml`,
      robotsUrl: `${siteUrl}/robots.txt`,
      envConfigured: {
        pixelId: Boolean(process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim()),
        capiToken: Boolean(process.env.META_CAPI_ACCESS_TOKEN?.trim()),
      },
    },
    { headers: { 'Cache-Control': 'no-store, max-age=0' } }
  );
}

export async function PUT(req: Request) {
  const { db, error } = await getAuthorizedAdminDb();
  if (error || !db) return error!;

  try {
    const body = await req.json().catch(() => ({}));

    const pixelEnabled = body.pixelEnabled !== false;
    const rawPixelId = String(body.metaPixelId || '').replace(/\D/g, '').trim();
    if (rawPixelId && (rawPixelId.length < 8 || rawPixelId.length > 24)) {
      return NextResponse.json(
        { error: 'O ID do Pixel da Meta deve conter apenas números (8 a 24 dígitos).' },
        { status: 400 }
      );
    }

    const extractVerificationToken = (raw: unknown): string => {
      const text = String(raw || '').trim();
      const match = text.match(/content\s*=\s*["']([^"']+)["']/i);
      return (match?.[1] ?? text).trim().slice(0, 120);
    };

    const metaDomainVerification = extractVerificationToken(body.metaDomainVerification);
    const googleSiteVerification = extractVerificationToken(body.googleSiteVerification);

    const publicPayload = {
      id: 'default',
      pixel_enabled: pixelEnabled,
      meta_pixel_id: rawPixelId || null,
      meta_domain_verification: metaDomainVerification || null,
      google_site_verification: googleSiteVerification || null,
    };

    const { error: settingsErr } = await db
      .from('marketing_settings')
      .upsert(publicPayload, { onConflict: 'id' });

    if (settingsErr) {
      return NextResponse.json({ error: settingsErr.message }, { status: 500 });
    }

    const adminServiceDb = createSupabaseAdminClient();
    const hasNewCapiToken =
      typeof body.metaCapiAccessToken === 'string' &&
      body.metaCapiAccessToken.trim().length > 0;
    const clearCapiToken = body.clearCapiToken === true;
    const hasTestCodeField = typeof body.metaTestEventCode === 'string';

    if (adminServiceDb && (hasNewCapiToken || clearCapiToken || hasTestCodeField)) {
      const existingSecrets = await getServerMarketingSecrets({ fresh: true });
      const nextToken = clearCapiToken
        ? null
        : hasNewCapiToken
        ? body.metaCapiAccessToken.trim()
        : existingSecrets.metaCapiAccessToken;
      const nextTestCode = hasTestCodeField
        ? body.metaTestEventCode.trim().slice(0, 60) || null
        : existingSecrets.metaTestEventCode;

      const secretPayload = {
        id: 'default',
        meta_capi_access_token: nextToken,
        meta_test_event_code: nextTestCode,
      };

      const { error: secretErr } = await adminServiceDb
        .from('marketing_secrets')
        .upsert(secretPayload, { onConflict: 'id' });

      if (secretErr) {
        return NextResponse.json({ error: secretErr.message }, { status: 500 });
      }
    }

    invalidateMarketingConfigCache();
    const [updatedPublic, updatedSecrets] = await Promise.all([
      getPublicMarketingConfig({ fresh: true }),
      getServerMarketingSecrets({ fresh: true }),
    ]);

    return NextResponse.json({
      saved: true,
      pixelEnabled: updatedPublic.pixelEnabled,
      metaPixelId: updatedPublic.metaPixelId || '',
      metaDomainVerification: updatedPublic.metaDomainVerification || '',
      googleSiteVerification: updatedPublic.googleSiteVerification || '',
      hasCapiAccessToken: Boolean(updatedSecrets.metaCapiAccessToken),
      maskedCapiAccessToken: maskSecretToken(updatedSecrets.metaCapiAccessToken),
      metaTestEventCode: updatedSecrets.metaTestEventCode || '',
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erro ao salvar configurações.' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const { db, user, error } = await getAuthorizedAdminDb();
  if (error || !db) return error!;

  const body = await req.json().catch(() => ({}));
  const overrideCode =
    typeof body?.testEventCode === 'string' && body.testEventCode.trim()
      ? body.testEventCode.trim()
      : undefined;

  const result = await sendMetaCapiEvent({
    eventName: 'PageView',
    eventId: `admin_test_${Date.now()}`,
    eventSourceUrl: `${getSiteUrl()}/`,
    clientIp: getClientIp(req),
    userAgent: req.headers.get('user-agent'),
    userData: {
      email: user?.email || 'admin@evorah.com.br',
      externalId: user?.id || 'admin-test',
    },
    testEventCodeOverride: overrideCode,
  });

  if (result.skipped) {
    return NextResponse.json(
      {
        ok: false,
        error:
          'Informe e salve primeiro o ID do Pixel da Meta e o Token da API de Conversões (CAPI).',
      },
      { status: 400 }
    );
  }

  if (!result.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: result.errorMessage || 'A API da Meta recusou o evento de teste.',
      },
      { status: 502 }
    );
  }

  return NextResponse.json({
    ok: true,
    eventsReceived: result.eventsReceived || 1,
  });
}
