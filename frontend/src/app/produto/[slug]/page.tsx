import React from 'react';
import type { Metadata } from 'next';
import { fetchProductBySlug, fetchProducts } from '@/lib/api';
import { ProductDetailClient } from '@/components/product/product-detail-client';
import { ProductReviewsSection } from '@/components/product/product-reviews-section';
import { FaqSection } from '@/components/seo/faq-section';
import {
  buildProductGraphJsonLd,
  getSiteUrl,
  sanitizeSeoText,
  serializeJsonLd,
  toAbsoluteUrl,
} from '@/lib/site-seo';

export const dynamic = 'force-dynamic';
export const dynamicParams = true;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await fetchProductBySlug(slug);

  if (!product) {
    return {
      title: 'Peça não encontrada',
      robots: { index: false, follow: false },
    };
  }

  const siteUrl = getSiteUrl();
  const effectivePrice = Number(product.promotionalPrice || product.price).toFixed(2);
  const material = product.material || 'Aço Cirúrgico 316L';
  const cleanDesc = sanitizeSeoText(product.description, 125);
  const description = cleanDesc
    ? `${cleanDesc} À prova d'água, frete grátis e garantia vitalícia.`
    : `${product.name} em ${material}. À prova d'água, hipoalergênica, frete grátis para todo o Brasil e Garantia Vitalícia EVORAH.`;
  const primaryImage = toAbsoluteUrl(
    product.images?.[0] || '/images/hero-campaign-1.jpg',
    siteUrl
  );

  return {
    title: `${product.name} em ${material}`,
    description: sanitizeSeoText(description, 160),
    alternates: {
      canonical: `/produto/${product.slug}`,
    },
    openGraph: {
      type: 'website',
      locale: 'pt_BR',
      siteName: 'EVORAH EXPERIENCE',
      title: `${product.name} | EVORAH`,
      description: sanitizeSeoText(description, 160),
      url: `/produto/${product.slug}`,
      images: [
        {
          url: primaryImage,
          alt: `${product.name} — ${material} EVORAH`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${product.name} | EVORAH`,
      description: sanitizeSeoText(description, 160),
      images: [primaryImage],
    },
    other: {
      'product:brand': 'EVORAH',
      'product:availability': 'in stock',
      'product:condition': 'new',
      'product:price:amount': effectivePrice,
      'product:price:currency': 'BRL',
      'product:retailer_item_id': product.id,
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const [product, allProducts] = await Promise.all([
    fetchProductBySlug(slug),
    fetchProducts(),
  ]);

  const relatedProducts = allProducts
    .filter((p) => p.slug !== slug && p.id !== product?.id)
    .slice(0, 4);

  const siteUrl = getSiteUrl();
  const productJsonLd = product
    ? serializeJsonLd(buildProductGraphJsonLd(product, siteUrl))
    : null;

  return (
    <>
      {productJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: productJsonLd }}
        />
      )}
      <ProductDetailClient
        initialProduct={product}
        relatedProducts={relatedProducts}
        slug={slug}
      />
      {product && (
        <div className="w-full bg-brand-background px-4 sm:px-8 lg:px-12 pb-16 space-y-8">
          <div className="max-w-[1300px] mx-auto">
            <ProductReviewsSection
              productSlug={product.slug}
              productName={product.name}
              initialReviews={product.reviews || []}
              initialAverage={product.rating}
              initialCount={product.reviewsCount}
            />
            <FaqSection
              compact
              includeJsonLd={false}
              eyebrow="Dúvidas sobre esta peça"
              title="Resistência à Água, Garantia e Troca Grátis"
              subtitle="Respostas diretas sobre durabilidade no mar e suor, materiais hipoalergênicos e política de envio EVORAH."
            />
          </div>
        </div>
      )}
    </>
  );
}
