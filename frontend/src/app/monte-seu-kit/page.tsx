import type { Metadata } from 'next';
import { fetchCategories, fetchProducts } from '@/lib/api';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { DEFAULT_KIT_SETTINGS, mapKitSettingsRow } from '@/lib/kit-pricing';
import { KitBuilderClient } from '@/components/kit/kit-builder-client';
import { getSiteUrl, serializeJsonLd } from '@/lib/site-seo';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Monte seu Kit de Joias em Aço 316L & Prata 925 com até 10% OFF',
  description:
    'Personalize seu Kit EVORAH combinando correntes, pulseiras, anéis e pingentes à prova d\'água com desconto progressivo automático de até 10% OFF + 5% OFF no PIX e frete grátis.',
  alternates: {
    canonical: '/monte-seu-kit',
  },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    siteName: 'EVORAH EXPERIENCE',
    title: 'Monte seu Kit EVORAH | Até 10% OFF + Frete Grátis',
    description:
      'Escolha suas peças em Aço Cirúrgico 316L e Prata 925 nos acabamentos Prateado, Dourado ou Ônix e desbloqueie desconto progressivo.',
    url: '/monte-seu-kit',
    images: [
      {
        url: '/images/hero-campaign-2.jpg',
        width: 1408,
        height: 768,
        alt: 'Monte seu Kit EVORAH — Correntes, Pulseiras e Anéis em Aço 316L',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Monte seu Kit EVORAH | Até 10% OFF + Frete Grátis',
    description:
      'Combine correntes, pulseiras, anéis e pingentes à prova d\'água com desconto progressivo.',
    images: ['/images/hero-campaign-2.jpg'],
  },
};

async function loadInitialKitSettings() {
  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return DEFAULT_KIT_SETTINGS;

    const { data } = await supabase
      .from('kit_settings')
      .select(
        'id, enabled, title, subtitle, min_items, max_items, max_discount_percent, tiers, allow_coupon_stacking, updated_at'
      )
      .eq('id', 'default')
      .maybeSingle();

    return data ? mapKitSettingsRow(data as Record<string, unknown>) : DEFAULT_KIT_SETTINGS;
  } catch {
    return DEFAULT_KIT_SETTINGS;
  }
}

export default async function MonteSeuKitPage() {
  const [products, categories, settings] = await Promise.all([
    fetchProducts().catch(() => []),
    fetchCategories().catch(() => []),
    loadInitialKitSettings(),
  ]);

  const siteUrl = getSiteUrl();
  const kitJsonLd = serializeJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${siteUrl}/monte-seu-kit#webpage`,
        url: `${siteUrl}/monte-seu-kit`,
        name: settings.title || 'Monte seu Kit EVORAH',
        description: settings.subtitle,
        inLanguage: 'pt-BR',
        isPartOf: { '@id': `${siteUrl}/#website` },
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
            name: 'Monte seu Kit',
            item: `${siteUrl}/monte-seu-kit`,
          },
        ],
      },
    ],
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: kitJsonLd }}
      />
      <KitBuilderClient
        initialProducts={products}
        initialCategories={categories}
        initialSettings={settings}
      />
    </>
  );
}
