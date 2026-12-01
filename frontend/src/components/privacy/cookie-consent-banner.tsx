'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Cookie, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import {
  getCookieConsent,
  saveCookieConsent,
  subscribeOpenCookiePreferences,
} from '@/lib/cookie-consent';

export function CookieConsentBanner() {
  const pathname = usePathname();
  const [bannerVisible, setBannerVisible] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(true);
  const [marketingEnabled, setMarketingEnabled] = useState(true);

  useEffect(() => {
    const current = getCookieConsent();
    setAnalyticsEnabled(current.analytics);
    setMarketingEnabled(current.marketing);

    let timer: ReturnType<typeof setTimeout> | null = null;
    if (!current.decided) {
      // Aguarda 700ms para não competir com LCP da dobra inicial
      timer = setTimeout(() => setBannerVisible(true), 700);
    }

    const unsubscribe = subscribeOpenCookiePreferences(() => {
      const fresh = getCookieConsent();
      setAnalyticsEnabled(fresh.analytics);
      setMarketingEnabled(fresh.marketing);
      setPrefsOpen(true);
    });

    return () => {
      if (timer) clearTimeout(timer);
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!prefsOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPrefsOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKey);
    };
  }, [prefsOpen]);

  if (pathname?.startsWith('/admin')) {
    return null;
  }

  const handleAcceptAll = () => {
    saveCookieConsent({ analytics: true, marketing: true });
    setAnalyticsEnabled(true);
    setMarketingEnabled(true);
    setBannerVisible(false);
    setPrefsOpen(false);
  };

  const handleRejectOptional = () => {
    saveCookieConsent({ analytics: false, marketing: false });
    setAnalyticsEnabled(false);
    setMarketingEnabled(false);
    setBannerVisible(false);
    setPrefsOpen(false);
  };

  const handleSaveCustom = () => {
    saveCookieConsent({
      analytics: analyticsEnabled,
      marketing: marketingEnabled,
    });
    setBannerVisible(false);
    setPrefsOpen(false);
  };

  // Na página de produto no mobile, sobe acima da barra fixa "Comprar" (h-[60px])
  const isProductPage = Boolean(pathname?.startsWith('/produto/'));

  return (
    <>
      {/* Banner discreto LGPD */}
      {bannerVisible && !prefsOpen && (
        <aside
          aria-label="Aviso de privacidade e cookies"
          className={`fixed z-40 left-3 right-3 sm:left-5 sm:right-auto sm:max-w-md bg-white border border-brand-text/20 shadow-[0_14px_38px_rgba(10,10,10,0.14)] p-4 sm:p-5 animate-fadeIn ${
            isProductPage ? 'bottom-[70px] sm:bottom-5' : 'bottom-3 sm:bottom-5'
          }`}
        >
          <div className="flex items-start gap-3">
            <span className="w-8 h-8 bg-brand-background border border-brand-border flex items-center justify-center shrink-0 mt-0.5">
              <Cookie className="w-4 h-4 text-brand-gold stroke-[1.6]" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-text">
                  Cookies &amp; Privacidade (LGPD)
                </h2>
                <button
                  type="button"
                  onClick={() => setBannerVisible(false)}
                  aria-label="Fechar aviso"
                  className="text-brand-textMuted hover:text-brand-text p-1 -mr-1 -mt-1"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-xs text-brand-textMuted leading-relaxed mt-1.5">
                Usamos cookies essenciais para sua sacola e segurança, além de cookies de medição e Meta Ads para personalizar ofertas. Consulte nossa{' '}
                <Link
                  href="/privacidade"
                  className="text-brand-text underline underline-offset-2 hover:text-brand-gold transition-colors"
                >
                  Política de Privacidade
                </Link>
                .
              </p>

              <div className="mt-3.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <button
                  type="button"
                  onClick={handleAcceptAll}
                  className="h-9 px-4 bg-[#0A0A0A] hover:bg-brand-gold hover:text-[#0A0A0A] text-white text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors"
                >
                  Aceitar todos
                </button>
                <div className="grid grid-cols-2 sm:flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRejectOptional}
                    className="h-9 px-3 bg-white border border-brand-border hover:border-brand-text text-brand-text text-[11px] font-medium transition-colors"
                  >
                    Apenas essenciais
                  </button>
                  <button
                    type="button"
                    onClick={() => setPrefsOpen(true)}
                    className="h-9 px-3 bg-brand-background border border-brand-border hover:border-brand-text text-brand-text text-[11px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <SlidersHorizontal className="w-3 h-3" />
                    <span>Personalizar</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </aside>
      )}

      {/* Modal de Preferências de Cookies */}
      {prefsOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Preferências de Cookies"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPrefsOpen(false);
          }}
        >
          <div className="bg-white w-full sm:max-w-lg max-h-[92dvh] flex flex-col border-t sm:border border-brand-border shadow-2xl overflow-hidden">
            <div className="shrink-0 flex items-start justify-between gap-3 px-5 py-4 border-b border-brand-border">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-gold block">
                  Conformidade LGPD • Lei nº 13.709/2018
                </span>
                <h3 className="font-serif text-xl font-medium text-brand-text mt-0.5">
                  Preferências de Cookies
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPrefsOpen(false)}
                aria-label="Fechar preferências"
                className="w-9 h-9 -mr-1.5 flex items-center justify-center text-brand-textMuted hover:text-brand-text"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain p-5 space-y-3.5">
              <p className="text-xs text-brand-textMuted leading-relaxed">
                Escolha quais categorias de cookies deseja autorizar na EVORAH EXPERIENCE. Você pode alterar ou revogar seu consentimento a qualquer momento pelo rodapé do site.
              </p>

              {/* Essenciais */}
              <div className="p-4 bg-brand-background border border-brand-border flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-brand-gold shrink-0" />
                    <span className="text-xs font-semibold text-brand-text">
                      Cookies Essenciais
                    </span>
                  </div>
                  <p className="text-[11px] text-brand-textMuted mt-1 leading-relaxed">
                    Necessários para manter sua sacola, autenticação segura, proteção anti-robô (Cloudflare Turnstile) e checkout via Mercado Pago.
                  </p>
                </div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-brand-textMuted bg-white border border-brand-border px-2 py-1 shrink-0">
                  Sempre ativo
                </span>
              </div>

              {/* Desempenho */}
              <label className="p-4 bg-white border border-brand-border flex items-start justify-between gap-4 cursor-pointer">
                <div>
                  <span className="text-xs font-semibold text-brand-text block">
                    Desempenho e Experiência
                  </span>
                  <p className="text-[11px] text-brand-textMuted mt-1 leading-relaxed">
                    Ajudam a entender quais coleções e filtros facilitam sua navegação para aprimorar a loja.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={analyticsEnabled}
                  onChange={(e) => setAnalyticsEnabled(e.target.checked)}
                  className="w-4 h-4 accent-[#0A0A0A] mt-0.5 shrink-0"
                />
              </label>

              {/* Marketing / Meta Ads */}
              <label className="p-4 bg-white border border-brand-border flex items-start justify-between gap-4 cursor-pointer">
                <div>
                  <span className="text-xs font-semibold text-brand-text block">
                    Marketing &amp; Mensuração (Meta Ads)
                  </span>
                  <p className="text-[11px] text-brand-textMuted mt-1 leading-relaxed">
                    Utilizados pelo Pixel da Meta (<code className="text-[10px]">_fbp</code>, <code className="text-[10px]">_fbc</code>) e API de Conversões para medir campanhas e exibir peças relevantes. Ao desativar, esses identificadores são apagados imediatamente.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={marketingEnabled}
                  onChange={(e) => setMarketingEnabled(e.target.checked)}
                  className="w-4 h-4 accent-[#0A0A0A] mt-0.5 shrink-0"
                />
              </label>
            </div>

            <div className="shrink-0 px-5 py-3.5 border-t border-brand-border bg-white pb-[max(0.875rem,env(safe-area-inset-bottom))] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleRejectOptional}
                className="h-10 px-3.5 bg-brand-background border border-brand-border hover:border-brand-text text-xs font-medium text-brand-text transition-colors"
              >
                Apenas essenciais
              </button>
              <div className="grid grid-cols-2 sm:flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveCustom}
                  className="h-10 px-4 bg-white border border-brand-text hover:bg-brand-background text-xs font-semibold text-brand-text transition-colors"
                >
                  Salvar escolhas
                </button>
                <button
                  type="button"
                  onClick={handleAcceptAll}
                  className="h-10 px-4 bg-[#0A0A0A] hover:bg-brand-gold hover:text-[#0A0A0A] text-white text-xs font-semibold uppercase tracking-wider transition-colors"
                >
                  Aceitar todos
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
