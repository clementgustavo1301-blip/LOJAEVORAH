import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { fetchProducts } from '@/lib/api';
import { ProductCard } from '@/components/product/product-card';
import { HeroRotatingBanner } from '@/components/home/hero-banners';
import { AtelierManifesto } from '@/components/home/atelier-manifesto';
import { CategoryIcon, CategoryIconName } from '@/components/home/category-icons';
import { FaqSection } from '@/components/seo/faq-section';
import { ATELIER_MANIFESTO_BLUR_DATA_URL } from '@/lib/media-placeholders';
import { ArrowRight } from 'lucide-react';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'EVORAH EXPERIENCE | Joias em Aço Cirúrgico 316L & Prata 925 À Prova D\'Água',
  description:
    'Correntes, pulseiras, anéis e pingentes em Aço Cirúrgico 316L e Prata 925 que não escurecem na água, mar ou suor. Frete grátis para todo o Brasil, 5% OFF no PIX e Garantia Vitalícia.',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    siteName: 'EVORAH EXPERIENCE',
    title: 'EVORAH EXPERIENCE | Joias em Aço Cirúrgico 316L & Prata 925',
    description:
      'Joias à prova d\'água e hipoalergênicas com Garantia Vitalícia contra oxidação, frete grátis e até 10% OFF montando seu Kit.',
    url: '/',
    images: [
      {
        url: '/images/hero-campaign-1.jpg',
        width: 1408,
        height: 768,
        alt: 'Coleção EVORAH EXPERIENCE — Joias em Aço Cirúrgico 316L e Prata 925',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'EVORAH EXPERIENCE | Joias em Aço Cirúrgico 316L & Prata 925',
    description:
      'Correntes, anéis e pulseiras à prova d\'água com Garantia Vitalícia e frete grátis.',
    images: ['/images/hero-campaign-1.jpg'],
  },
};

const CATEGORIES: { name: string; slug: CategoryIconName }[] = [
  { name: 'Correntes', slug: 'correntes' },
  { name: 'Anéis', slug: 'aneis' },
  { name: 'Pulseiras', slug: 'pulseiras' },
  { name: 'Pingentes', slug: 'pingentes' },
  { name: 'Cordões', slug: 'cordoes' },
  { name: 'Brincos', slug: 'brincos' },
];

