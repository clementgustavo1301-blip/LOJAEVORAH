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
  title: {
    absolute: 'EVORAH EXPERIENCE | Joias Aço Cirúrgico 316L & Prata 925',
  },
  description:
    'Correntes, pulseiras, anéis e pingentes em Aço 316L e Prata 925 à prova d\'água. Não escurecem no mar ou suor. Frete grátis e Garantia Vitalícia.',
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

      {/* Monte seu Kit — faixa promocional arredondada */}
      <section className="bg-white px-4 sm:px-10 lg:px-12 pt-6 sm:pt-8">
        <div className="max-w-[1380px] mx-auto rounded-[28px] bg-[#0A0A0A] text-white text-center px-6 py-8 sm:py-10 shadow-sm">
          <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.28em] text-brand-gold block mb-2">
            Natal EVORAH
          </span>
          <h2 className="text-3xl sm:text-5xl font-extrabold uppercase tracking-tight leading-none">
            Monte seu Kit <span className="text-brand-gold">até 10% OFF</span>
          </h2>
          <p className="text-sm sm:text-base text-white/80 mt-3">
            Escolha de 2 a 5 peças: 2 peças 5% OFF • 3 peças 8% OFF • 4+ peças 10% OFF
          </p>
          <Link
            href="/monte-seu-kit"
            className="mt-6 inline-flex h-11 items-center justify-center rounded-full bg-brand-gold px-7 text-[11px] font-bold uppercase tracking-[0.16em] text-[#0A0A0A] transition-colors hover:bg-white"
          >
            Criar meu kit
          </Link>
        </div>
      </section>

      {/* 2. Mais Vendidos */}
      <section className="py-12 sm:py-16 px-6 sm:px-10 lg:px-12 border-b border-brand-border bg-white">
        <div className="max-w-[1380px] mx-auto">
          <div className="flex items-end justify-between mb-8">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-brand-goldDark block mb-1">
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
              {bestSellers.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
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
                <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-brand-goldDark block mb-1">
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
              {goldCollection.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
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
            <span className="text-[10px] font-mono text-brand-goldDark tracking-[0.2em] block mb-1">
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
            <span className="text-[10px] font-mono text-brand-goldDark tracking-[0.2em] block mb-1">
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
            <span className="text-[10px] font-mono text-brand-goldDark tracking-[0.2em] block mb-1">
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

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.slug}
                href={`/produtos?category=${cat.slug}`}
                className="group relative flex flex-col items-center gap-4 py-7 sm:py-9 px-3 bg-white border border-brand-border hover:border-[#0A0A0A] hover:-translate-y-0.5 hover:shadow-[0_14px_30px_rgba(10,10,10,0.06)] transition-all duration-300 ease-out active:scale-[0.99] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-text"
              >
                {/* Filete dourado superior que se revela no hover */}
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-[2px] bg-brand-gold scale-x-0 group-hover:scale-x-100 group-focus-visible:scale-x-100 origin-center transition-transform duration-500 ease-out"
                />

                {/* Medalhão duplo arquitetônico */}
                <span className="relative w-[76px] h-[76px] sm:w-[88px] sm:h-[88px] rounded-full bg-brand-background/70 border border-brand-border flex items-center justify-center text-brand-gold transition-all duration-300 ease-out group-hover:bg-[#0A0A0A] group-hover:border-[#0A0A0A] group-hover:shadow-[0_10px_24px_rgba(10,10,10,0.18)] group-focus-visible:bg-[#0A0A0A] group-focus-visible:border-[#0A0A0A]">
                  <span
                    aria-hidden="true"
                    className="absolute inset-1.5 rounded-full border border-brand-gold/25 transition-all duration-500 group-hover:scale-105 group-hover:border-brand-gold/55"
                  />
                  <CategoryIcon
                    name={cat.slug}
                    className="relative z-10 w-11 h-11 sm:w-12 sm:h-12 transition-transform duration-300 ease-out group-hover:scale-[1.06]"
                  />
                </span>

                <div className="flex flex-col items-center gap-1.5">
                  <span className="text-[11px] uppercase tracking-[0.18em] font-semibold text-brand-text group-hover:text-brand-gold transition-colors duration-300">
                    {cat.name}
                  </span>
                  <span
                    aria-hidden="true"
                    className="w-5 h-[1px] bg-brand-border group-hover:w-8 group-hover:bg-brand-gold transition-all duration-300"
                  />
                </div>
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
