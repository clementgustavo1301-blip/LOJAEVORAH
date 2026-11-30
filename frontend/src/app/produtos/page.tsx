import React from 'react';
import type { Metadata } from 'next';
import { fetchCategories, fetchProducts } from '@/lib/api';
import { ProductsCatalogClient } from '@/components/product/products-catalog-client';
import {
  buildCollectionGraphJsonLd,
  CATEGORY_SEO_MAP,
  serializeJsonLd,
} from '@/lib/site-seo';
import { FinishType } from '@/types';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{
    category?: string;
    finish?: string;
    search?: string;
    bestSeller?: string;
    isNew?: string;
  }>;
}): Promise<Metadata> {
  const params = await searchParams;
  const category = (params.category || '').toLowerCase();
  const catMeta = CATEGORY_SEO_MAP[category];

  if (catMeta) {
    const canonicalPath = `/produtos?category=${category}`;
    return {
      title: catMeta.title,
      description: catMeta.description,
      keywords: catMeta.keywords,
      alternates: { canonical: canonicalPath },
      openGraph: {
        type: 'website',
        locale: 'pt_BR',
        siteName: 'EVORAH EXPERIENCE',
        title: `${catMeta.title} | EVORAH`,
        description: catMeta.description,
        url: canonicalPath,
        images: [
          {
            url: '/images/hero-campaign-4.jpg',
            width: 1408,
            height: 768,
            alt: catMeta.heading,
          },
        ],
      },
      twitter: {
        card: 'summary_large_image',
        title: `${catMeta.title} | EVORAH`,
        description: catMeta.description,
        images: ['/images/hero-campaign-4.jpg'],
      },
    };
  }

  if (params.bestSeller === 'true') {
    return {
      title: 'Joias Mais Vendidas em Aço 316L & Prata 925',
      description:
        'Conheça as correntes, pulseiras e anéis à prova d\'água mais desejados da EVORAH EXPERIENCE com frete grátis e garantia vitalícia.',
      alternates: { canonical: '/produtos?bestSeller=true' },
      openGraph: {
        title: 'Mais Vendidos | EVORAH EXPERIENCE',
        description:
          'As peças em Aço Cirúrgico 316L e Prata 925 mais escolhidas da coleção EVORAH.',
        url: '/produtos?bestSeller=true',
        images: ['/images/hero-campaign-1.jpg'],
      },
    };
  }

  if (params.isNew === 'true') {
    return {
      title: 'Lançamentos em Joias Aço Cirúrgico 316L & Prata 925',
      description:
        'Novidades em correntes, pulseiras, anéis e pingentes EVORAH à prova d\'água com acabamento espelhado e 5% OFF no PIX.',
      alternates: { canonical: '/produtos?isNew=true' },
      openGraph: {
        title: 'Lançamentos Recentes | EVORAH EXPERIENCE',
        description:
          'Novas peças em Aço Cirúrgico 316L e Prata 925 com Garantia Vitalícia.',
        url: '/produtos?isNew=true',
        images: ['/images/hero-campaign-3.jpg'],
      },
    };
  }

  return {
    title: 'Catálogo de Joias em Aço Cirúrgico 316L & Prata 925',
    description:
      'Explore o catálogo completo EVORAH EXPERIENCE: correntes, anéis, pulseiras, cordões, pingentes e brincos à prova d\'água, hipoalergênicos e com garantia vitalícia.',
    alternates: { canonical: '/produtos' },
    openGraph: {
      type: 'website',
      locale: 'pt_BR',
      siteName: 'EVORAH EXPERIENCE',
      title: 'Catálogo Completo | EVORAH Joias em Aço 316L & Prata 925',
      description:
        'Joias contemporâneas resistentes à água, mar e suor com frete grátis para todo o Brasil.',
      url: '/produtos',
      images: ['/images/hero-campaign-1.jpg'],
    },
    robots: params.search ? { index: false, follow: true } : undefined,
  };
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{
    category?: string;
    finish?: string;
    search?: string;
    bestSeller?: string;
    isNew?: string;
  }>;
}) {
  const [resolvedParams, initialProducts, categories] = await Promise.all([
    searchParams,
    fetchProducts(),
    fetchCategories(),
  ]);

  const activeCategory = (resolvedParams.category || '').toLowerCase();
  const catMeta = CATEGORY_SEO_MAP[activeCategory];
  const collectionProducts = activeCategory
    ? initialProducts.filter(
        (p) =>
          p.category?.slug?.toLowerCase() === activeCategory ||
          p.categoryId?.toLowerCase().includes(activeCategory)
      )
    : initialProducts;

  const collectionJsonLd = serializeJsonLd(
    buildCollectionGraphJsonLd({
      title: catMeta ? catMeta.heading : 'Catálogo EVORAH EXPERIENCE',
      description: catMeta
        ? catMeta.description
        : 'Acervo de joias em Aço Cirúrgico 316L e Prata 925 à prova d\'água.',
      canonicalPath: catMeta ? `/produtos?category=${activeCategory}` : '/produtos',
      products: collectionProducts.length > 0 ? collectionProducts : initialProducts,
    })
  );

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: collectionJsonLd }}
      />
      <ProductsCatalogClient
        initialProducts={initialProducts}
        categories={categories}
        initialFilters={{
          category: resolvedParams.category || '',
          finish: (resolvedParams.finish as FinishType) || '',
          search: resolvedParams.search || '',
          bestSeller: resolvedParams.bestSeller === 'true',
          isNew: resolvedParams.isNew === 'true',
        }}
      />
    </>
  );
}
