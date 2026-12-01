'use client';

import type { OrderAttribution } from '@/types';
import { isMarketingConsentAllowed } from '@/lib/cookie-consent';

const ATTRIBUTION_STORAGE_KEY = 'evorah_attribution_v1';
const ATTRIBUTION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

type FbqFn = (
  command: 'init' | 'track' | 'trackCustom',
  eventNameOrId: string,
  params?: Record<string, unknown>,
  options?: { eventID?: string }
) => void;

declare global {
  interface Window {
    fbq?: FbqFn;
    _fbq?: FbqFn;
  }
}

function readCookie(name: string): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const match = document.cookie.match(
    new RegExp(`(?:^|; )${name.replace(/([.$?*|{}()[\]\\/+^])/g, '\\$1')}=([^;]*)`)
  );
  return match ? decodeURIComponent(match[1]) : undefined;
}

function writeFirstPartyCookie(name: string, value: string, maxAgeDays = 90) {
  if (typeof document === 'undefined') return;
  const maxAge = maxAgeDays * 24 * 60 * 60;
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
}

function sanitizeParam(raw: string | null | undefined, maxLen = 180): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim().slice(0, maxLen);
  return trimmed.length > 0 ? trimmed : undefined;
}

export function ensureMetaBrowserIdentifiers(fbclidFromUrl?: string): {
  fbp?: string;
  fbc?: string;
} {
  if (typeof window === 'undefined' || !isMarketingConsentAllowed()) return {};

  let fbp = readCookie('_fbp');
  if (!fbp) {
    const randomDigits = Math.floor(1_000_000_000 + Math.random() * 9_000_000_000);
    fbp = `fb.1.${Date.now()}.${randomDigits}`;
    writeFirstPartyCookie('_fbp', fbp, 90);
  }

  let fbc = readCookie('_fbc');
  if (fbclidFromUrl) {
    fbc = `fb.1.${Date.now()}.${fbclidFromUrl}`;
    writeFirstPartyCookie('_fbc', fbc, 90);
  }

  return { fbp, fbc };
}

export function captureAttributionFromLocation(): OrderAttribution {
  if (typeof window === 'undefined' || !isMarketingConsentAllowed()) return {};

  let stored: (OrderAttribution & { expiresAt?: number }) | null = null;
  try {
    const raw = localStorage.getItem(ATTRIBUTION_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && (!parsed.expiresAt || parsed.expiresAt > Date.now())) {
        stored = parsed;
      }
    }
  } catch {
    stored = null;
  }

  const searchParams = new URLSearchParams(window.location.search);
  const utmSource = sanitizeParam(searchParams.get('utm_source'));
  const utmMedium = sanitizeParam(searchParams.get('utm_medium'));
  const utmCampaign = sanitizeParam(searchParams.get('utm_campaign'));
  const utmContent = sanitizeParam(searchParams.get('utm_content'));
  const utmTerm = sanitizeParam(searchParams.get('utm_term'));
  const fbclid = sanitizeParam(searchParams.get('fbclid'), 250);
  const gclid = sanitizeParam(searchParams.get('gclid'), 250);
  const ttclid = sanitizeParam(searchParams.get('ttclid'), 250);

  const { fbp, fbc } = ensureMetaBrowserIdentifiers(fbclid);

  const hasFreshCampaignParams = Boolean(
    utmSource || utmMedium || utmCampaign || utmContent || utmTerm || fbclid || gclid || ttclid
  );

  const externalReferrer =
    typeof document !== 'undefined' &&
    document.referrer &&
    !document.referrer.startsWith(window.location.origin)
      ? sanitizeParam(document.referrer, 300)
      : undefined;

  const merged: OrderAttribution = {
    utmSource: utmSource || stored?.utmSource || (fbclid ? 'meta_ads' : undefined),
    utmMedium: utmMedium || stored?.utmMedium || (fbclid ? 'paid_social' : undefined),
    utmCampaign: utmCampaign || stored?.utmCampaign,
    utmContent: utmContent || stored?.utmContent,
    utmTerm: utmTerm || stored?.utmTerm,
    fbclid: fbclid || stored?.fbclid,
    gclid: gclid || stored?.gclid,
    ttclid: ttclid || stored?.ttclid,
    fbp: fbp || stored?.fbp,
    fbc: fbc || stored?.fbc,
    landingPage: hasFreshCampaignParams
      ? sanitizeParam(`${window.location.pathname}${window.location.search}`, 300)
      : stored?.landingPage || sanitizeParam(`${window.location.pathname}${window.location.search}`, 300),
    referrer: externalReferrer || stored?.referrer,
    capturedAt: hasFreshCampaignParams || !stored?.capturedAt
      ? new Date().toISOString()
      : stored.capturedAt,
  };

  try {
    localStorage.setItem(
      ATTRIBUTION_STORAGE_KEY,
      JSON.stringify({
        ...merged,
        expiresAt: Date.now() + ATTRIBUTION_TTL_MS,
      })
    );
  } catch {
    // Storage indisponível (modo privado restrito)
  }

  return merged;
}