export default async function HomePage() {
  const allProducts = await fetchProducts();
  const bestSellers = allProducts.filter((p) => p.isBestSeller).slice(0, 4);
  const newArrivals = allProducts.filter((p) => p.isNew).slice(0, 4);
  const goldCollection = allProducts
    .filter((p) => p.availableFinishes?.includes('gold'))
    .slice(0, 4);

const TRUST_BAR = [
  'Frete grátis em todas as compras',
  'Garantia vitalícia contra oxidação',
  'À prova d\u2019água',
  '1ª troca grátis em até 30 dias',
  '5% OFF no PIX',
] as const;

  return (
    <div className="flex flex-col w-full bg-brand-background text-brand-text">
      {/* 1. Hero Editorial */}
      <HeroRotatingBanner />

      {/* Barra de diferenciais EVORAH (relatório EVORAH x Argennti, 04/12/2026) */}
      <section className="bg-[#0A0A0A] text-white px-6 sm:px-10 lg:px-12 py-3.5">
        <div className="max-w-[1380px] mx-auto flex flex-wrap items-center justify-center gap-x-8 gap-y-2">
          {TRUST_BAR.map((item) => (
            <span
              key={item}
              className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.16em] text-white/90"
            >
              {item}
            </span>
          ))}
        </div>
      </section>

      {/* 2. Mais Vendidos */}
      <section className="py-12 sm:py-16 px-6 sm:px-10 lg:px-12 border-b border-brand-border bg-white">
        <div className="max-w-[1380px] mx-auto">
          <div className="flex items-end justify-between mb-8">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-brand-gold block mb-1">
                Seleção Essencial
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-normal text-brand-text tracking-tight">
                Mais Vendidos
              </h2>
            </div>
            <Link
              href="/produtos?bestSeller=true"
              className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-text hover:text-brand-gold flex items-center gap-2 transition-colors"
            >
              <span>Ver seleção</span>
              <ArrowRight className="w-3.5 h-3.5 stroke-[1.5]" />
            </Link>
          </div>

          {bestSellers.length > 0 ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {bestSellers.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  priority={index < 2}
                />
              ))}
            </div>
          ) : (
            <div className="py-12 border border-brand-border bg-brand-background/50 text-center">
              <p className="text-xs text-brand-textMuted">
                Em breve novas peças disponíveis nesta seleção.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Coleção Dourada — acabamento dourado (relatório EVORAH x Argennti) */}
      {goldCollection.length > 0 && (
        <section className="py-12 sm:py-16 px-6 sm:px-10 lg:px-12 border-b border-brand-border bg-brand-background">
          <div className="max-w-[1380px] mx-auto">
            <div className="flex items-end justify-between mb-8">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-brand-gold block mb-1">
                  Acabamento Dourado
                </span>
                <h2 className="font-serif text-2xl sm:text-3xl font-normal text-brand-text tracking-tight">
                  Coleção Dourada
                </h2>
              </div>
              <Link
                href="/produtos?finish=gold"
                className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-text hover:text-brand-gold flex items-center gap-2 transition-colors"
              >
                <span>Ver coleção</span>
                <ArrowRight className="w-3.5 h-3.5 stroke-[1.5]" />
              </Link>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {goldCollection.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  priority={index < 2}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 3. Pilares Arquitetônicos */}
      <section className="border-b border-brand-border bg-white px-6 sm:px-10 lg:px-12 py-7">
        <div className="max-w-[1380px] mx-auto grid grid-cols-1 sm:grid-cols-3 gap-8 sm:gap-10 divide-y sm:divide-y-0 sm:divide-x divide-brand-border">
          <div className="sm:pr-8 pt-3 sm:pt-0 first:pt-0">
            <span className="text-[10px] font-mono text-brand-gold tracking-[0.2em] block mb-1">
              01
            </span>
            <h2 className="text-xs font-semibold text-brand-text uppercase tracking-[0.16em]">
              À prova d&apos;água
            </h2>
            <p className="text-xs text-brand-textMuted mt-1 leading-relaxed">
              Use no mar, piscina e rotina intensa sem escurecer ou perder o polimento.
            </p>
          </div>

          <div className="sm:px-8 pt-5 sm:pt-0">
            <span className="text-[10px] font-mono text-brand-gold tracking-[0.2em] block mb-1">
              02
            </span>
            <h2 className="text-xs font-semibold text-brand-text uppercase tracking-[0.16em]">
              Hipoalergênico 316L &amp; Prata 925
            </h2>
            <p className="text-xs text-brand-textMuted mt-1 leading-relaxed">
              Ligas nobres livres de níquel reativo, seguras para uso contínuo na pele.
            </p>
          </div>

          <div className="sm:pl-8 pt-5 sm:pt-0">
            <span className="text-[10px] font-mono text-brand-gold tracking-[0.2em] block mb-1">
              03
            </span>
            <h2 className="text-xs font-semibold text-brand-text uppercase tracking-[0.16em]">
              Monte seu Kit até 10% OFF
            </h2>
            <p className="text-xs text-brand-textMuted mt-1 leading-relaxed">
              Combine correntes, pulseiras e anéis no mesmo banho com desconto automático.{' '}
              <Link href="/monte-seu-kit" className="text-brand-text underline underline-offset-4 hover:text-brand-gold">
                Criar kit
              </Link>
            </p>
          </div>
        </div>
      </section>

      {/* 4. Categorias */}
      <section className="py-14 sm:py-18 px-6 sm:px-10 lg:px-12 border-b border-brand-border bg-brand-background">
        <div className="max-w-[1380px] mx-auto">
          <div className="flex items-end justify-between mb-8">
            <div>
              <h2 className="font-serif text-2xl sm:text-3xl font-normal text-brand-text tracking-tight">
                Categorias
              </h2>
            </div>
            <Link
              href="/produtos"
              className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-text hover:text-brand-gold flex items-center gap-2 transition-colors"
            >
              <span>Ver todas</span>
              <ArrowRight className="w-3.5 h-3.5 stroke-[1.5]" />
            </Link>
          </div>

          <div className="grid grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.slug}
                href={`/produtos?category=${cat.slug}`}
                className="group flex flex-col items-center gap-4 py-7 sm:py-8 bg-white border border-brand-border hover:border-brand-text transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-text"
              >
                <span className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-full border border-brand-border flex items-center justify-center text-brand-gold transition-colors duration-300 group-hover:bg-[#0A0A0A] group-hover:border-[#0A0A0A]">
                  <CategoryIcon
                    name={cat.slug}
                    className="w-8 h-8 sm:w-9 sm:h-9 transition-transform duration-300 group-hover:scale-110"
                  />
                </span>
                <span className="text-[11px] uppercase tracking-[0.16em] font-medium text-brand-text group-hover:text-brand-gold transition-colors">
                  {cat.name}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Manifesto & Artesania EVORAH */}
      <AtelierManifesto blurDataURL={ATELIER_MANIFESTO_BLUR_DATA_URL} />

      {/* 6. Lançamentos */}
      <section className="offscreen-section py-14 sm:py-20 px-6 sm:px-10 lg:px-12 bg-white">
        <div className="max-w-[1380px] mx-auto">
          <div className="flex items-end justify-between mb-8">
            <div>
              <h2 className="font-serif text-2xl sm:text-3xl font-normal text-brand-text tracking-tight">
                Lançamentos Recentes
              </h2>
            </div>
            <Link
              href="/produtos?isNew=true"
              className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-text hover:text-brand-gold flex items-center gap-2 transition-colors"
            >
              <span>Ver lançamentos</span>
              <ArrowRight className="w-3.5 h-3.5 stroke-[1.5]" />
            </Link>
          </div>

          {newArrivals.length > 0 ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {newArrivals.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="py-12 border border-brand-border bg-brand-background/50 text-center">
              <p className="text-xs text-brand-textMuted">
                Em breve novos lançamentos cadastrados na vitrine.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* 7. FAQ Editorial para SEO & Motores Generativos (GEO) */}
      <FaqSection />
    </div>
  );
}
