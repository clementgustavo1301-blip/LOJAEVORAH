'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { MotionConfig, motion } from 'motion/react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';

interface HeroBannerSlide {
  id: string;
  indexLabel: string;
  shortLabel: string;
  href: string;
  ctaLabel: string;
  image: string;
  blurDataURL: string;
  alt: string;
  imagePositionClass: string;
  eyebrow: string;
  titlePrefix: string;
  titleHighlight: string;
  subtitle: string;
}

const HERO_BANNERS: HeroBannerSlide[] = [
  {
    id: 'classicos-evorah',
    indexLabel: '01',
    shortLabel: 'Essenciais',
    href: '/produtos?bestSeller=true',
    ctaLabel: 'Ver mais vendidos',
    image: '/images/hero-campaign-1.jpg',
    blurDataURL:
      'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDABIMDhAOCxIQDxAUExIVGy0dGxkZGzcoKiEtQjpFREA6Pz5IUWhYSE1iTj4/WntcYmtvdHZ0RleAiX9xiGhydHD/2wBDARMUFBsYGzUdHTVwSz9LcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHD/wAARCAAOABgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDh6sJgLmoKtWz4WbH/ADyIP5igRLc3SzSw4BGI1Rs+o44/SiooBsR5yeQdijHqOtFHoD8z/9k=',
    alt: 'Retrato editorial de modelo masculino usando camisa preta de linho fechada, corrente com pingente de cruz em ouro 18k e pulseira em Aço 316L EVORAH sob iluminação chiaroscuro',
    imagePositionClass: 'object-[76%_18%] md:object-[88%_24%]',
    eyebrow: 'Mais Vendidos • Prata 925 & Aço 316L',
    titlePrefix: 'Joias feitas para usar todo dia,',
    titleHighlight: 'sem perder o brilho.',
    subtitle:
      'Correntes, anéis e pulseiras à prova d\'água, suor e maresia com polimento espelhado permanente.',
  },
  {
    id: 'monte-seu-kit',
    indexLabel: '02',
    shortLabel: 'Monte seu Kit',
    href: '/monte-seu-kit',
    ctaLabel: 'Montar meu kit',
    image: '/images/hero-campaign-2.jpg',
    blurDataURL:
      'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDABIMDhAOCxIQDxAUExIVGy0dGxkZGzcoKiEtQjpFREA6Pz5IUWhYSE1iTj4/WntcYmtvdHZ0RleAiX9xiGhydHD/2wBDARMUFBsYGzUdHTVwSz9LcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHD/wAARCAAOABgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDiiKt2UU9yyxWqEuoLlh/CB3qso3OF6Zq9pOoDT4Z5Y0JuGwqk9AKTCK11NM+Ip7WC1SBB5sOd5fkSD3H9aKwSS0rk9ScUUJJA5Nn/2Q==',
    alt: 'Composição editorial em camadas combinando corrente veneziana em Prata 925, corrente grumet em ouro 18k, anel sinete escovado e pulseira sob luz natural de estúdio',
    imagePositionClass: 'object-[70%_28%] md:object-[86%_30%]',
    eyebrow: 'Atelier EVORAH • Até 10% OFF',
    titlePrefix: 'Combine prata e ouro,',
    titleHighlight: 'monte seu kit.',
    subtitle:
      'Escolha livremente de 2 a 5 peças com banho e tamanho individuais e desbloqueie desconto progressivo.',
  },
  {
    id: 'correntes-pingentes',
    indexLabel: '03',
    shortLabel: 'Impermeáveis',
    href: '/produtos?category=correntes',
    ctaLabel: 'Explorar correntes',
    image: '/images/hero-campaign-3.jpg',
    blurDataURL:
      'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDABIMDhAOCxIQDxAUExIVGy0dGxkZGzcoKiEtQjpFREA6Pz5IUWhYSE1iTj4/WntcYmtvdHZ0RleAiX9xiGhydHD/2wBDARMUFBsYGzUdHTVwSz9LcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHD/wAARCAAOABgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDik61racpO4jouM4GT+VY6nmp0uBGcFN340AdRBcAMqqfk7453H/61Fc8dTctuC4P1oqHEtSP/2Q==',
    alt: 'Fotografia macro de corrente grumet dourada 18k e corrente em Prata 925 com pingente de cruz sobre pedra ardósia úmida com gotas d\'água',
    imagePositionClass: 'object-[74%_48%] md:object-right',
    eyebrow: 'Linha Impermeável • Correntes & Pingentes',
    titlePrefix: 'Presença marcante do',
    titleHighlight: 'banho 18k ao aço.',
    subtitle:
      'Elos diamantados e cruzes lapidadas resistentes ao mar, piscina e treino intenso sem oxidar.',
  },
  {
    id: 'aneis-pulseiras',
    indexLabel: '04',
    shortLabel: 'Anéis & Pulseiras',
    href: '/produtos?category=aneis',
    ctaLabel: 'Explorar anéis',
    image: '/images/hero-campaign-4.jpg',
    blurDataURL:
      'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDABIMDhAOCxIQDxAUExIVGy0dGxkZGzcoKiEtQjpFREA6Pz5IUWhYSE1iTj4/WntcYmtvdHZ0RleAiX9xiGhydHD/2wBDARMUFBsYGzUdHTVwSz9LcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHD/wAARCAAOABgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDjIYjK2NwX61MsB89ISR87AA9uahiOGBFTyKzMrq2CORntUlIdqOmS2Mg3MHjb7rr0+lFSXd9JNahJM5JycdKKFe2oStfQ/9k=',
    alt: 'Close-up editorial de mão masculina sobre bandeja de mármore Nero Marquina usando anel sinete em Prata 925 escovada, aliança polida e bracelete grumet em ouro 18k',
    imagePositionClass: 'object-[72%_46%] md:object-[86%_48%]',
    eyebrow: 'Anéis & Pulseiras • Frete Grátis',
    titlePrefix: 'Precisão arquitetônica em',
    titleHighlight: 'cada detalhe.',
    subtitle:
      'Sinetes escovados, anéis livres de níquel e braceletes maciços com fecho de alta segurança.',
  },
];