export function getStoredOrderAttribution(): OrderAttribution {
  return captureAttributionFromLocation();
}

export function createMetaEventId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`;
}

export function getPurchaseEventId(orderNumber: string): string {
  return `purchase_${orderNumber.trim()}`;
}

export interface MetaContentLine {
  id: string;
  quantity: number;
  item_price: number;
}

export function trackMetaEvent(params: {
  eventName:
    | 'PageView'
    | 'ViewContent'
    | 'AddToCart'
    | 'InitiateCheckout'
    | 'AddPaymentInfo'
    | 'Purchase';
  eventId?: string;
  customData?: Record<string, unknown>;
  userData?: {
    email?: string;
    phone?: string;
    fullName?: string;
    city?: string;
    state?: string;
    cep?: string;
    externalId?: string;
  };
  sendToServerCapi?: boolean;
}) {
  if (typeof window === 'undefined' || !isMarketingConsentAllowed()) return;

  const eventId = params.eventId || createMetaEventId(params.eventName.toLowerCase());
  const attribution = getStoredOrderAttribution();
  const eventSourceUrl = window.location.href;

  if (typeof window.fbq === 'function') {
    try {
      window.fbq('track', params.eventName, params.customData || {}, {
        eventID: eventId,
      });
    } catch {
      // Ignora bloqueadores de terceiros; CAPI first-party garante entrega
    }
  }

  if (params.sendToServerCapi !== false) {
    fetch('/api/analytics/meta', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        eventName: params.eventName,
        eventId,
        eventSourceUrl,
        customData: params.customData || {},
        userData: params.userData || {},
        fbp: attribution.fbp,
        fbc: attribution.fbc,
      }),
    }).catch(() => {});
  }
}

export function trackMetaPageView(url?: string) {
  if (typeof window === 'undefined' || !isMarketingConsentAllowed()) return;
  const eventId = createMetaEventId('pv');
  const attribution = captureAttributionFromLocation();
  const eventSourceUrl = url || window.location.href;

  if (typeof window.fbq === 'function') {
    try {
      window.fbq('track', 'PageView', {}, { eventID: eventId });
    } catch {
      // CAPI first-party assume entrega
    }
  }

  fetch('/api/analytics/meta', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    keepalive: true,
    body: JSON.stringify({
      eventName: 'PageView',
      eventId,
      eventSourceUrl,
      fbp: attribution.fbp,
      fbc: attribution.fbc,
    }),
  }).catch(() => {});
}

export function trackMetaViewContent(product: {
  id: string;
  name: string;
  price: number;
  category?: string;
}) {
  trackMetaEvent({
    eventName: 'ViewContent',
    eventId: createMetaEventId('vc'),
    customData: {
      content_ids: [product.id],
      content_name: product.name,
      content_type: 'product',
      ...(product.category ? { content_category: product.category } : {}),
      contents: [{ id: product.id, quantity: 1, item_price: Number(product.price.toFixed(2)) }],
      value: Number(product.price.toFixed(2)),
      currency: 'BRL',
    },
  });
}

export function trackMetaAddToCart(params: {
  items: Array<{ id: string; name?: string; quantity: number; price: number }>;
  value: number;
}) {
  if (params.items.length === 0) return;
  const contents: MetaContentLine[] = params.items.map((it) => ({
    id: it.id,
    quantity: it.quantity,
    item_price: Number(it.price.toFixed(2)),
  }));

  trackMetaEvent({
    eventName: 'AddToCart',
    eventId: createMetaEventId('atc'),
    customData: {
      content_ids: params.items.map((it) => it.id),
      content_name: params.items.map((it) => it.name).filter(Boolean).join(' + '),
      content_type: 'product',
      contents,
      num_items: params.items.reduce((acc, it) => acc + it.quantity, 0),
      value: Number(params.value.toFixed(2)),
      currency: 'BRL',
    },
  });
}

export function trackMetaInitiateCheckout(params: {
  items: Array<{ id: string; quantity: number; price: number }>;
  value: number;
}) {
  if (params.items.length === 0) return;
  trackMetaEvent({
    eventName: 'InitiateCheckout',
    eventId: createMetaEventId('ic'),
    customData: {
      content_ids: params.items.map((it) => it.id),
      content_type: 'product',
      contents: params.items.map((it) => ({
        id: it.id,
        quantity: it.quantity,
        item_price: Number(it.price.toFixed(2)),
      })),
      num_items: params.items.reduce((acc, it) => acc + it.quantity, 0),
      value: Number(params.value.toFixed(2)),
      currency: 'BRL',
    },
  });
}

export function trackMetaAddPaymentInfo(params: {
  paymentType: 'PIX' | 'CREDIT_CARD';
  value: number;
  items: Array<{ id: string; quantity: number; price: number }>;
  userData?: {
    email?: string;
    phone?: string;
    fullName?: string;
    city?: string;
    state?: string;
    cep?: string;
  };
}) {
  trackMetaEvent({
    eventName: 'AddPaymentInfo',
    eventId: createMetaEventId('api'),
    userData: params.userData,
    customData: {
      content_ids: params.items.map((it) => it.id),
      content_type: 'product',
      contents: params.items.map((it) => ({
        id: it.id,
        quantity: it.quantity,
        item_price: Number(it.price.toFixed(2)),
      })),
      payment_type: params.paymentType.toLowerCase(),
      value: Number(params.value.toFixed(2)),
      currency: 'BRL',
    },
  });
}

export function trackMetaBrowserPurchaseOnce(params: {
  orderNumber: string;
  value: number;
  items: Array<{ id: string; quantity: number; price: number }>;
}) {
  if (typeof window === 'undefined' || !params.orderNumber) return;

  const dedupeStorageKey = `evorah_meta_purchased_${params.orderNumber}`;
  try {
    if (localStorage.getItem(dedupeStorageKey) === '1') {
      return;
    }
    localStorage.setItem(dedupeStorageKey, '1');
  } catch {
    // Prossegue mesmo sem localStorage
  }

  // Server CAPI já dispara Purchase de forma confiável no Cartão aprovado / Webhook PIX,
  // portanto aqui disparamos apenas o Pixel de navegador usando o mesmo eventID determinístico!
  trackMetaEvent({
    eventName: 'Purchase',
    eventId: getPurchaseEventId(params.orderNumber),
    sendToServerCapi: false,
    customData: {
      order_id: params.orderNumber,
      content_ids: params.items.map((it) => it.id),
      content_type: 'product',
      contents: params.items.map((it) => ({
        id: it.id,
        quantity: it.quantity,
        item_price: Number(it.price.toFixed(2)),
      })),
      num_items: params.items.reduce((acc, it) => acc + it.quantity, 0),
      value: Number(params.value.toFixed(2)),
      currency: 'BRL',
    },
  });
}
