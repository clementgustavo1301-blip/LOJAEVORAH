'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { MotionConfig, motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';

interface AtelierManifestoProps {
  blurDataURL?: string;
}

const CRAFT_PILLARS = [
  {
    value: '316L & 925',
    label: 'Ligas nobres hipoalergênicas',
  },
  {
    value: '100%',
    label: 'À prova d’água, mar e suor',
  },
  {
    value: 'Vitalícia',
    label: 'Garantia contra oxidação',
  },
] as const;

export function AtelierManifesto({ blurDataURL }: AtelierManifestoProps) {
  return (
    <MotionConfig reducedMotion="user">
      <section
        aria-labelledby="atelier-manifesto-heading"
        className="offscreen-section relative w-full bg-[#0A0A0A] text-white border-y border-white/10 overflow-hidden"
      >
        {/* Rim-light dourado arquitetônico contido */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(48%_60%_at_24%_48%,rgba(201,164,82,0.09)_0%,transparent_72%)]"
        />

        <div className="relative max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Palco Fotográfico Editorial Assimétrico (7/12 no desktop) */}
          <motion.div
            initial={{ opacity: 0.92 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, amount: 0.08 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="group relative lg:col-span-7 min-h-[320px] sm:min-h-[420px] lg:min-h-[580px] bg-[#060606] overflow-hidden"
          >
            <Image
              src="/images/atelier-manifesto.jpg"
              alt="Close-up editorial de pulseiras em Aço Cirúrgico 316L e anel sinete em Prata 925 sobre pedra basáltica escura com gotas d'água sob iluminação de estúdio EVORAH"
              fill
              {...(blurDataURL ? { placeholder: 'blur' as const, blurDataURL } : {})}
              sizes="(max-width: 1024px) 100vw, 58vw"
              className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
            />

            {/* Fusão óptica contínua para a coluna editorial no desktop */}
            <div
              aria-hidden="true"
              className="hidden lg:block pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(10,10,10,0.12)_0%,rgba(10,10,10,0)_44%,rgba(10,10,10,0.68)_84%,#0A0A0A_100%)]"
            />

            {/* Fusão inferior suave no mobile */}
            <div
              aria-hidden="true"
              className="lg:hidden pointer-events-none absolute inset-0 bg-[linear-gradient(0deg,#0A0A0A_0%,rgba(10,10,10,0.35)_30%,transparent_65%)]"
            />

            {/* Assinatura sutil de estúdio ancorada na base */}
            <div className="absolute bottom-5 left-5 sm:bottom-7 sm:left-8 z-10 flex items-center gap-3">
              <span className="w-6 h-[1px] bg-brand-gold/80" aria-hidden="true" />
              <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/75">
                Aço 316L · Prata 925 · Banho PVD 18k
              </span>
            </div>
          </motion.div>

          {/* Manifesto Editorial (5/12 no desktop) */}
          <motion.div
            initial={{ opacity: 0.01, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.08 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="relative lg:col-span-5 flex flex-col justify-center px-6 py-12 sm:px-10 sm:py-16 lg:py-20 lg:pl-6 lg:pr-12 xl:pr-16"
          >
            <div className="flex items-center gap-3 mb-5">
              <span className="w-7 h-[1px] bg-brand-gold" aria-hidden="true" />
              <span className="text-[10px] font-semibold uppercase tracking-[0.24em] text-brand-gold">
                Atelier EVORAH
              </span>
            </div>

            <h2
              id="atelier-manifesto-heading"
              className="font-serif text-[34px] sm:text-[42px] lg:text-[46px] xl:text-[50px] font-normal tracking-[-0.02em] text-white leading-[1.1] pb-1 mb-5"
            >
              O brilho que resiste ao{' '}
              <span className="italic font-light text-brand-gold">tempo</span> e aos elementos.
            </h2>

            <p className="text-sm sm:text-[15px] text-white/75 font-light leading-[1.7] max-w-[44ch] mb-9">
              Do mar ao treino, cada elo e cada face em Aço Cirúrgico 316L e Prata 925 preservam o
              polimento original sem oxidar, escurecer ou irritar a pele.
            </p>

            {/* Régua Arquitetônica de Materiais & Garantia */}
            <div className="grid grid-cols-3 border-y border-white/15 divide-x divide-white/15 py-5 mb-9">
              {CRAFT_PILLARS.map((pillar, idx) => (
                <div
                  key={pillar.value}
                  className={idx === 0 ? 'pr-3 sm:pr-4' : idx === 1 ? 'px-3 sm:px-4' : 'pl-3 sm:pl-4'}
                >
                  <span className="block font-serif text-lg sm:text-[21px] font-medium text-white tracking-tight leading-none tabular-nums">
                    {pillar.value}
                  </span>
                  <span className="block text-[10.5px] sm:text-[11px] text-white/55 leading-snug mt-2">
                    {pillar.label}
                  </span>
                </div>
              ))}
            </div>

            {/* CTAs de Alto Contraste (Linha Única) */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <Link
                href="/produtos"
                className="group/cta h-12 px-7 bg-brand-gold text-[#0A0A0A] hover:bg-white inline-flex items-center justify-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] transition-all active:scale-[0.99] whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white"
              >
                <span>Conhecer a coleção</span>
                <ArrowRight className="w-3.5 h-3.5 stroke-[1.75] transition-transform duration-300 group-hover/cta:translate-x-0.5" />
              </Link>
              <Link
                href="/monte-seu-kit"
                className="h-12 px-6 border border-white/25 text-white hover:border-brand-gold hover:text-brand-gold inline-flex items-center justify-center text-[11px] font-semibold uppercase tracking-[0.18em] transition-all active:scale-[0.99] whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-gold"
              >
                <span>Monte seu Kit</span>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    </MotionConfig>
  );
}
