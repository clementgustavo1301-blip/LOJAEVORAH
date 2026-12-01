import crypto from 'node:crypto';
import type { OrderAttribution, ShippingAddress } from '@/types';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import {
  getPublicMarketingConfig,
  getServerMarketingSecrets,
} from '@/lib/marketing-config-server';
import { getSiteUrl } from '@/lib/site-seo';

const META_GRAPH_API_VERSION = 'v21.0';

function sha256Hex(normalizedValue: string): string {
  return crypto.createHash('sha256').update(normalizedValue, 'utf8').digest('hex');
}

function normalizeLettersOnly(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z]/g, '');
}

function hashEmail(raw?: string | null): string | undefined {
  const clean = (raw || '').trim().toLowerCase();
  return clean && clean.includes('@') ? sha256Hex(clean) : undefined;
}

function hashPhoneBrazil(raw?: string | null): string | undefined {
  const digits = (raw || '').replace(/\D/g, '');
  if (digits.length < 10) return undefined;
  const withCountry =
    digits.length === 10 || digits.length === 11 ? `55${digits}` : digits;
  return sha256Hex(withCountry);
}

function hashNameParts(fullName?: string | null): { fn?: string; ln?: string } {
  const parts = (fullName || '')
    .trim()
    .split(/\s+/)
    .map(normalizeLettersOnly)
    .filter(Boolean);
  if (parts.length === 0) return {};
  const fn = sha256Hex(parts[0]);
  const ln = parts.length > 1 ? sha256Hex(parts[parts.length - 1]) : undefined;
  return { fn, ln };
}

function hashCity(city?: string | null): string | undefined {
  const norm = normalizeLettersOnly(city || '');
  return norm ? sha256Hex(norm) : undefined;
}

function hashState(state?: string | null): string | undefined {
  const norm = normalizeLettersOnly(state || '').slice(0, 2);
  return norm ? sha256Hex(norm) : undefined;
}

function hashPostalCode(cep?: string | null): string | undefined {
  const digits = (cep || '').replace(/\D/g, '');
  return digits.length >= 5 ? sha256Hex(digits) : undefined;
}

export interface SendMetaCapiEventInput {
  eventName:
    | 'PageView'
    | 'ViewContent'
    | 'AddToCart'
    | 'InitiateCheckout'
    | 'AddPaymentInfo'
    | 'Purchase';
  eventId: string;
  eventTime?: number;
  eventSourceUrl?: string;
  clientIp?: string | null;
  userAgent?: string | null;
  fbp?: string | null;
  fbc?: string | null;
  userData?: {
    email?: string | null;
    phone?: string | null;
    fullName?: string | null;
    city?: string | null;
    state?: string | null;
    cep?: string | null;
    externalId?: string | null;
  };
  customData?: Record<string, unknown>;
  testEventCodeOverride?: string | null;
}

