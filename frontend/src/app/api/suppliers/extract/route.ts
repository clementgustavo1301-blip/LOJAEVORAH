import { NextRequest, NextResponse } from 'next/server';
import { lookup } from 'node:dns/promises';
import net from 'node:net';
import { getAuthorizedAdminDb } from '@/lib/admin-api-auth';
import {
  cleanWhiteLabelDescription,
  cleanWhiteLabelTitle,
  decodeHtmlEntities,
  isRicKn9veReference,
  normalizeSupplierName,
  repairCorruptedPortugueseText,
} from '@/lib/catalog-sanitizer';
import {
  detectSupplierPlatform,
  inferSupplierNameFromUrl,
  resolveSupplierPreset,
} from '@/lib/suppliers';
import { SupplierPlatform } from '@/types';

const BLOCKED_HOST_SUFFIXES = ['.local', '.internal', '.localhost', '.arpa', '.lan', '.home'];

function isBlockedIpv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // Carrier-grade NAT
  if (a === 169 && b === 254) return true; // Link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a >= 224) return true; // Multicast & reserved
  return false;
}

function isBlockedIpAddress(ip: string): boolean {
  const clean = ip.toLowerCase().trim();
  if (net.isIPv4(clean)) return isBlockedIpv4(clean);
  if (!net.isIPv6(clean)) return true;

  if (clean === '::' || clean === '::1') return true;
  if (clean.startsWith('::ffff:')) {
    return isBlockedIpv4(clean.slice('::ffff:'.length));
  }
  // fc00::/7 Unique local, fe80::/10 Link-local, ff00::/8 Multicast
  return (
    clean.startsWith('fc') ||
    clean.startsWith('fd') ||
    clean.startsWith('fe8') ||
    clean.startsWith('fe9') ||
    clean.startsWith('fea') ||
    clean.startsWith('feb') ||
    clean.startsWith('ff')
  );
}

function isSafePublicHttpsSyntax(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password || parsed.port) return false;

    const host = parsed.hostname.toLowerCase().replace(/\.$/, '');
    if (!host || host === 'localhost') return false;
    if (net.isIP(host) !== 0 || /^[\d.]+$/.test(host)) return false;
    if (BLOCKED_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix))) return false;
    return host.includes('.');
  } catch {
    return false;
  }
}

async function isAllowedSupplierUrl(rawUrl: string): Promise<boolean> {
  if (!isSafePublicHttpsSyntax(rawUrl)) return false;
  try {
    const { hostname } = new URL(rawUrl);
    const records = await lookup(hostname, { all: true });
    if (!records || records.length === 0) return false;
    return records.every((rec) => !isBlockedIpAddress(rec.address));
  } catch {
    return false;
  }
}

