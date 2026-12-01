'use client';

export interface CookieConsentState {
  version: number;
  essential: true;
  analytics: boolean;
  marketing: boolean;
  decided: boolean;
  updatedAt: string;
}

const CONSENT_STORAGE_KEY = 'evorah_cookie_consent_v1';
const CONSENT_COOKIE_NAME = 'evorah_consent';
const CONSENT_EVENT_NAME = 'evorah:cookie-consent-changed';
const OPEN_PREFS_EVENT_NAME = 'evorah:open-cookie-preferences';
const CONSENT_VERSION = 1;

export const DEFAULT_BR_CONSENT: CookieConsentState = {
  version: CONSENT_VERSION,
  essential: true,
  analytics: true,
  marketing: true,
  decided: false,
  updatedAt: '',
};

function clearCookieEverywhere(name: string) {
  if (typeof document === 'undefined') return;
  const hostname = window.location.hostname;
  const hostParts = hostname.split('.');
  const domains: string[] = [''];
  if (hostParts.length >= 2) {
    domains.push(hostname);
    domains.push(`.${hostname}`);
    const rootDomain = hostParts.slice(-2).join('.');
    domains.push(rootDomain);
    domains.push(`.${rootDomain}`);
  }

  for (const domain of domains) {
    const domainAttr = domain ? `; Domain=${domain}` : '';
    document.cookie = `${name}=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax${domainAttr}`;
  }
}

export function clearMarketingTrackingStorage() {
  if (typeof window === 'undefined') return;
  clearCookieEverywhere('_fbp');
  clearCookieEverywhere('_fbc');
  try {
    localStorage.removeItem('evorah_attribution_v1');
  } catch {
    // Storage indisponível
  }
}

export function getCookieConsent(): CookieConsentState {
  if (typeof window === 'undefined') return DEFAULT_BR_CONSENT;

  try {
    const raw = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CookieConsentState>;
      if (parsed && parsed.version === CONSENT_VERSION && typeof parsed.marketing === 'boolean') {
        return {
          version: CONSENT_VERSION,
          essential: true,
          analytics: parsed.analytics !== false,
          marketing: parsed.marketing,
          decided: Boolean(parsed.decided),
          updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
        };
      }
    }
  } catch {
    // Fallback para estado padrão BR
  }

  return DEFAULT_BR_CONSENT;
}

/**
 * Modo E-commerce BR (Alta Conversão com Opt-out Imediato):
 * - Antes de o cliente recusar, medição/marketing opera sob base de transparência + aviso imediato.
 * - Ao recusar ("Apenas essenciais" ou desligar Marketing nas preferências), retorna `false` imediatamente.
 */
export function isMarketingConsentAllowed(): boolean {
  const consent = getCookieConsent();
  return consent.marketing !== false;
}

export function saveCookieConsent(next: {
  analytics: boolean;
  marketing: boolean;
}): CookieConsentState {
  const record: CookieConsentState = {
    version: CONSENT_VERSION,
    essential: true,
    analytics: Boolean(next.analytics),
    marketing: Boolean(next.marketing),
    decided: true,
    updatedAt: new Date().toISOString(),
  };

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(record));
    } catch {
      // Ignora erro de quota/privado
    }

    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    const cookieVal = `v${CONSENT_VERSION}:a${record.analytics ? 1 : 0}:m${record.marketing ? 1 : 0}`;
    document.cookie = `${CONSENT_COOKIE_NAME}=${encodeURIComponent(
      cookieVal
    )}; Path=/; Max-Age=${365 * 24 * 60 * 60}; SameSite=Lax${secure}`;

    if (typeof window.fbq === 'function') {
      try {
        (window.fbq as unknown as (cmd: string, arg: string) => void)(
          'consent',
          record.marketing ? 'grant' : 'revoke'
        );
      } catch {
        // Ignora bloqueadores
      }
    }

    if (!record.marketing) {
      clearMarketingTrackingStorage();
    }

    window.dispatchEvent(
      new CustomEvent<CookieConsentState>(CONSENT_EVENT_NAME, { detail: record })
    );
  }

  return record;
}

export function subscribeCookieConsent(
  listener: (state: CookieConsentState) => void
): () => void {
  if (typeof window === 'undefined') return () => {};

  const handler = (event: Event) => {
    const custom = event as CustomEvent<CookieConsentState>;
    listener(custom.detail || getCookieConsent());
  };

  window.addEventListener(CONSENT_EVENT_NAME, handler);
  return () => window.removeEventListener(CONSENT_EVENT_NAME, handler);
}

export function openCookiePreferencesModal() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(OPEN_PREFS_EVENT_NAME));
}

export function subscribeOpenCookiePreferences(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(OPEN_PREFS_EVENT_NAME, listener);
  return () => window.removeEventListener(OPEN_PREFS_EVENT_NAME, listener);
}