export async function sendMetaCapiEvent(input: SendMetaCapiEventInput): Promise<{
  ok: boolean;
  skipped?: boolean;
  reason?: string;
  status?: number;
  eventsReceived?: number;
  errorMessage?: string;
}> {
  const [publicCfg, secrets] = await Promise.all([
    getPublicMarketingConfig(),
    getServerMarketingSecrets(),
  ]);

  if (!publicCfg.pixelEnabled || !publicCfg.metaPixelId || !secrets.metaCapiAccessToken) {
    return { ok: false, skipped: true, reason: 'not_configured' };
  }

  const em = hashEmail(input.userData?.email);
  const ph = hashPhoneBrazil(input.userData?.phone);
  const { fn, ln } = hashNameParts(input.userData?.fullName);
  const ct = hashCity(input.userData?.city);
  const st = hashState(input.userData?.state);
  const zp = hashPostalCode(input.userData?.cep);
  const externalIdRaw = (input.userData?.externalId || input.userData?.email || '')
    .trim()
    .toLowerCase();
  const external_id = externalIdRaw ? [sha256Hex(externalIdRaw)] : undefined;

  const userDataPayload: Record<string, unknown> = {
    country: [sha256Hex('br')],
    ...(em ? { em: [em] } : {}),
    ...(ph ? { ph: [ph] } : {}),
    ...(fn ? { fn: [fn] } : {}),
    ...(ln ? { ln: [ln] } : {}),
    ...(ct ? { ct: [ct] } : {}),
    ...(st ? { st: [st] } : {}),
    ...(zp ? { zp: [zp] } : {}),
    ...(external_id ? { external_id } : {}),
    ...(input.clientIp && input.clientIp !== 'unknown'
      ? { client_ip_address: input.clientIp }
      : {}),
    ...(input.userAgent ? { client_user_agent: input.userAgent } : {}),
    ...(input.fbp ? { fbp: input.fbp } : {}),
    ...(input.fbc ? { fbc: input.fbc } : {}),
  };

  const eventTime = input.eventTime || Math.floor(Date.now() / 1000);
  const eventSourceUrl = input.eventSourceUrl || `${getSiteUrl()}/`;
  const testCode =
    input.testEventCodeOverride !== undefined
      ? input.testEventCodeOverride
      : secrets.metaTestEventCode;

  const bodyPayload: Record<string, unknown> = {
    data: [
      {
        event_name: input.eventName,
        event_time: eventTime,
        event_id: input.eventId,
        action_source: 'website',
        event_source_url: eventSourceUrl,
        user_data: userDataPayload,
        ...(input.customData && Object.keys(input.customData).length > 0
          ? { custom_data: input.customData }
          : {}),
      },
    ],
    ...(testCode ? { test_event_code: testCode } : {}),
  };

  try {
    const endpoint = `https://graph.facebook.com/${META_GRAPH_API_VERSION}/${encodeURIComponent(
      publicCfg.metaPixelId
    )}/events?access_token=${encodeURIComponent(secrets.metaCapiAccessToken)}`;

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bodyPayload),
      signal: AbortSignal.timeout(6000),
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        errorMessage:
          typeof json?.error?.message === 'string'
            ? json.error.message
            : `Meta CAPI HTTP ${res.status}`,
      };
    }

    return {
      ok: true,
      status: res.status,
      eventsReceived: Number(json?.events_received || 1),
    };
  } catch (err) {
    return {
      ok: false,
      errorMessage: err instanceof Error ? err.message : 'Falha de rede na Meta CAPI.',
    };
  }
}

export function sanitizeIncomingAttribution(
  raw: unknown,
  clientIp?: string | null,
  userAgent?: string | null
): (OrderAttribution & { clientIp?: string; userAgent?: string }) | null {
  if (!raw || typeof raw !== 'object') {
    if (!clientIp && !userAgent) return null;
    return {
      ...(clientIp && clientIp !== 'unknown' ? { clientIp } : {}),
      ...(userAgent ? { userAgent: userAgent.slice(0, 350) } : {}),
      capturedAt: new Date().toISOString(),
    };
  }

  const obj = raw as Record<string, unknown>;
  const pick = (key: string, max = 220) => {
    const val = obj[key];
    if (typeof val !== 'string') return undefined;
    const clean = val.trim().slice(0, max);
    return clean.length > 0 ? clean : undefined;
  };

  const cleaned: OrderAttribution & { clientIp?: string; userAgent?: string } = {
    utmSource: pick('utmSource'),
    utmMedium: pick('utmMedium'),
    utmCampaign: pick('utmCampaign'),
    utmContent: pick('utmContent'),
    utmTerm: pick('utmTerm'),
    fbclid: pick('fbclid', 260),
    gclid: pick('gclid', 260),
    ttclid: pick('ttclid', 260),
    fbp: pick('fbp', 160),
    fbc: pick('fbc', 300),
    landingPage: pick('landingPage', 300),
    referrer: pick('referrer', 300),
    capturedAt: pick('capturedAt', 60) || new Date().toISOString(),
    ...(clientIp && clientIp !== 'unknown' ? { clientIp } : {}),
    ...(userAgent ? { userAgent: userAgent.slice(0, 350) } : {}),
  };

  const hasAnyField = Object.entries(cleaned).some(
    ([key, val]) => key !== 'capturedAt' && Boolean(val)
  );

  return hasAnyField ? cleaned : null;
}

/**
 * Dispara o evento Purchase via Meta Conversions API (CAPI) de maneira idempotente:
 * - Usa event_id determinístico `purchase_${orderNumber}` (deduplicado com o Pixel do navegador).
 * - Trava `orders.meta_purchase_sent_at` atomicamente no Supabase para evitar duplicidade em múltiplos webhooks do Mercado Pago.
 */