const ROTATION_INTERVAL_MS = 5600;

export function HeroRotatingBanner() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isInView, setIsInView] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);
  const touchStartXRef = useRef<number | null>(null);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncPreference = () => setReducedMotion(media.matches);
    syncPreference();
    media.addEventListener('change', syncPreference);
    return () => media.removeEventListener('change', syncPreference);
  }, []);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsInView(entry.isIntersecting),
      { threshold: 0.05 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const goToSlide = useCallback((index: number) => {
    const total = HERO_BANNERS.length;
    setActiveIndex(((index % total) + total) % total);
  }, []);

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % HERO_BANNERS.length);
  }, []);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + HERO_BANNERS.length) % HERO_BANNERS.length);
  }, []);

  const effectivelyPaused = isPaused || !isInView || reducedMotion;

  useEffect(() => {
    if (effectivelyPaused) return;
    const timer = window.setInterval(goNext, ROTATION_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [effectivelyPaused, activeIndex, goNext]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(delta) > 42) {
      if (delta < 0) goNext();
      else goPrev();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goNext();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goPrev();
    }
  };

  const currentBanner = HERO_BANNERS[activeIndex];

  return (
    <MotionConfig reducedMotion="user">
      <section
        ref={sectionRef}
        aria-roledescription="carousel"
        aria-label="Campanha Editorial EVORAH Experience"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onFocusCapture={() => setIsPaused(true)}
        onBlurCapture={() => setIsPaused(false)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onKeyDown={handleKeyDown}
        className="relative w-full bg-[#060606] border-b border-white/10 overflow-hidden select-none"
      >
        <div className="relative w-full h-[520px] sm:h-[560px] md:h-[560px] xl:h-[600px] bg-[#060606] text-white">
          {/* Camada Fotográfica Full-Bleed com Ken Burns Sutil e Iluminação Óptica */}
          <div className="absolute inset-0 bg-[#060606]" aria-hidden="true">
            {HERO_BANNERS.map((banner, index) => {
              const isActive = index === activeIndex;
              return (
                <div
                  key={banner.id}
                  className={`absolute inset-0 transition-opacity duration-1000 ease-out motion-reduce:transition-none ${
                    isActive ? 'opacity-100 z-[1]' : 'opacity-0 z-0 pointer-events-none'
                  }`}
                >
                  <Image
                    src={banner.image}
                    alt={banner.alt}
                    fill
                    priority={index === 0}
                    loading={index === 0 ? undefined : 'eager'}
                    fetchPriority={index === 0 ? 'high' : 'auto'}
                    placeholder="blur"
                    blurDataURL={banner.blurDataURL}
                    sizes="100vw"
                    className={`object-cover ${banner.imagePositionClass} transition-transform duration-[6000ms] ease-out motion-reduce:transition-none ${
                      isActive && isInView ? 'will-change-transform' : ''
                    } ${
                      isActive && !reducedMotion ? 'scale-100' : 'scale-[1.04]'
                    }`}
                  />
                </div>
              );
            })}

            {/* Iluminação direcional desktop: preserva 100% da nitidez e luz na direita enquanto cria sombra profunda à esquerda */}
            <div className="hidden md:block absolute inset-0 z-[2] bg-[linear-gradient(90deg,#060606_0%,rgba(6,6,6,0.88)_30%,rgba(6,6,6,0.30)_57%,rgba(6,6,6,0.04)_100%)] pointer-events-none" />

            {/* Vinheta inferior mobile + proteção sutil de topo */}
            <div className="md:hidden absolute inset-0 z-[2] bg-[linear-gradient(0deg,#060606_0%,rgba(6,6,6,0.88)_40%,rgba(6,6,6,0.22)_76%,rgba(6,6,6,0.32)_100%)] pointer-events-none" />

            {/* Rim light atmosférico quente sutil realçando os reflexos dourados da foto */}
            <div className="absolute inset-0 z-[2] bg-[radial-gradient(52%_58%_at_76%_38%,rgba(201,164,82,0.10)_0%,transparent_72%)] pointer-events-none" />

            {/* Base escura sutil para ancorar a régua de progresso */}
            <div className="absolute inset-x-0 bottom-0 h-24 z-[2] bg-gradient-to-t from-[#060606]/90 to-transparent pointer-events-none" />
          </div>

          {/* Link clicável de fundo para quem toca diretamente na fotografia */}
          <Link
            href={currentBanner.href}
            prefetch={true}
            tabIndex={-1}
            aria-hidden="true"
            className="absolute inset-0 z-[5]"
          />

          {/* Conteúdo Editorial + Controles */}
          <div className="relative z-10 w-full max-w-[1380px] h-full mx-auto px-5 sm:px-8 lg:px-12 flex flex-col justify-end pb-7 sm:pb-9 lg:pb-11 pointer-events-none">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-7">
              {/* Bloco Tipográfico Editorial (Máx. 4 elementos: Eyebrow, Headline, Subtext, 1 CTA) */}
              <motion.div
                key={currentBanner.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="w-full md:max-w-[540px] lg:max-w-[580px] flex flex-col items-start pointer-events-auto"
              >
                <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.24em] text-brand-gold mb-2.5">
                  {currentBanner.eyebrow}
                </span>

                <h1 className="font-serif text-[32px] sm:text-4xl lg:text-[48px] xl:text-[52px] font-normal tracking-tight text-white leading-[1.1] pb-1 mb-3">
                  {currentBanner.titlePrefix}{' '}
                  <span className="italic font-light text-brand-gold">
                    {currentBanner.titleHighlight}
                  </span>
                </h1>

                <p className="text-xs sm:text-sm text-white/80 font-light leading-relaxed max-w-[44ch] mb-6">
                  {currentBanner.subtitle}
                </p>

                <Link
                  href={currentBanner.href}
                  prefetch={true}
                  className="group/cta h-11 px-7 bg-brand-gold text-[#0A0A0A] hover:bg-white inline-flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] transition-all active:scale-[0.99] whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white"
                >
                  <span>{currentBanner.ctaLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5 stroke-[1.75] transition-transform duration-300 group-hover/cta:translate-x-0.5" />
                </Link>
              </motion.div>

              {/* Régua Arquitetônica de Slides + Setas Discretas */}
              <div className="flex items-center justify-between lg:justify-end gap-4 pt-2 lg:pt-0 pointer-events-auto">
                <div
                  role="tablist"
                  aria-label="Selecionar destaque da campanha"
                  className="grid grid-cols-4 gap-2 sm:gap-3 flex-1 lg:flex-initial lg:w-[340px]"
                >
                  {HERO_BANNERS.map((slide, idx) => {
                    const isCurrent = idx === activeIndex;
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        role="tab"
                        aria-selected={isCurrent}
                        aria-label={`Slide ${slide.indexLabel}: ${slide.shortLabel}`}
                        onClick={() => goToSlide(idx)}
                        className="group/tab text-left py-1.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-gold"
                      >
                        <div className="flex items-center justify-between gap-1 mb-1.5">
                          <span
                            className={`font-mono text-[10px] tabular-nums transition-colors ${
                              isCurrent
                                ? 'text-brand-gold font-semibold'
                                : 'text-white/45 group-hover/tab:text-white/80'
                            }`}
                          >
                            {slide.indexLabel}
                          </span>
                          <span
                            className={`hidden sm:inline text-[9.5px] uppercase tracking-[0.12em] truncate transition-colors ${
                              isCurrent
                                ? 'text-white/90 font-medium'
                                : 'text-white/40 group-hover/tab:text-white/70'
                            }`}
                          >
                            {slide.shortLabel}
                          </span>
                        </div>

                        <div className="w-full h-[2px] bg-white/20 overflow-hidden">
                          {isCurrent ? (
                            <motion.div
                              key={`${activeIndex}-${effectivelyPaused ? 'paused' : 'playing'}`}
                              initial={{ scaleX: effectivelyPaused ? 1 : 0 }}
                              animate={{ scaleX: 1 }}
                              transition={{
                                duration:
                                  effectivelyPaused ? 0.2 : ROTATION_INTERVAL_MS / 1000,
                                ease: 'linear',
                              }}
                              style={{ transformOrigin: 'left' }}
                              className="h-full w-full bg-brand-gold"
                            />
                          ) : (
                            <div className="h-full w-0 bg-white/50 group-hover/tab:w-full transition-all duration-300" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="hidden sm:flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Slide anterior"
                    className="w-9 h-9 border border-white/20 hover:border-brand-gold text-white/80 hover:text-brand-gold flex items-center justify-center transition-colors active:scale-[0.97] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-gold"
                  >
                    <ChevronLeft className="w-4 h-4 stroke-[1.5]" />
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Próximo slide"
                    className="w-9 h-9 border border-white/20 hover:border-brand-gold text-white/80 hover:text-brand-gold flex items-center justify-center transition-colors active:scale-[0.97] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-gold"
                  >
                    <ChevronRight className="w-4 h-4 stroke-[1.5]" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}
