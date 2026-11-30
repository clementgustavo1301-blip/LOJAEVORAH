import { NextResponse } from 'next/server';
import {
  checkRateLimit,
  getClientIp,
  isTrustedSameOrigin,
  rateLimitExceededResponse,
} from '@/lib/security-guard';
import { sendMetaCapiEvent } from '@/lib/meta-capi-server';

const ALLOWED_BROWSER_EVENTS = new Set([
  'PageView',
  'ViewContent',
  'AddToCart',
  'InitiateCheckout',
  'AddPaymentInfo',
]);

export async function POST(req: Request) {
  if (!isTrustedSameOrigin(req)) {
    return NextResponse.json({ ok: false }, { status: 403 });
  }

  const clientIp = getClientIp(req);
  const rate = checkRateLimit({
    scope: 'meta_capi_events',
    identifier: clientIp,
    limit: 120,
    windowMs: 5 * 60 * 1000,
  });

  if (!rate.allowed) {
    return rateLimitExceededResponse(rate.retryAfterSeconds);
  }

  try {
    const body = await req.json().catch(() => null);
    const eventName = String(body?.eventName || '').trim();
    const eventId = String(body?.eventId || '').trim().slice(0, 120);

    if (!ALLOWED_BROWSER_EVENTS.has(eventName) || !eventId) {
      return NextResponse.json({ ok: false, error: 'Evento inválido.' }, { status: 400 });
    }

    const userAgent = req.headers.get('user-agent') || undefined;
    const eventSourceUrl =
      typeof body?.eventSourceUrl === 'string'
        ? body.eventSourceUrl.slice(0, 500)
        : undefined;

    const result = await sendMetaCapiEvent({
      eventName: eventName as
        | 'PageView'
        | 'ViewContent'
        | 'AddToCart'
        | 'InitiateCheckout'
        | 'AddPaymentInfo',
      eventId,
      eventSourceUrl,
      clientIp,
      userAgent,
      fbp: typeof body?.fbp === 'string' ? body.fbp.slice(0, 160) : null,
      fbc: typeof body?.fbc === 'string' ? body.fbc.slice(0, 300) : null,
      userData:
        body?.userData && typeof body.userData === 'object'
          ? {
              email: body.userData.email,
              phone: body.userData.phone,
              fullName: body.userData.fullName,
              city: body.userData.city,
              state: body.userData.state,
              cep: body.userData.cep,
              externalId: body.userData.externalId,
            }
          : undefined,
      customData:
        body?.customData && typeof body.customData === 'object'
          ? (body.customData as Record<string, unknown>)
          : undefined,
    });

    return NextResponse.json({
      ok: result.ok,
      skipped: Boolean(result.skipped),
    });
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
