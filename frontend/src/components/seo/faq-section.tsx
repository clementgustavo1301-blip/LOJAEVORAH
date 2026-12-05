import React from 'react';
import Link from 'next/link';
import { ArrowRight, Plus } from 'lucide-react';
import {
  buildFaqJsonLd,
  EVORAH_FAQ_ITEMS,
  FaqItem,
  serializeJsonLd,
} from '@/lib/site-seo';

interface FaqSectionProps {
  items?: FaqItem[];
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  compact?: boolean;
  includeJsonLd?: boolean;
}

export function FaqSection({
  items = EVORAH_FAQ_ITEMS,
  eyebrow = 'Especificações & Autenticidade',
  title = 'Perguntas Frequentes sobre Joias em Aço 316L e Prata 925',
  subtitle = 'Transparência técnica sobre resistência à água, composição hipoalergênica, envio segurado e garantia vitalícia EVORAH.',
  compact = false,
  includeJsonLd = true,
}: FaqSectionProps) {
  const faqJsonLd = includeJsonLd ? serializeJsonLd(buildFaqJsonLd(items)) : null;

  return (
    <section
      aria-labelledby="evorah-faq-heading"
      className={
        compact
          ? 'mt-12 sm:mt-16 pt-10 sm:pt-14 border-t border-brand-border'
          : 'offscreen-section py-16 sm:py-20 px-6 sm:px-10 lg:px-12 border-t border-brand-border bg-brand-background'
      }
    >
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: faqJsonLd }}
        />
      )}

      <div className={compact ? 'w-full' : 'max-w-[1380px] mx-auto'}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-start">
          <div className="lg:col-span-4">
            <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-brand-goldDark block mb-2">
              {eyebrow}
            </span>
            <h2
              id="evorah-faq-heading"
              className="font-serif text-2xl sm:text-3xl font-normal text-brand-text tracking-tight leading-[1.15]"
            >
              {title}
            </h2>
            <p className="text-xs sm:text-sm text-brand-textMuted mt-3 leading-relaxed">
              {subtitle}
            </p>

            <div className="mt-6 pt-5 border-t border-brand-border flex flex-wrap items-center gap-5">
              <Link
                href="/garantia"
                className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-text hover:text-brand-gold inline-flex items-center gap-1.5 transition-colors"
              >
                <span>Certificado Vitalício</span>
                <ArrowRight className="w-3.5 h-3.5 stroke-[1.6]" />
              </Link>
              <Link
                href="/monte-seu-kit"
                className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-textMuted hover:text-brand-text inline-flex items-center gap-1.5 transition-colors"
              >
                <span>Monte seu Kit (-10%)</span>
                <ArrowRight className="w-3.5 h-3.5 stroke-[1.6]" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-8 bg-white border border-brand-border divide-y divide-brand-border">
            {items.map((item, index) => (
              <details
                key={item.question}
                open={index === 0}
                className="group p-5 sm:p-6"
              >
                <summary className="list-none cursor-pointer flex items-start justify-between gap-4 select-none">
                  <div className="flex items-baseline gap-3.5">
                    <span className="text-[10px] font-mono tabular-nums text-brand-goldDark tracking-[0.18em] shrink-0">
                      0{index + 1}
                    </span>
                    <h3 className="text-xs sm:text-sm font-semibold text-brand-text leading-snug group-hover:text-brand-gold transition-colors">
                      {item.question}
                    </h3>
                  </div>
                  <span className="w-6 h-6 border border-brand-border flex items-center justify-center shrink-0 mt-0.5 text-brand-text transition-transform duration-200 group-open:rotate-45 group-open:border-brand-text">
                    <Plus className="w-3.5 h-3.5 stroke-[1.6]" />
                  </span>
                </summary>
                <p className="mt-3 pl-7 text-xs sm:text-[13px] text-brand-textMuted leading-relaxed">
                  {item.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