function detectCharsetLabel(contentTypeHeader: string | null, headLatin1: string): string | null {
  const headerMatch = contentTypeHeader?.match(/charset\s*=\s*["']?([a-zA-Z0-9._-]+)/i);
  if (headerMatch?.[1]) return headerMatch[1].toLowerCase().trim();

  const metaCharset = headLatin1.match(/<meta[^>]+charset\s*=\s*["']?\s*([a-zA-Z0-9._-]+)/i);
  if (metaCharset?.[1]) return metaCharset[1].toLowerCase().trim();

  const metaHttpEquiv = headLatin1.match(
    /<meta[^>]+http-equiv=["']?content-type["']?[^>]+charset\s*=\s*([a-zA-Z0-9._-]+)/i
  );
  if (metaHttpEquiv?.[1]) return metaHttpEquiv[1].toLowerCase().trim();

  return null;
}

async function decodeHtmlResponse(response: Response): Promise<string> {
  const buffer = await response.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const headProbe = new TextDecoder('latin1').decode(bytes.subarray(0, Math.min(bytes.length, 4096)));
  const charset = detectCharsetLabel(response.headers.get('content-type'), headProbe);

  if (
    charset === 'iso-8859-1' ||
    charset === 'iso8859-1' ||
    charset === 'latin1' ||
    charset === 'latin-1' ||
    charset === 'windows-1252' ||
    charset === 'cp1252'
  ) {
    return new TextDecoder('windows-1252').decode(bytes);
  }

  if (charset && charset !== 'utf-8' && charset !== 'utf8') {
    try {
      return new TextDecoder(charset).decode(bytes);
    } catch {
      // Fall back to UTF-8 / windows-1252 detection below
    }
  }

  const utf8Text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  if (utf8Text.includes('\uFFFD')) {
    return new TextDecoder('windows-1252').decode(bytes);
  }
  return utf8Text;
}

function isBotChallengeHtml(html: string): boolean {
  const lower = html.toLowerCase();
  if (lower.includes('<title>continuando para a loja')) return true;
  if (lower.includes('name="pow_nonce"') || lower.includes("name='pow_nonce'")) return true;
  if (lower.includes('cf-browser-verification') || lower.includes('challenge-platform')) return true;
  if (lower.includes('<title>just a moment')) return true;
  return false;
}

async function fetchAllowedSupplierHtml(
  startUrl: string,
  userAgent: string
): Promise<{ ok: boolean; html: string; finalUrl: string; blockedByChallenge?: boolean } | null> {
  let currentUrl = startUrl;

  for (let hop = 0; hop < 5; hop++) {
    if (!(await isAllowedSupplierUrl(currentUrl))) return null;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
      const response = await fetch(currentUrl, {
        method: 'GET',
        redirect: 'manual',
        headers: {
          'User-Agent': userAgent,
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'pt-BR,pt;q=0.9,en-US;q=0.8',
        },
        signal: controller.signal,
      });

      const loc = response.headers.get('location');
      if (loc && response.status >= 300 && response.status < 400) {
        const nextUrl = new URL(loc, currentUrl).toString();
        if (!(await isAllowedSupplierUrl(nextUrl))) return null;
        currentUrl = nextUrl;
        continue;
      }

      if (!response.ok) return null;
      const html = await decodeHtmlResponse(response);
      if (isBotChallengeHtml(html)) {
        return { ok: false, html: '', finalUrl: currentUrl, blockedByChallenge: true };
      }
      return { ok: true, html, finalUrl: currentUrl };
    } finally {
      clearTimeout(timeout);
    }
  }

  return null;
}

export interface ExtractedSupplierProduct {
  platform: SupplierPlatform;
  supplierName: string;
  resolvedUrl: string;
  suggestedName: string;
  suggestedDescription: string;
  suggestedImages: string[];
  suggestedCost: number;
  suggestedPrice: number;
  priceDetected: boolean;
  suggestedCategory: string;
  suggestedSizes: string[];
  suggestedFinishes: ('silver' | 'gold' | 'black')[];
  estimatedDeliveryDays: string;
  extractionMethod: string;
  galleryLimited?: boolean;
  notice?: string;
}

function detectPlatform(url: string, siteName?: string): {
  platform: SupplierPlatform;
  supplierName: string;
  estimatedDeliveryDays: string;
} {
  const platform = detectSupplierPlatform(url, siteName);
  const preset = resolveSupplierPreset(platform);
  const supplierName = isRicKn9veReference(url) || isRicKn9veReference(siteName)
    ? 'RicKn9ve'
    : normalizeSupplierName(
        siteName?.trim() ||
          (platform === 'OTHER' || platform === 'DIRECT'
            ? inferSupplierNameFromUrl(url)
            : preset.defaultSupplierName),
        url
      );

  return {
    platform,
    supplierName,
    estimatedDeliveryDays: preset.defaultDeliveryDays,
  };
}

function inferCategoryFromName(name: string): string {
  const lower = name.toLowerCase();
  if (lower.includes('anel') || lower.includes('aliança') || lower.includes('alianca') || lower.includes('sinete')) {
    return 'cat-aneis';
  }
  if (lower.includes('cordão') || lower.includes('cordao') || lower.includes('baiano')) {
    return 'cat-cordoes';
  }
  if (
    (lower.includes('pingente') || lower.includes('cruz') || lower.includes('medalha') || lower.includes('placa')) &&
    !lower.includes('colar') &&
    !lower.includes('corrente')
  ) {
    return 'cat-pingentes';
  }
  if (lower.includes('pulseira') || lower.includes('bracelete')) {
    if (!lower.includes('colar') && !lower.includes('corrente')) {
      return 'cat-pulseiras';
    }
  }
  if (lower.includes('brinco') || lower.includes('argola')) {
    return 'cat-brincos';
  }
  return 'cat-correntes';
}

/**
 * Unwraps login/universal-link redirect URLs (e.g. shopee.com.br/buyer/login?next=https%3A%2F%2Fshopee.com.br%2F...)
 */
function unwrapRedirectTarget(urlStr: string): string {
  try {
    let current = urlStr;
    for (let i = 0; i < 4; i++) {
      const u = new URL(current);
      const nextParam =
        u.searchParams.get('next') ||
        u.searchParams.get('origin_link') ||
        u.searchParams.get('redir') ||
        u.searchParams.get('params_url') ||
        u.searchParams.get('url') ||
        u.searchParams.get('target');
      if (nextParam && nextParam.startsWith('http')) {
        current = decodeURIComponent(nextParam);
      } else {
        break;
      }
    }
    return current;
  } catch {
    return urlStr;
  }
}

/**
 * Extracts first valid BRL price (e.g. R$ 23,99) ignoring strikethrough old prices
 */
function extractPriceFromText(text: string): number | undefined {
  if (!text) return undefined;
  const withoutStrikethrough = text.replace(/\S*\u0336\S*/g, ' ');
  const brlMatch = withoutStrikethrough.match(/R\$\s*(\d{1,4}(?:[.,]\d{2})?)/i);
  if (brlMatch?.[1]) {
    const normalized = brlMatch[1].includes(',')
      ? brlMatch[1].replace(/\./g, '').replace(',', '.')
      : brlMatch[1];
    const parsed = parseFloat(normalized);
    if (!isNaN(parsed) && parsed > 1 && parsed < 5000) {
      return parsed;
    }
  }
  return undefined;
}

function cleanProductTitle(raw: string): string {
  return cleanWhiteLabelTitle(raw);
}

function isInvalidTitle(title: string): boolean {
  if (!title) return true;
  const cleaned = repairCorruptedPortugueseText(title).trim();
  const lower = cleaned.toLowerCase();
  if (cleaned.length < 4) return true;

  const invalidExact = new Set([
    'login',
    'shopee',
    'shopee br',
    'shopee brasil',
    'tiktok',
    'tiktok shop',
    'tiktok - make your day',
    'make your day',
    'shopping on tiktok shop',
    'security check',
    'verify to continue',
    'just a moment...',
    'access denied',
    'moved permanently',
    'continuando para a loja',
    'continuando para a loja...',
  ]);
  if (invalidExact.has(lower)) return true;

  const invalidSubstrings = [
    'ofertas incríveis',
    'melhores preços do mercado',
    'na shopee compensa mais',
    'frete grátis e cupons',
    'faça login',
    'faca login',
    'entrar na conta',
    'verificação de segurança',
    'security check',
    'verify to continue',
    'shopping on tiktok',
    'captcha',
    'continuando para a loja',
    'verificando navegador',
    'atacado, varejo ou drop',
  ];
  return invalidSubstrings.some((sub) => lower.includes(sub));
}

function isInvalidImage(url: string): boolean {
  if (!url || !url.startsWith('http')) return true;
  const lower = url.toLowerCase();
  if (
    lower.includes('tts-logo-dark') ||
    lower.includes('favicon') ||
    lower.includes('eden-va2') ||
    lower.includes('deo.shopeemobile.com') ||
    lower.includes('shopee-pcmall-live-sg/assets') ||
    lower.endsWith('.svg') ||
    lower.endsWith('.ico') ||
    lower.includes('1x1.') ||
    lower.includes('/pixel.') ||
    lower.includes('placeholder') ||
    lower.includes('spinner') ||
    lower.includes('loading.')
  ) {
    return true;
  }

  if (!lower.includes('/produtos/')) {
    if (
      lower.includes('/logo') ||
      lower.includes('logo-') ||
      lower.includes('-logo') ||
      lower.includes('/banner') ||
      lower.includes('/selos/') ||
      lower.includes('/bandeiras/') ||
      lower.includes('whatsapp') ||
      lower.includes('facebook') ||
      lower.includes('instagram')
    ) {
      return true;
    }
  }

  return false;
}

function cleanProductDescription(raw: string, productTitle: string): string {
  return cleanWhiteLabelDescription(raw, productTitle);
}

function canonicalImageKey(url: string): string {
  try {
    const parsed = new URL(url);
    const cleanPath = parsed.pathname
      .toLowerCase()
      .replace(/_(mini|small|thumb|medium|med|p|m|g)(?=\.[a-z0-9]+$)/i, '');
    return `${parsed.hostname.toLowerCase()}${cleanPath}`;
  } catch {
    return url.toLowerCase().trim();
  }
}

function isThumbnailVariant(url: string): boolean {
  return /_(mini|small|thumb|p)(?=\.[a-z0-9]+(?:[?#]|$))/i.test(url);
}

function deduplicateProductImages(images: string[], maxCount = 10): string[] {
  const map = new Map<string, string>();
  for (const rawUrl of images) {
    const url = rawUrl.trim();
    if (!url || isInvalidImage(url)) continue;
    const key = canonicalImageKey(url);
    const existing = map.get(key);
    if (!existing) {
      map.set(key, url);
    } else if (isThumbnailVariant(existing) && !isThumbnailVariant(url)) {
      map.set(key, url);
    }
  }
  return Array.from(map.values()).slice(0, maxCount);
}

async function upgradeWbuyImageUrls(images: string[]): Promise<string[]> {
  const candidates = deduplicateProductImages(images, 10);
  return Promise.all(
    candidates.map(async (imgUrl) => {
      const match = imgUrl.match(
        /^(https:\/\/assets\.sistemawbuy\.com\.br\/arquivos\/[^?#]+)_(mini|small|thumb|p|m)(\.(?:jpg|jpeg|png|webp))(?:\?.*)?$/i
      );
      if (!match) return imgUrl;

      const fullResCandidate = `${match[1]}${match[3]}`;
      if (!(await isAllowedSupplierUrl(fullResCandidate))) return imgUrl;

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 2500);
      try {
        const headRes = await fetch(fullResCandidate, {
          method: 'HEAD',
          redirect: 'manual',
          signal: controller.signal,
        });
        const ct = (headRes.headers.get('content-type') || '').toLowerCase();
        const len = Number(headRes.headers.get('content-length') || '0');
        if (
          headRes.ok &&
          (ct.startsWith('image/') || ct === 'application/octet-stream') &&
          (len === 0 || len > 2048)
        ) {
          return fullResCandidate;
        }
      } catch {
        // Keep original working URL on HEAD timeout/failure
      } finally {
        clearTimeout(timeout);
      }
      return imgUrl;
    })
  );
}

function resolveImageUrl(raw: string, baseUrl: string): string {
  const cleaned = decodeHtmlEntities(raw).replace(/\\\//g, '/').trim();
  if (!cleaned || cleaned.startsWith('data:') || cleaned.startsWith('javascript:')) return '';
  try {
    if (cleaned.startsWith('//')) return `https:${cleaned}`;
    return new URL(cleaned, baseUrl).toString();
  } catch {
    return '';
  }
}

function extractProductGalleryImages(html: string, pageUrl: string, seedImages: string[]): string[] {
  const found: string[] = [];
  const pushValid = (raw: string) => {
    const resolved = resolveImageUrl(raw, pageUrl);
    if (resolved && !isInvalidImage(resolved)) {
      found.push(resolved);
    }
  };

  // Unescape JSON-embedded slashes for CDN regex discovery
  const normalizedHtml = html.replace(/\\\//g, '/');

  // 1. Wbuy product-folder scoped extraction (captures ALL angles of THIS product and ZERO related products)
  const wbuyFolders = new Set<string>();
  for (const seed of seedImages) {
    const m = seed.match(/assets\.sistemawbuy\.com\.br\/arquivos\/([^/"'\s]+)\/produtos\/([^/"'\s]+)\//i);
    if (m?.[1] && m?.[2]) {
      wbuyFolders.add(`${m[1]}/produtos/${m[2]}`);
    }
  }
  if (wbuyFolders.size === 0) {
    const firstZoom = normalizedHtml.match(
      /(?:data-zoom-image|data-large|data-image|og:image)[^>]{0,160}(https?:\/\/assets\.sistemawbuy\.com\.br\/arquivos\/([^/"'\s]+)\/produtos\/([^/"'\s]+)\/[^"'\s)>]+)/i
    );
    if (firstZoom?.[2] && firstZoom?.[3]) {
      wbuyFolders.add(`${firstZoom[2]}/produtos/${firstZoom[3]}`);
    }
  }
  for (const folder of wbuyFolders) {
    const escapedFolder = folder.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const folderRegex = new RegExp(
      `https?:\\/\\/assets\\.sistemawbuy\\.com\\.br\\/arquivos\\/${escapedFolder}\\/[^"'\\s<>\\\\)]+\\.(?:jpg|jpeg|png|webp)(?:\\?[^"'\\s<>\\\\)]*)?`,
      'gi'
    );
    const matches = normalizedHtml.match(folderRegex) || [];
    for (const url of matches) {
      pushValid(url);
    }
  }

  // 2. High-res product gallery attributes across standard e-commerce themes
  const attrRegex =
    /(?:data-zoom-image|data-large-image|data-large|data-big|data-full|data-original|data-image|data-src|data-lazy)=["']([^"']+\.(?:jpg|jpeg|png|webp)(?:\?[^"']*)?)["']/gi;
  let attrMatch: RegExpExecArray | null;
  while ((attrMatch = attrRegex.exec(normalizedHtml)) !== null) {
    if (attrMatch[1]) pushValid(attrMatch[1]);
    if (found.length >= 24) break;
  }

  // 3. Gallery links `<a href="...jpg|png|webp">` and `srcset` highest-resolution candidates
  const anchorImgRegex = /<a[^>]+href=["']([^"']+\.(?:jpg|jpeg|png|webp)(?:\?[^"']*)?)["'][^>]*>/gi;
  let anchorMatch: RegExpExecArray | null;
  while ((anchorMatch = anchorImgRegex.exec(normalizedHtml)) !== null) {
    if (anchorMatch[1]) pushValid(anchorMatch[1]);
    if (found.length >= 30) break;
  }

  // 4. Shopee / TikTok CDN patterns
  const cdnImgs =
    normalizedHtml.match(
      /https?:\/\/[^"'\s\\>]+(?:susercontent\.com\/file\/[a-zA-Z0-9_-]+|ibyteimg\.com\/[^"'\s\\>]+)/gi
    ) || [];
  for (const img of cdnImgs) {
    pushValid(img);
    if (found.length >= 36) break;
  }

  return deduplicateProductImages(found, 12);
}

function htmlFragmentToCleanText(fragment: string): string {
  return decodeHtmlEntities(
    fragment
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(?:p|div|li|tr|h[1-6]|section)>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
  )
    .replace(/[ \t]+/g, ' ')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function extractFullHtmlDescription(html: string): string {
  const patterns = [
    /<(?:div|section|article)[^>]+itemprop=["']description["'][^>]*>([\s\S]{40,8000}?)<\/(?:div|section|article)>/i,
    /<(?:div|section)[^>]+(?:id|class)=["'][^"']*(?:descricao-produto|product-description|description-content|tab-descricao|tab-description|produto-descricao)[^"']*["'][^>]*>([\s\S]{40,8000}?)<\/(?:div|section)>/i,
    /<(?:div|section)[^>]+id=["']descricao["'][^>]*>([\s\S]{40,8000}?)<\/(?:div|section)>/i,
  ];

  for (const regex of patterns) {
    const m = html.match(regex);
    if (m?.[1]) {
      const cleaned = htmlFragmentToCleanText(m[1]);
      if (cleaned.length >= 40) {
        return cleaned;
      }
    }
  }
  return '';
}

/**
 * Extracts Shopee CDN image URLs encoded directly in `image_ids` query param
 */
function extractShopeeImagesFromUrlParams(urlStr: string): string[] {
  try {
    const parsed = new URL(urlStr);
    const rawIds = parsed.searchParams.get('image_ids') || parsed.searchParams.get('image_id');
    if (!rawIds) return [];
    return rawIds
      .split(',')
      .map((id) => id.trim())
      .filter((id) => /^[a-z0-9-]+$/i.test(id) && id.length >= 10)
      .map((id) => `https://down-br.img.susercontent.com/file/${id}`);
  } catch {
    return [];
  }
}

/**
 * Infers available sizes and finishes cleanly from extracted title & description
 */
function inferSizesAndFinishes(
  title: string,
  description: string
): {
  sizes: string[];
  finishes: ('silver' | 'gold' | 'black')[];
} {
  const combined = `${title} ${description}`;
  const lower = combined.toLowerCase();

  const cmMatches = [...combined.matchAll(/\b(\d{2})\s*cm\b/gi)].map((m) => `${m[1]}cm`);
  const uniqueSizes = Array.from(new Set(cmMatches));
  const sizes =
    uniqueSizes.length >= 2
      ? uniqueSizes
      : uniqueSizes.length === 1
        ? uniqueSizes
        : lower.includes('40cm a 70cm') || lower.includes('40 a 70cm')
          ? ['40cm', '45cm', '50cm', '60cm', '70cm']
          : lower.includes('anel') || lower.includes('aliança')
            ? ['16', '18', '20', '22']
            : lower.includes('pulseira')
              ? ['19cm', '21cm']
              : ['45cm', '50cm', '60cm'];

  const finishes: ('silver' | 'gold' | 'black')[] = [];
  if (lower.includes('ouro') || lower.includes('dourad') || lower.includes('18k') || lower.includes('gold')) {
    finishes.push('gold');
  }
  if (lower.includes('prata') || lower.includes('inox') || lower.includes('316l') || lower.includes('aço') || lower.includes('aco') || lower.includes('silver')) {
    finishes.push('silver');
  }
  if (lower.includes('preto') || lower.includes('black') || lower.includes('ônix') || lower.includes('onix')) {
    finishes.push('black');
  }
  if (finishes.length === 0) {
    finishes.push('silver', 'gold');
  }

  return { sizes, finishes };
}

/**
 * Extracts a clean product name from Shopee / TikTok URL slugs,
 * carefully avoiding store usernames in `/<store_username>/<item_id>` URLs!
 */
function extractNameFromUrlSlug(rawUrl: string): {
  productName: string;
  sellerUsername?: string;
  shopeeItemId?: string;
  shopeeShopId?: string;
} {
  try {
    const unwrapped = unwrapRedirectTarget(rawUrl);
    const parsed = new URL(unwrapped);
    const pathname = decodeURIComponent(parsed.pathname);
    const segments = pathname.split('/').filter(Boolean);
    if (segments.length === 0) return { productName: '' };

    // Case 1: Shopee `/product/<shop_id>/<item_id>`
    if (segments[0]?.toLowerCase() === 'product' && /^\d+$/.test(segments[1] || '') && /^\d+$/.test(segments[2] || '')) {
      return {
        productName: '',
        shopeeShopId: segments[1],
        shopeeItemId: segments[2],
      };
    }

    // Case 2: Shopee `/<store_username>/<item_id>` (2 segments where 2nd is numeric item_id)
    // IMPORTANT: segment[0] is the SELLER STORE NAME, NOT the product name!
    if (
      segments.length === 2 &&
      !/^\d+$/.test(segments[0]) &&
      /^\d{6,15}$/.test(segments[1]) &&
      !segments[0].includes('-i.')
    ) {
      return {
        productName: '',
        sellerUsername: segments[0],
        shopeeItemId: segments[1],
      };
    }

    // Case 3: Shopee slug with `-i.<shop_id>.<item_id>` (e.g. `/Corrente-Grumet-Inox-i.278629160.23495643214`)
    for (const seg of segments) {
      const iMatch = seg.match(/^(.+)-i\.(\d+)\.(\d+)$/i);
      if (iMatch) {
        const rawSlug = iMatch[1].replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
        return {
          productName: formatSlugWords(rawSlug),
          shopeeShopId: iMatch[2],
          shopeeItemId: iMatch[3],
        };
      }
    }

    // Case 4: Other e-commerce product slugs (must contain hyphens/spaces and not be a single-word username)
    const ignored = new Set(['buyer', 'login', 'verify', 'traffic', 'product', 'view', 'item', 'shop', 'p', 'list', 'search']);
    for (let i = segments.length - 1; i >= 0; i--) {
      const seg = segments[i];
      if (
        !ignored.has(seg.toLowerCase()) &&
        !/^\d+$/.test(seg) &&
        (seg.includes('-') || seg.includes(' ')) &&
        seg.length > 6
      ) {
        const cleaned = seg.replace(/\.html?$/i, '').replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
        return { productName: formatSlugWords(cleaned) };
      }
    }

    return { productName: '' };
  } catch {
    return { productName: '' };
  }
}

function formatSlugWords(text: string): string {
  if (!text || text.length < 4) return '';
  return text
    .split(' ')
    .map((w) => (w.length > 2 ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : w.toLowerCase()))
    .join(' ');
}

function extractAllMetaContents(html: string, keys: string[]): string[] {
  const metaTags = html.match(/<meta\s+[\s\S]*?>/gi) || [];
  const results: string[] = [];
  const seen = new Set<string>();

  for (const key of keys) {
    const lowerKey = key.toLowerCase();
    for (const tag of metaTags) {
      const propMatch = tag.match(/(?:property|name|itemprop)=["']([^"']+)["']/i);
      const contentMatch = tag.match(/content=["']([\s\S]*?)["'](?:\s|>|\/)/i);
      if (propMatch?.[1]?.toLowerCase() === lowerKey && contentMatch?.[1]) {
        const val = decodeHtmlEntities(contentMatch[1].trim());
        if (val && !seen.has(val)) {
          seen.add(val);
          results.push(val);
        }
      }
    }
  }
  return results;
}

/**
 * Order-agnostic & multiline-safe <meta> tag extractor
 */
function extractMetaContent(html: string, keys: string[]): string {
  return extractAllMetaContents(html, keys)[0] || '';
}

/**
 * Extracts structured product data ONLY from `@type: "Product"` JSON-LD blocks
 * (never from `@type: "WebSite"` or `@type: "Organization"` which contain the store/platform name!)
 */
function extractFromJsonLd(html: string): {
  name?: string;
  description?: string;
  images: string[];
  price?: number;
  sellerName?: string;
} {
  const images: string[] = [];
  let name: string | undefined;
  let description: string | undefined;
  let price: number | undefined;
  let sellerName: string | undefined;

  const scriptRegex = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;

  while ((match = scriptRegex.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(match[1].trim());
      const rawList = Array.isArray(parsed) ? parsed : [parsed];
      const items = rawList.flatMap((entry) =>
        entry && typeof entry === 'object' && Array.isArray(entry['@graph'])
          ? [entry, ...entry['@graph']]
          : [entry]
      );

      for (const item of items) {
        if (!item || typeof item !== 'object') continue;
        const rawType = item['@type'];
        const itemType = (Array.isArray(rawType) ? rawType.join(' ') : String(rawType || '')).toLowerCase();

        // Only read product title/images/price from Product / ProductGroup schema!
        if (!itemType.includes('product')) continue;

        if (item.name && typeof item.name === 'string' && !name) {
          const candidate = cleanProductTitle(item.name);
          if (!isInvalidTitle(candidate)) {
            name = candidate;
          }
        }
        if (item.description && typeof item.description === 'string' && !description) {
          description = decodeHtmlEntities(item.description);
        }
        const pushLdImage = (imgNode: unknown) => {
          if (typeof imgNode === 'string' && !isInvalidImage(imgNode)) {
            images.push(imgNode);
          } else if (Array.isArray(imgNode)) {
            for (const sub of imgNode) pushLdImage(sub);
          } else if (imgNode && typeof imgNode === 'object') {
            const candidate = (imgNode as { url?: unknown; contentUrl?: unknown }).url ??
              (imgNode as { contentUrl?: unknown }).contentUrl;
            if (typeof candidate === 'string' && !isInvalidImage(candidate)) {
              images.push(candidate);
            }
          }
        };
        if (item.image) {
          pushLdImage(item.image);
        }
        if (Array.isArray(item.hasVariant)) {
          for (const variant of item.hasVariant) {
            if (variant && typeof variant === 'object' && 'image' in variant) {
              pushLdImage((variant as { image?: unknown }).image);
            }
          }
        }
        const offers = item.offers;
        if (offers) {
          const offerObj = Array.isArray(offers) ? offers[0] : offers;
          const rawPrice = offerObj?.price ?? offerObj?.lowPrice ?? offerObj?.highPrice;
          if (rawPrice !== undefined && !price) {
            const num = parseFloat(String(rawPrice).replace(',', '.'));
            if (!isNaN(num) && num > 0) price = num;
          }
          if (offerObj?.seller?.name && !sellerName) {
            sellerName = decodeHtmlEntities(String(offerObj.seller.name));
          }
        }
      }
    } catch {
      // ignore invalid JSON-LD blocks
    }
  }

  return { name, description, images, price, sellerName };
}

/**
 * Extracts embedded `og_info` JSON and creator `unique_id` from TikTok Shop share URLs
 */
function extractFromTikTokUrlParams(urlStr: string): {
  title?: string;
  price?: number;
  image?: string;
  sellerHandle?: string;
} {
  try {
    const u = new URL(urlStr);
    let title: string | undefined;
    let price: number | undefined;
    let image: string | undefined;
    const uniqueId = u.searchParams.get('unique_id') || undefined;

    const ogInfoRaw = u.searchParams.get('og_info');
    if (ogInfoRaw) {
      const parsed = JSON.parse(ogInfoRaw);
      if (parsed?.title && typeof parsed.title === 'string') {
        price = extractPriceFromText(parsed.title);
        const cleaned = cleanProductTitle(parsed.title);
        if (!isInvalidTitle(cleaned)) {
          title = cleaned;
        }
      }
      if (parsed?.image && typeof parsed.image === 'string') {
        const unescapedImg = parsed.image.replace(/\\\//g, '/');
        if (!isInvalidImage(unescapedImg)) {
          image = unescapedImg;
        }
      }
    }

    return {
      title,
      price,
      image,
      sellerHandle: uniqueId,
    };
  } catch {
    return {};
  }
}

/**
 * Resolves a Shopee `item_id` via Yahoo Search when the user pasted a `/<store_username>/<item_id>` link
 */
async function lookupShopeeByItemId(itemId: string): Promise<{
  canonicalUrl?: string;
  title?: string;
  description?: string;
  price?: number;
}> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    const yRes = await fetch(`https://br.search.yahoo.com/search?p=site%3Ashopee.com.br+${encodeURIComponent(itemId)}`, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        'Accept-Language': 'pt-BR,pt;q=0.9',
      },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!yRes.ok) return {};

    const yHtml = await yRes.text();
    const ruMatches = [...yHtml.matchAll(/RU=(https%3a%2f%2fshopee\.com\.br[^/]+)/gi)].map((m) =>
      decodeURIComponent(m[1])
    );
    const canonicalUrl = ruMatches.find((u) => u.includes(itemId) && u.includes('-i.'));

    const snippets = [...yHtml.matchAll(/class="[^"]*compText[^"]*"[^>]*>([\s\S]*?)<\/div>/gi)].map((m) =>
      decodeHtmlEntities(m[1].replace(/<[^>]+>/g, '').trim())
    );
    const bestSnippet = snippets.find((s) => s.length > 25 && !s.toLowerCase().includes('moved permanently'));
    const price = bestSnippet ? extractPriceFromText(bestSnippet) : undefined;
    const slugInfo = canonicalUrl ? extractNameFromUrlSlug(canonicalUrl) : { productName: '' };

    return {
      canonicalUrl,
      title: slugInfo.productName || undefined,
      description: bestSnippet,
      price,
    };
  } catch {
    return {};
  }
}

export async function POST(req: NextRequest) {
  try {
    const { error: authError } = await getAuthorizedAdminDb();
    if (authError) return authError;

    const body = await req.json();
    const rawInputUrl = (body.url || '').trim();
    let pastedText = (body.pastedText || '').trim();

    if (!rawInputUrl && !pastedText) {
      return NextResponse.json({ error: 'URL ou texto do anúncio obrigatório' }, { status: 400 });
    }

    // Se o usuário colou o texto completo de compartilhamento da Shopee/TikTok no campo de link
    const urlMatchInInput = rawInputUrl.match(/https?:\/\/[^\s"']+/i);
    const rawUrl = urlMatchInInput ? urlMatchInInput[0] : rawInputUrl;
    if (rawInputUrl.length > rawUrl.length + 5 && !pastedText) {
      pastedText = rawInputUrl.replace(rawUrl, '').trim();
    }

    if (rawUrl && !(await isAllowedSupplierUrl(rawUrl))) {
      return NextResponse.json(
        {
          error:
            'URL inválida ou bloqueada. Utilize um link externo HTTPS público válido do fornecedor ou marketplace.',
        },
        { status: 400 }
      );
    }

    const candidateUnwrapped = unwrapRedirectTarget(rawUrl);
    let finalUrl =
      candidateUnwrapped && (await isAllowedSupplierUrl(candidateUnwrapped))
        ? candidateUnwrapped
        : rawUrl;
    let bestProductUrl = finalUrl;
    let suggestedName = '';
    let suggestedDescription = '';
    const suggestedImages: string[] = [];
    let detectedCost: number | undefined;
    let customSellerName: string | undefined;
    let extractionMethod = 'url-slug';

    // 0A. Check TikTok `og_info` & Shopee `image_ids` directly in URL params
    const initialTikTokParams = extractFromTikTokUrlParams(finalUrl);
    if (initialTikTokParams.title) {
      suggestedName = initialTikTokParams.title;
      extractionMethod = 'tiktok-og-param';
    }
    if (initialTikTokParams.price) {
      detectedCost = initialTikTokParams.price;
    }
    if (initialTikTokParams.image) {
      suggestedImages.push(initialTikTokParams.image);
    }
    if (initialTikTokParams.sellerHandle) {
      customSellerName = `TikTok Shop (@${initialTikTokParams.sellerHandle})`;
    }
    for (const imgUrl of [
      ...extractShopeeImagesFromUrlParams(rawUrl),
      ...extractShopeeImagesFromUrlParams(finalUrl),
    ]) {
      if (!isInvalidImage(imgUrl) && !suggestedImages.includes(imgUrl)) {
        suggestedImages.push(imgUrl);
      }
    }

    // 0B. Resolve short links (s.shopee.com.br, br.shp.ee, vt.tiktok.com, amzn.to, etc.) hop-by-hop
    if (rawUrl && (await isAllowedSupplierUrl(rawUrl))) {
      try {
        let hopUrl = rawUrl;
        for (let hop = 0; hop < 5; hop++) {
          if (!(await isAllowedSupplierUrl(hopUrl))) break;

          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 3500);
          const hopRes = await fetch(hopUrl, {
            method: 'GET',
            redirect: 'manual',
            headers: {
              'User-Agent': 'WhatsApp/2.23.20.0 A',
              Accept: 'text/html,application/xhtml+xml',
            },
            signal: controller.signal,
          });
          clearTimeout(timeout);

          const loc = hopRes.headers.get('location');
          if (!loc) break;

          const nextUrl = new URL(loc, hopUrl).toString();
          if (!(await isAllowedSupplierUrl(nextUrl))) break;

          const rawUnwrappedNext = unwrapRedirectTarget(nextUrl);
          const unwrappedNext = (await isAllowedSupplierUrl(rawUnwrappedNext))
            ? rawUnwrappedNext
            : nextUrl;

          // Check if the redirected URL has TikTok `og_info`
          const hopTikTok = extractFromTikTokUrlParams(unwrappedNext);
          if (hopTikTok.title && !suggestedName) {
            suggestedName = hopTikTok.title;
            extractionMethod = 'tiktok-og-param';
          }
          if (hopTikTok.price && !detectedCost) detectedCost = hopTikTok.price;
          if (hopTikTok.image && !suggestedImages.includes(hopTikTok.image)) {
            suggestedImages.push(hopTikTok.image);
          }
          if (hopTikTok.sellerHandle && !customSellerName) {
            customSellerName = `TikTok Shop (@${hopTikTok.sellerHandle})`;
          }

          if (
            !unwrappedNext.includes('/verify/') &&
            !unwrappedNext.includes('/buyer/login') &&
            !unwrappedNext.includes('/captcha')
          ) {
            bestProductUrl = unwrappedNext;
          }

          finalUrl = unwrappedNext;
          hopUrl = nextUrl;
        }
      } catch {
        // Ignore manual hop errors and proceed
      }
    }

    if (bestProductUrl && (finalUrl.includes('/verify/') || finalUrl.includes('/buyer/login'))) {
      finalUrl = bestProductUrl;
    }

    // 0C. Inspect URL slug / Shopee `/<store_username>/<item_id>` structure
    const slugAnalysis = extractNameFromUrlSlug(bestProductUrl || finalUrl);
    if (slugAnalysis.sellerUsername) {
      customSellerName = `Shopee Brasil (@${slugAnalysis.sellerUsername})`;
    }
    if (slugAnalysis.shopeeItemId && !slugAnalysis.productName) {
      // If we have `/<store_username>/<item_id>` or `/product/<shop_id>/<item_id>`,
      // convert or lookup the canonical Shopee URL so WhatsApp UA gets the full OpenGraph tags!
      if (slugAnalysis.shopeeShopId) {
        bestProductUrl = `https://shopee.com.br/product/${slugAnalysis.shopeeShopId}/${slugAnalysis.shopeeItemId}`;
        finalUrl = bestProductUrl;
      } else {
        const lookedUp = await lookupShopeeByItemId(slugAnalysis.shopeeItemId);
        if (lookedUp.canonicalUrl && (await isAllowedSupplierUrl(lookedUp.canonicalUrl))) {
          bestProductUrl = lookedUp.canonicalUrl;
          finalUrl = lookedUp.canonicalUrl;
        }
        if (lookedUp.title && !suggestedName) {
          suggestedName = lookedUp.title;
          extractionMethod = 'yahoo-index';
        }
        if (lookedUp.description && !suggestedDescription) {
          suggestedDescription = lookedUp.description;
        }
        if (lookedUp.price && !detectedCost) {
          detectedCost = lookedUp.price;
        }
      }
    }

    // 1. Fetch HTML using Social Preview Bot + Standard Browser User-Agent
    let extractedSiteName = '';
    let challengeDetected = false;
    if (finalUrl && (await isAllowedSupplierUrl(finalUrl))) {
      const userAgents = [
        'WhatsApp/2.23.20.0 A',
        'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      ];

      for (const ua of userAgents) {
        const hasFullDescription = Boolean(
          suggestedDescription &&
            suggestedDescription.length >= 80 &&
            !/(?:\.\.\.|…)\s*$/.test(suggestedDescription.trim())
        );
        if (suggestedName && suggestedImages.length >= 4 && detectedCost && hasFullDescription) break;

        try {
          const fetched = await fetchAllowedSupplierHtml(finalUrl, ua);
          if (!fetched) continue;
          if (fetched.blockedByChallenge) {
            challengeDetected = true;
            continue;
          }

          if (fetched.finalUrl) {
            const candidateRaw = unwrapRedirectTarget(fetched.finalUrl);
            const candidateUrl = (await isAllowedSupplierUrl(candidateRaw))
              ? candidateRaw
              : fetched.finalUrl;
            if (
              !candidateUrl.includes('/verify/') &&
              !candidateUrl.includes('/buyer/login') &&
              candidateUrl !== 'https://shopee.com.br/'
            ) {
              finalUrl = candidateUrl;
              bestProductUrl = candidateUrl;
            }
          }

          if (fetched.ok) {
            const html = fetched.html;

            // 1A. Product JSON-LD extraction (strictly @type: Product)
            const ld = extractFromJsonLd(html);
            if (ld.name && !suggestedName) {
              suggestedName = ld.name;
              extractionMethod = 'json-ld';
            }
            if (
              ld.description &&
              (!suggestedDescription ||
                (/(?:\.\.\.|…)\s*$/.test(suggestedDescription.trim()) &&
                  ld.description.length > suggestedDescription.length))
            ) {
              suggestedDescription = ld.description;
            }
            if (ld.images.length > 0) {
              for (const img of ld.images) {
                const resolved = resolveImageUrl(img, finalUrl);
                if (resolved && !isInvalidImage(resolved) && !suggestedImages.includes(resolved)) {
                  suggestedImages.push(resolved);
                }
              }
            }
            if (ld.price && !detectedCost) {
              detectedCost = ld.price;
            }
            if (ld.sellerName && !customSellerName && !isRicKn9veReference(finalUrl)) {
              customSellerName = normalizeSupplierName(ld.sellerName, finalUrl);
            }

            // 1B. Meta tags extraction (order-agnostic, multiline-safe, ALL og:image tags)
            const rawMetaTitle = extractMetaContent(html, ['og:title', 'twitter:title', 'title']);
            if (rawMetaTitle) {
              if (!detectedCost) {
                detectedCost = extractPriceFromText(rawMetaTitle);
              }
              if (!suggestedName && !isInvalidTitle(rawMetaTitle)) {
                const cleaned = cleanProductTitle(rawMetaTitle);
                if (!isInvalidTitle(cleaned)) {
                  suggestedName = cleaned;
                  extractionMethod = 'opengraph';
                }
              }
            }

            const metaImages = extractAllMetaContents(html, [
              'og:image:secure_url',
              'og:image',
              'twitter:image',
              'image',
            ]);
            for (const rawMetaImg of metaImages) {
              const resolved = resolveImageUrl(rawMetaImg, finalUrl);
              if (resolved && !isInvalidImage(resolved) && !suggestedImages.includes(resolved)) {
                suggestedImages.push(resolved);
              }
            }

            const metaDesc = extractMetaContent(html, ['og:description', 'twitter:description', 'description']);
            if (metaDesc && !isInvalidTitle(metaDesc)) {
              if (!detectedCost) {
                detectedCost = extractPriceFromText(metaDesc);
              }
              if (!suggestedDescription) {
                suggestedDescription = metaDesc;
              }
            }

            // 1B.2 Full HTML description block (replaces truncated og:description ending in "...")
            const fullHtmlDesc = extractFullHtmlDescription(html);
            if (
              fullHtmlDesc &&
              (!suggestedDescription ||
                /(?:\.\.\.|…)\s*$/.test(suggestedDescription.trim()) ||
                fullHtmlDesc.length > suggestedDescription.length + 40)
            ) {
              suggestedDescription = fullHtmlDesc;
            }

            const metaSite = extractMetaContent(html, ['og:site_name', 'application-name']);
            if (metaSite && !extractedSiteName && metaSite.length < 60) {
              extractedSiteName = isRicKn9veReference(metaSite) || isRicKn9veReference(finalUrl)
                ? 'RicKn9ve'
                : cleanProductTitle(metaSite);
            }

            const metaPrice = extractMetaContent(html, [
              'product:price:amount',
              'og:price:amount',
              'price',
              'twitter:data1',
            ]);
            if (!detectedCost && metaPrice) {
              const num = parseFloat(metaPrice.replace(/[^\d.,]/g, '').replace(',', '.'));
              if (!isNaN(num) && num > 0) detectedCost = num;
            }

            // 1C. Title tag fallback
            if (!suggestedName) {
              const titleTagMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
              if (titleTagMatch?.[1] && !isInvalidTitle(titleTagMatch[1])) {
                if (!detectedCost) {
                  detectedCost = extractPriceFromText(titleTagMatch[1]);
                }
                const cleaned = cleanProductTitle(titleTagMatch[1]);
                if (!isInvalidTitle(cleaned)) {
                  suggestedName = cleaned;
                  extractionMethod = 'title-tag';
                }
              }
            }

            // 1D. Multi-image product gallery extraction (Wbuy product-folder scoped + generic zoom/gallery/CDNs)
            if (suggestedImages.length < 10) {
              const galleryImages = extractProductGalleryImages(html, finalUrl, suggestedImages);
              for (const img of galleryImages) {
                if (!suggestedImages.includes(img)) {
                  suggestedImages.push(img);
                  if (suggestedImages.length >= 12) break;
                }
              }
            }
          }
        } catch {
          // Try next user-agent or fallback
        }
      }
    }

    // 2. Parse Pasted Text from the user (if user pasted copied announcement text)
    if (pastedText) {
      const normalizedPaste = repairCorruptedPortugueseText(pastedText);
      const lines = normalizedPaste
        .split('\n')
        .map((l: string) => l.trim())
        .filter(Boolean);
      if (!detectedCost) {
        detectedCost = extractPriceFromText(normalizedPaste);
      }
      if (lines.length > 0 && !suggestedName) {
        const cleaned = cleanProductTitle(lines[0]);
        if (!isInvalidTitle(cleaned)) {
          suggestedName = cleaned;
        }
      }
      const imgUrlsInText =
        normalizedPaste.match(/https?:\/\/[^\s"'<>]+\.(?:jpg|jpeg|png|webp)(?:\?[^\s"'<>]*)?/gi) || [];
      for (const u of imgUrlsInText) {
        if (!isInvalidImage(u) && !suggestedImages.includes(u)) suggestedImages.push(u);
      }
      if (lines.length > 1 && (!suggestedDescription || /(?:\.\.\.|…)\s*$/.test(suggestedDescription.trim()))) {
        suggestedDescription = lines.slice(1).join('\n');
      }
      extractionMethod = 'pasted-text';
    }

    // 3. URL Slug Extraction (safe against `/<store_username>/<item_id>`)
    if (!suggestedName || isInvalidTitle(suggestedName)) {
      const bestSlug = extractNameFromUrlSlug(bestProductUrl).productName;
      const finalSlug = extractNameFromUrlSlug(finalUrl).productName;
      const rawSlug = extractNameFromUrlSlug(rawUrl).productName;
      suggestedName = cleanProductTitle(bestSlug || finalSlug || rawSlug);
      if (suggestedName) extractionMethod = 'url-slug';
    }

    const effectiveUrl = bestProductUrl || finalUrl || rawUrl;
    const { platform, supplierName: defaultSupplierName, estimatedDeliveryDays } = detectPlatform(
      effectiveUrl,
      extractedSiteName
    );
    const finalSupplierName = normalizeSupplierName(
      isRicKn9veReference(effectiveUrl) ? 'RicKn9ve' : customSellerName || defaultSupplierName,
      effectiveUrl
    );

    suggestedName = cleanProductTitle(suggestedName);
    if (!suggestedName || isInvalidTitle(suggestedName)) {
      suggestedName = 'Nova Joia em Aço Cirúrgico 316L';
    }

    const cleanedDescription = cleanProductDescription(suggestedDescription, suggestedName);
    const suggestedCategory = inferCategoryFromName(suggestedName);
    const { sizes: suggestedSizes, finishes: suggestedFinishes } = inferSizesAndFinishes(
      suggestedName,
      cleanedDescription
    );
    const priceDetected = Boolean(detectedCost && detectedCost > 0);
    const finalCost = priceDetected && detectedCost ? detectedCost : 29.9;
    // Sugere preço de venda com margem saudável (~3.2x o custo ou mínimo R$ 99,90)
    const calculatedSale = Math.max(99.9, Math.ceil((finalCost * 3.2) / 10) * 10 - 0.1);

    const categoryDefaultImage: Record<string, string> = {
      'cat-aneis': '/images/ring-square.webp',
      'cat-correntes': '/images/chain-grumet.webp',
      'cat-cordoes': '/images/chain-rope.webp',
      'cat-pingentes': '/images/pendant-cross.webp',
      'cat-pulseiras': '/images/bracelet-curb.webp',
      'cat-brincos': '/images/earrings-hoops.webp',
    };

    const upgradedImages = await upgradeWbuyImageUrls(suggestedImages);
    const validImages = deduplicateProductImages(upgradedImages, 10);
    const galleryLimited = challengeDetected && validImages.length <= 1;
    const notice = galleryLimited
      ? 'O site do fornecedor protegeu o carregamento automático das fotos extras. A foto principal foi importada em alta resolução — cole mais fotos (Ctrl+V) ou selecione do aparelho abaixo.'
      : undefined;

    const result: ExtractedSupplierProduct = {
      platform,
      supplierName: finalSupplierName,
      resolvedUrl: effectiveUrl,
      suggestedName,
      suggestedDescription: cleanedDescription,
      suggestedImages:
        validImages.length > 0
          ? validImages
          : [categoryDefaultImage[suggestedCategory] || categoryDefaultImage['cat-correntes']],
      suggestedCost: Number(finalCost.toFixed(2)),
      suggestedPrice: Number(calculatedSale.toFixed(2)),
      priceDetected,
      suggestedCategory,
      suggestedSizes,
      suggestedFinishes,
      estimatedDeliveryDays,
      extractionMethod,
      galleryLimited,
      notice,
    };

    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    console.error('Erro ao extrair dados do link:', error);
    return NextResponse.json({ error: 'Não foi possível processar o link' }, { status: 500 });
  }
}
