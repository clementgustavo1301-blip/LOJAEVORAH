import type { FinishType, Product } from '@/types';

export const DEFAULT_SITE_URL = 'https://www.lojaevorah.com.br';

export function getSiteUrl(): string {
  const candidates = [
    process.env.NEXT_PUBLIC_SITE_URL?.trim(),
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL.trim()}`
      : undefined,
    DEFAULT_SITE_URL,
  ];

  for (const raw of candidates) {
    if (!raw) continue;
    try {
      const normalized = raw.startsWith('http://') || raw.startsWith('https://')
        ? raw
        : `https://${raw}`;
      const parsed = new URL(normalized);
      if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
        continue;
      }
      return parsed.origin;
    } catch {
      continue;
    }
  }

  return DEFAULT_SITE_URL;
}

export function getSiteUrlObject(): URL {
  return new URL(getSiteUrl());
}

export function toAbsoluteUrl(pathOrUrl: string, siteUrl = getSiteUrl()): string {
  const clean = (pathOrUrl || '').trim();
  if (!clean) return `${siteUrl}/images/hero-campaign-1.jpg`;
  if (/^https?:\/\//i.test(clean)) return clean;
  return `${siteUrl}${clean.startsWith('/') ? '' : '/'}${clean}`;
}

export function sanitizeSeoText(raw: string | undefined | null, maxLength = 158): string {
  const cleaned = String(raw || '')
    .replace(/\uFFFD/g, '')
    .replace(/\s+/g, ' ')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .trim();

  if (!cleaned) return '';
  if (cleaned.length <= maxLength) return cleaned;

  const sliced = cleaned.slice(0, maxLength - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > 80 ? sliced.slice(0, lastSpace) : sliced).replace(/[.,;:\-–—]+$/, '')}.`;
}

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

const FINISH_PT_LABELS: Record<FinishType, string> = {
  silver: 'Prateado Polido',
  gold: 'Dourado 18k PVD',
  black: 'Ônix Escovado',
  bicolor: 'Bicolor Prata e Ouro',
};

export interface CategorySeoEntry {
  slug: string;
  name: string;
  title: string;
  description: string;
  heading: string;
  editorialIntro: string;
  keywords: string[];
}

export const CATEGORY_SEO_MAP: Record<string, CategorySeoEntry> = {
  correntes: {
    slug: 'correntes',
    name: 'Correntes',
    title: 'Correntes Masculinas em Aço Cirúrgico 316L & Prata 925',
    description:
      'Correntes Grumet, Cartier, Veneziana e elos diamantados em Aço Cirúrgico 316L e Prata 925. À prova d\'água, hipoalergênicas, frete grátis e garantia vitalícia.',
    heading: 'Correntes em Aço Cirúrgico 316L & Prata 925',
    editorialIntro:
      'Elos maciços com lapidação espelhada concebidos para uso ininterrupto no mar, treino e cotidiano sem oxidar ou escurecer.',
    keywords: ['corrente masculina aço 316l', 'corrente prata 925', 'corrente grumet inox', 'corrente à prova d\'água'],
  },
  aneis: {
    slug: 'aneis',
    name: 'Anéis',
    title: 'Anéis em Aço Cirúrgico 316L & Prata 925',
    description:
      'Anéis sinete, minimalistas, escovados e polidos em Aço Inoxidável 316L e Prata 925. Não ficam pretos na água, livres de níquel e com primeira troca grátis.',
    heading: 'Anéis Arquitetônicos em Aço 316L & Prata 925',
    editorialIntro:
      'Geometria precisa do aro 16 ao 26 com acabamento interno anatômico, hipoalergênico e imune à oxidação.',
    keywords: ['anel masculino aço cirúrgico', 'anel sinete prata 925', 'anel inox 316l', 'anel que não escurece'],
  },
  pulseiras: {
    slug: 'pulseiras',
    name: 'Pulseiras',
    title: 'Pulseiras e Braceletes Masculinos em Aço 316L & Prata 925',
    description:
      'Pulseiras Grumet, elos duplos e braceletes minimalistas em Aço Cirúrgico 316L à prova d\'água, suor e maresia com garantia vitalícia EVORAH.',
    heading: 'Pulseiras & Braceletes de Alta Resistência',
    editorialIntro:
      'Fechos de precisão e elos calibrados para combinar com relógios ou composições em camadas sem perder o polimento.',
    keywords: ['pulseira masculina aço 316l', 'bracelete masculino inox', 'pulseira prata 925', 'pulseira à prova d\'água'],
  },
  pingentes: {
    slug: 'pingentes',
    name: 'Pingentes',
    title: 'Pingentes Minimalistas, Placas e Cruzes em Aço 316L',
    description:
      'Pingentes geométricos, cruzes e medalhas lapidadas a laser em Aço Cirúrgico 316L e Prata 925. Hipoalergênicos, resistentes à água e com frete grátis.',
    heading: 'Pingentes & Símbolos Lapidados',
    editorialIntro:
      'Peças de assinatura com corte limpo e contra-argola reforçada para correntes de 2 mm a 6 mm.',
    keywords: ['pingente masculino aço 316l', 'pingente cruz inox', 'pingente minimalista prata'],
  },
  cordoes: {
    slug: 'cordoes',
    name: 'Cordões',
    title: 'Cordões Baianos, Trançados e Venezianos em Aço 316L',
    description:
      'Cordões baianos, torcidos e venezianos em Aço Cirúrgico 316L com brilho contínuo, resistência total ao mar e suor e garantia vitalícia.',
    heading: 'Cordões Trançados & Venezianos',
    editorialIntro:
      'Textura contínua e caimento fluido sobre a pele com proteção permanente contra maresia, perfume e suor.',
    keywords: ['cordão baiano aço 316l', 'cordão masculino inox', 'cordão à prova d\'água'],
  },
  brincos: {
    slug: 'brincos',
    name: 'Brincos',
    title: 'Brincos e Argolas Hipoalergênicos em Aço Cirúrgico 316L',
    description:
      'Brincos de argola click e pontos de luz em Aço Cirúrgico 316L livres de níquel reativo. Seguros para peles sensíveis, banho diário e mar.',
    heading: 'Brincos & Argolas Hipoalergênicos',
    editorialIntro:
      'Liga cirúrgica grau médico livre de níquel reativo e cádmio, projetada para uso contínuo sem irritações.',
    keywords: ['brinco argola masculino aço cirúrgico', 'brinco hipoalergênico 316l', 'argola click inox'],
  },
};

export interface FaqItem {
  question: string;
  answer: string;
}

export const EVORAH_FAQ_ITEMS: FaqItem[] = [
  {
    question: 'As joias em Aço Cirúrgico 316L da EVORAH escurecem, enferrujam ou ficam pretas?',
    answer:
      'Não. O Aço Cirúrgico 316L contém cromo e molibdênio em sua composição estrutural, formando uma película passiva anticorrosiva permanente. Diferente de bijuterias ou semijoias apenas folheadas, a liga 316L maciça não oxida, não enferruja e não fica preta, contando com Garantia Vitalícia EVORAH contra oxidação.',
  },
  {
    question: 'Posso entrar no mar, piscina, academia e tomar banho com as peças?',
    answer:
      'Sim. Todas as correntes, pulseiras, anéis, pingentes e brincos EVORAH em Aço Cirúrgico 316L são 100% à prova d\'água, resistentes ao sal marinho, cloro de piscina e suor intenso de treinos. Para conservar o brilho espelhado, basta enxaguar com água doce e sabão neutro periodicamente.',
  },
  {
    question: 'Qual a diferença entre Aço Cirúrgico 316L, Prata 925 e peças banhadas comuns?',
    answer:
      'Peças banhadas comuns usam latão ou zamac por baixo de uma camada fina que desgasta em poucas semanas. Já o Aço Cirúrgico 316L é um metal nobre de grau médico extremamente duro e imune à água, enquanto a Prata 925 legítima possui 92,5% de prata pura com brilho clássico de alta joalheria e possibilidade de repolimento vitalício.',
  },
  {
    question: 'As joias EVORAH causam alergia ou irritação na pele?',
    answer:
      'Não. Trabalhamos exclusivamente com ligas hipoalergênicas livres de chumbo, cádmio e níquel reativo superficial — a mesma especificação metalúrgica utilizada em instrumentação cirúrgica e relojoaria suíça, segura até para peles sensíveis.',
  },
  {
    question: 'Como funcionam o Frete Grátis, o prazo de entrega e a Primeira Troca Gratuita?',
    answer:
      'Oferecemos Frete Grátis segurado para todo o Brasil com código de rastreamento atualizado. Além dos 7 dias corridos de Direito de Arrependimento integral previsto no Art. 49 do CDC, a EVORAH garante até 30 dias corridos para a primeira troca gratuita caso queira ajustar o aro do anel ou o comprimento da corrente.',
  },
  {
    question: 'Como economizar montando um conjunto de joias na EVORAH?',
    answer:
      'Na página Monte seu Kit EVORAH (/monte-seu-kit), você combina correntes, pulseiras, anéis e pingentes nos acabamentos Prateado, Dourado ou Ônix e desbloqueia desconto progressivo automático de até 10% OFF diretamente na sacola, além de 5% extra no pagamento via PIX.',
  },
];

export function buildFaqJsonLd(items: FaqItem[] = EVORAH_FAQ_ITEMS) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

export function buildStoreGraphJsonLd(siteUrl = getSiteUrl()) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'OnlineStore',
        '@id': `${siteUrl}/#organization`,
        name: 'EVORAH EXPERIENCE',
        alternateName: 'EVORAH Joias',
        description:
          'Joalheria contemporânea especializada em joias à prova d\'água e hipoalergênicas em Aço Cirúrgico 316L e Prata 925 com garantia vitalícia contra oxidação.',
        url: siteUrl,
        logo: {
          '@type': 'ImageObject',
          url: `${siteUrl}/brand/evorah-logo-square.png`,
          width: 512,
          height: 512,
        },
        image: `${siteUrl}/images/hero-campaign-1.jpg`,
        email: 'atendimento@evorah.com.br',
        areaServed: {
          '@type': 'Country',
          name: 'BR',
        },
        hasMerchantReturnPolicy: {
          '@type': 'MerchantReturnPolicy',
          '@id': `${siteUrl}/#return-policy`,
          applicableCountry: 'BR',
          returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
          merchantReturnDays: 7,
          returnMethod: 'https://schema.org/ReturnByMail',
          returnFees: 'https://schema.org/FreeReturn',
          merchantReturnLink: `${siteUrl}/trocas-e-devolucoes`,
        },
        contactPoint: {
          '@type': 'ContactPoint',
          contactType: 'customer support',
          email: 'atendimento@evorah.com.br',
          availableLanguage: ['Portuguese'],
          areaServed: 'BR',
        },
      },
      {
        '@type': 'WebSite',
        '@id': `${siteUrl}/#website`,
        url: siteUrl,
        name: 'EVORAH EXPERIENCE',
        inLanguage: 'pt-BR',
        publisher: { '@id': `${siteUrl}/#organization` },
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${siteUrl}/produtos?search={search_term_string}`,
          },
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  };
}

export function buildProductGraphJsonLd(product: Product, siteUrl = getSiteUrl()) {
  const effectivePrice = Number(product.promotionalPrice || product.price).toFixed(2);
  const oneYearAhead = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
    .toISOString()
    .split('T')[0];
  const absoluteImages = (product.images?.length ? product.images : ['/images/hero-campaign-1.jpg']).map(
    (img) => toAbsoluteUrl(img, siteUrl)
  );
  const finishLabels = (product.availableFinishes || [])
    .map((f) => FINISH_PT_LABELS[f])
    .filter(Boolean)
    .join(', ');
  const categorySlug = product.category?.slug || '';
  const categoryName = product.category?.name || CATEGORY_SEO_MAP[categorySlug]?.name || 'Catálogo';
  const categoryUrl = categorySlug
    ? `${siteUrl}/produtos?category=${categorySlug}`
    : `${siteUrl}/produtos`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Product',
        '@id': `${siteUrl}/produto/${product.slug}#product`,
        name: product.name,
        description:
          product.description ||
          `${product.name} em ${product.material || 'Aço Cirúrgico 316L'} à prova d'água, hipoalergênico e com Garantia Vitalícia EVORAH.`,
        image: absoluteImages,
        sku: product.id,
        mpn: product.id,
        material: product.material || 'Aço Cirúrgico 316L',
        ...(finishLabels ? { color: finishLabels } : {}),
        category: categoryName,
        brand: {
          '@type': 'Brand',
          name: 'EVORAH',
        },
        offers: {
          '@type': 'Offer',
          url: `${siteUrl}/produto/${product.slug}`,
          priceCurrency: 'BRL',
          price: effectivePrice,
          priceValidUntil: oneYearAhead,
          availability: 'https://schema.org/InStock',
          itemCondition: 'https://schema.org/NewCondition',
          seller: {
            '@id': `${siteUrl}/#organization`,
          },
          shippingDetails: {
            '@type': 'OfferShippingDetails',
            shippingRate: {
              '@type': 'MonetaryAmount',
              value: '0.00',
              currency: 'BRL',
            },
            shippingDestination: {
              '@type': 'DefinedRegion',
              addressCountry: 'BR',
            },
            deliveryTime: {
              '@type': 'ShippingDeliveryTime',
              handlingTime: {
                '@type': 'QuantitativeValue',
                minValue: 0,
                maxValue: 1,
                unitCode: 'DAY',
              },
              transitTime: {
                '@type': 'QuantitativeValue',
                minValue: 2,
                maxValue: 6,
                unitCode: 'DAY',
              },
            },
          },
          hasMerchantReturnPolicy: {
            '@type': 'MerchantReturnPolicy',
            applicableCountry: 'BR',
            returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
            merchantReturnDays: 7,
            returnMethod: 'https://schema.org/ReturnByMail',
            returnFees: 'https://schema.org/FreeReturn',
            merchantReturnLink: `${siteUrl}/trocas-e-devolucoes`,
          },
        },
        ...(product.reviewsCount > 0 && product.rating > 0
          ? {
              aggregateRating: {
                '@type': 'AggregateRating',
                ratingValue: Number(product.rating).toFixed(1),
                reviewCount: product.reviewsCount,
                bestRating: '5',
                worstRating: '1',
              },
            }
          : {}),
        ...(product.reviews && product.reviews.length > 0
          ? {
              review: product.reviews.slice(0, 10).map((rev) => ({
                '@type': 'Review',
                author: {
                  '@type': 'Person',
                  name: rev.authorName,
                },
                datePublished: rev.createdAt.split('T')[0],
                reviewBody: rev.comment,
                reviewRating: {
                  '@type': 'Rating',
                  ratingValue: rev.rating,
                  bestRating: '5',
                  worstRating: '1',
                },
              })),
            }
          : {}),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Início',
            item: `${siteUrl}/`,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: categoryName,
            item: categoryUrl,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: product.name,
            item: `${siteUrl}/produto/${product.slug}`,
          },
        ],
      },
    ],
  };
}

export function buildCollectionGraphJsonLd(params: {
  title: string;
  description: string;
  canonicalPath: string;
  products: Product[];
  siteUrl?: string;
}) {
  const siteUrl = params.siteUrl || getSiteUrl();
  const pageUrl = `${siteUrl}${params.canonicalPath}`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${pageUrl}#collection`,
        url: pageUrl,
        name: params.title,
        description: params.description,
        inLanguage: 'pt-BR',
        isPartOf: { '@id': `${siteUrl}/#website` },
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: params.products.length,
          itemListElement: params.products.slice(0, 24).map((prod, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            url: `${siteUrl}/produto/${prod.slug}`,
            name: prod.name,
          })),
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Início',
            item: `${siteUrl}/`,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: params.title,
            item: pageUrl,
          },
        ],
      },
    ],
  };
}