export async function dispatchOrderPaidMetaCapi(params: {
  orderNumber: string;
  total: number;
  userId?: string | null;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  shippingAddress?: Partial<ShippingAddress> | null;
  items?: Array<{
    productId: string;
    productName?: string;
    unitPrice: number;
    quantity: number;
  }>;
  attribution?: (OrderAttribution & { clientIp?: string; userAgent?: string }) | null;
}): Promise<void> {
  const [publicCfg, secrets] = await Promise.all([
    getPublicMarketingConfig(),
    getServerMarketingSecrets(),
  ]);

  if (!publicCfg.pixelEnabled || !publicCfg.metaPixelId || !secrets.metaCapiAccessToken) {
    return;
  }

  const supabase = createSupabaseAdminClient();
  let customerName = params.customerName || '';
  let customerEmail = params.customerEmail || '';
  let customerPhone = params.customerPhone || '';
  let shippingAddress = params.shippingAddress || null;
  let items = params.items || [];
  let attribution = params.attribution || null;
  let userId = params.userId || null;
  let total = params.total;
  let claimedOrderRowId: string | null = null;

  if (supabase) {
    const nowIso = new Date().toISOString();
    const { data: claimed } = await supabase
      .from('orders')
      .update({ meta_purchase_sent_at: nowIso })
      .eq('order_number', params.orderNumber)
      .is('meta_purchase_sent_at', null)
      .select(
        'id, user_id, customer_name, customer_email, customer_phone, shipping_address, total, attribution, items:order_items(product_id, product_name, unit_price, quantity)'
      )
      .maybeSingle();

    const claimedRow = claimed as {
      id: string;
      user_id?: string | null;
      customer_name?: string | null;
      customer_email?: string | null;
      customer_phone?: string | null;
      shipping_address?: unknown;
      total?: number | string | null;
      attribution?: unknown;
      items?: Array<{
        product_id?: string | null;
        product_name?: string | null;
        unit_price?: number | string | null;
        quantity?: number | string | null;
      }> | null;
    } | null;

    if (!claimedRow) {
      // Já enviado anteriormente ou pedido inexistente no banco
      return;
    }

    claimedOrderRowId = claimedRow.id;
    userId = userId || claimedRow.user_id || null;
    customerName = customerName || claimedRow.customer_name || '';
    customerEmail = customerEmail || claimedRow.customer_email || '';
    customerPhone = customerPhone || claimedRow.customer_phone || '';
    total = Number(claimedRow.total || total || 0);

    if (!shippingAddress && claimedRow.shipping_address) {
      shippingAddress =
        typeof claimedRow.shipping_address === 'string'
          ? JSON.parse(claimedRow.shipping_address)
          : (claimedRow.shipping_address as Partial<ShippingAddress>);
    }

    if (!attribution && claimedRow.attribution && typeof claimedRow.attribution === 'object') {
      attribution = claimedRow.attribution as OrderAttribution & {
        clientIp?: string;
        userAgent?: string;
      };
    }

    if (items.length === 0 && Array.isArray(claimedRow.items)) {
      items = claimedRow.items.map((it) => ({
        productId: String(it.product_id || ''),
        productName: String(it.product_name || 'Joia EVORAH'),
        unitPrice: Number(it.unit_price || 0),
        quantity: Number(it.quantity || 1),
      }));
    }
  }

  const siteUrl = getSiteUrl();
  const contents = items
    .filter((it) => Boolean(it.productId))
    .map((it) => ({
      id: it.productId,
      quantity: it.quantity,
      item_price: Number(it.unitPrice.toFixed(2)),
    }));

  const result = await sendMetaCapiEvent({
    eventName: 'Purchase',
    eventId: `purchase_${params.orderNumber.trim()}`,
    eventSourceUrl: `${siteUrl}/checkout`,
    clientIp: attribution?.clientIp || null,
    userAgent: attribution?.userAgent || null,
    fbp: attribution?.fbp || null,
    fbc: attribution?.fbc || null,
    userData: {
      email: customerEmail,
      phone: customerPhone,
      fullName: customerName,
      city: shippingAddress?.city,
      state: shippingAddress?.state,
      cep: shippingAddress?.cep,
      externalId: userId || customerEmail || params.orderNumber,
    },
    customData: {
      order_id: params.orderNumber,
      value: Number(total.toFixed(2)),
      currency: 'BRL',
      content_type: 'product',
      ...(contents.length > 0
        ? {
            content_ids: contents.map((c) => c.id),
            contents,
            num_items: contents.reduce((acc, c) => acc + c.quantity, 0),
          }
        : {}),
      ...(attribution?.utmCampaign ? { campaign_name: attribution.utmCampaign } : {}),
    },
  });

  // Se falhar por erro de rede transitório, libera a flag para nova tentativa no próximo webhook
  if (!result.ok && !result.skipped && supabase && claimedOrderRowId) {
    await supabase
      .from('orders')
      .update({ meta_purchase_sent_at: null })
      .eq('id', claimedOrderRowId);
  }
}
