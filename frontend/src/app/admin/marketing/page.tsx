'use client';

import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Globe,
  Megaphone,
  Rss,
  Send,
  ShieldCheck,
} from 'lucide-react';

interface MarketingAdminState {
  pixelEnabled: boolean;
  metaPixelId: string;
  metaDomainVerification: string;
  googleSiteVerification: string;
  hasCapiAccessToken: boolean;
  maskedCapiAccessToken: string | null;
  metaTestEventCode: string;
  siteUrl: string;
  feedUrl: string;
  sitemapUrl: string;
  robotsUrl: string;
  envConfigured?: {
    pixelId: boolean;
    capiToken: boolean;
  };
}

const META_UTM_TEMPLATE =
  'utm_source=meta&utm_medium=paid_social&utm_campaign={{campaign.name}}&utm_content={{ad.name}}&utm_term={{adset.name}}';

export default function AdminMarketingPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingCapi, setTestingCapi] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const [pixelEnabled, setPixelEnabled] = useState(true);
  const [metaPixelId, setMetaPixelId] = useState('');
  const [capiTokenInput, setCapiTokenInput] = useState('');
  const [hasCapiToken, setHasCapiToken] = useState(false);
  const [maskedCapiToken, setMaskedCapiToken] = useState<string | null>(null);
  const [metaTestEventCode, setMetaTestEventCode] = useState('');
  const [metaDomainVerification, setMetaDomainVerification] = useState('');
  const [googleSiteVerification, setGoogleSiteVerification] = useState('');
  const [urls, setUrls] = useState({
    siteUrl: '',
    feedUrl: '',
    sitemapUrl: '',
    robotsUrl: '',
  });

  useEffect(() => {
    fetch('/api/admin/marketing', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: MarketingAdminState | null) => {
        if (!data) return;
        setPixelEnabled(data.pixelEnabled);
        setMetaPixelId(data.metaPixelId || '');
        setHasCapiToken(Boolean(data.hasCapiAccessToken));
        setMaskedCapiToken(data.maskedCapiAccessToken || null);
        setMetaTestEventCode(data.metaTestEventCode || '');
        setMetaDomainVerification(data.metaDomainVerification || '');
        setGoogleSiteVerification(data.googleSiteVerification || '');
        setUrls({
          siteUrl: data.siteUrl,
          feedUrl: data.feedUrl,
          sitemapUrl: data.sitemapUrl,
          robotsUrl: data.robotsUrl,
        });
      })
      .finally(() => setLoading(false));
  }, []);

  const copyText = (key: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2200);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/marketing', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pixelEnabled,
          metaPixelId,
          metaCapiAccessToken: capiTokenInput.trim() || undefined,
          metaTestEventCode,
          metaDomainVerification,
          googleSiteVerification,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao salvar configurações.');
      }
      setHasCapiToken(Boolean(data.hasCapiAccessToken));
      setMaskedCapiToken(data.maskedCapiAccessToken || null);
      setCapiTokenInput('');
      setFeedback({
        type: 'ok',
        text: 'Configurações de Meta Ads e SEO salvas com sucesso no Supabase.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Falha ao salvar configurações.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleClearCapiToken = async () => {
    if (!confirm('Remover o token da API de Conversões salvo no banco?')) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/marketing', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pixelEnabled,
          metaPixelId,
          clearCapiToken: true,
          metaTestEventCode,
          metaDomainVerification,
          googleSiteVerification,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao remover token.');
      setHasCapiToken(Boolean(data.hasCapiAccessToken));
      setMaskedCapiToken(data.maskedCapiAccessToken || null);
      setFeedback({ type: 'ok', text: 'Token CAPI removido.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao remover token.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleTestCapi = async () => {
    setTestingCapi(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/marketing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ testEventCode: metaTestEventCode }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Falha no disparo de teste.');
      }
      setFeedback({
        type: 'ok',
        text: `Evento de teste enviado e recebido pela Meta Graph API (${data.eventsReceived} evento). Confira na aba "Testar Eventos" do Gerenciador de Eventos!`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao testar CAPI.',
      });
    } finally {
      setTestingCapi(false);
    }
  };

  return (
    <div className="w-full bg-brand-background py-5 sm:py-8 px-4 sm:px-6 lg:px-8 text-brand-text">
      <div className="max-w-5xl mx-auto space-y-5 sm:space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3.5 sm:gap-4 pb-4 sm:pb-5 border-b border-brand-border">
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-brand-gold block mb-1">
              Aquisição &amp; Indexação
            </span>
            <h1 className="font-serif text-2xl sm:text-3xl font-medium text-brand-text tracking-tight">
              Tráfego Pago (Meta Ads) &amp; SEO
            </h1>
            <p className="text-xs text-brand-textMuted mt-1">
              Pixel + API de Conversões (CAPI com deduplicação no PIX/Cartão), Feed XML de Catálogo Dinâmico e Google Search Console.
            </p>
          </div>
          <a
            href={urls.feedUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto h-10 sm:h-9 px-4 bg-[#0A0A0A] text-white hover:bg-brand-gold hover:text-[#0A0A0A] text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors shrink-0"
          >
            <Rss className="w-3.5 h-3.5" />
            <span>Abrir Feed XML</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        {feedback && (
          <div
            className={`p-3.5 sm:p-4 border text-xs font-medium flex items-center justify-between gap-3 ${
              feedback.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-red-50 border-red-200 text-red-900'
            }`}
          >
            <span>{feedback.text}</span>
          </div>
        )}

        {loading ? (
          <div className="bg-white border border-brand-border p-10 text-center text-xs text-brand-textMuted">
            Carregando configurações de tráfego e SEO...
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
            {/* Formulário Principal */}
            <form
              onSubmit={handleSave}
              className="lg:col-span-7 bg-white border border-brand-border p-4 sm:p-6 space-y-5 sm:space-y-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-brand-border">
                <div className="flex items-center gap-2.5">
                  <Megaphone className="w-4 h-4 text-brand-gold shrink-0" />
                  <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-text">
                    Meta Pixel + API de Conversões (CAPI)
                  </h2>
                </div>
                <label className="inline-flex items-center gap-2 text-xs cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={pixelEnabled}
                    onChange={(e) => setPixelEnabled(e.target.checked)}
                    className="accent-[#0A0A0A] w-4 h-4"
                  />
                  <span className="font-medium">Rastreamento Ativo</span>
                </label>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-xs font-medium text-brand-text block mb-1">
                    ID do Pixel da Meta (Dataset ID)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={metaPixelId}
                    onChange={(e) => setMetaPixelId(e.target.value.replace(/\D/g, ''))}
                    placeholder="Ex: 123456789012345"
                    className="w-full h-11 sm:h-10 px-3 bg-brand-background border border-brand-border text-base sm:text-xs font-mono text-brand-text focus:border-brand-text outline-none"
                  />
                  <p className="text-[11px] text-brand-textMuted mt-1">
                    Gerenciador de Eventos da Meta → Fontes de Dados → Configurações → Identificação do conjunto de dados.
                  </p>
                </div>

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1">
                    <label className="text-xs font-medium text-brand-text">
                      Token de Acesso da API de Conversões (CAPI)
                    </label>
                    {hasCapiToken && (
                      <span className="text-[11px] text-emerald-700 font-medium inline-flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                        Salvo ({maskedCapiToken})
                      </span>
                    )}
                  </div>
                  <input
                    type="password"
                    value={capiTokenInput}
                    onChange={(e) => setCapiTokenInput(e.target.value)}
                    placeholder={
                      hasCapiToken
                        ? 'Deixe em branco para manter ou cole novo EAA...'
                        : 'Cole aqui o token EAA... gerado na Meta'
                    }
                    className="w-full h-11 sm:h-10 px-3 bg-brand-background border border-brand-border text-base sm:text-xs font-mono text-brand-text focus:border-brand-text outline-none"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 mt-1">
                    <p className="text-[11px] text-brand-textMuted">
                      Armazenado isolado no servidor. Envia Purchase inclusive quando o PIX é pago depois via Webhook.
                    </p>
                    {hasCapiToken && (
                      <button
                        type="button"
                        onClick={() => void handleClearCapiToken()}
                        className="text-[11px] text-red-700 hover:underline shrink-0"
                      >
                        Limpar token
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium text-brand-text block mb-1">
                    Código de Evento de Teste (Opcional)
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={metaTestEventCode}
                      onChange={(e) => setMetaTestEventCode(e.target.value.toUpperCase())}
                      placeholder="Ex: TEST48291 (vazio em produção)"
                      className="flex-1 min-w-0 h-11 sm:h-10 px-3 bg-brand-background border border-brand-border text-base sm:text-xs font-mono text-brand-text focus:border-brand-text outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => void handleTestCapi()}
                      disabled={testingCapi}
                      className="h-11 sm:h-10 px-4 bg-white border border-brand-text hover:bg-brand-background text-xs font-semibold text-brand-text inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{testingCapi ? 'Enviando...' : 'Testar CAPI'}</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="pt-5 border-t border-brand-border space-y-4">
                <div className="flex items-center gap-2.5">
                  <Globe className="w-4 h-4 text-brand-gold shrink-0" />
                  <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-text">
                    Verificação de Domínio (Meta &amp; Google)
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-medium text-brand-text block mb-1">
                      Meta Domain Verification
                    </label>
                    <input
                      type="text"
                      value={metaDomainVerification}
                      onChange={(e) => setMetaDomainVerification(e.target.value)}
                      placeholder="Código content do Facebook"
                      className="w-full h-11 sm:h-10 px-3 bg-brand-background border border-brand-border text-base sm:text-xs font-mono text-brand-text focus:border-brand-text outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-brand-text block mb-1">
                      Google Site Verification
                    </label>
                    <input
                      type="text"
                      value={googleSiteVerification}
                      onChange={(e) => setGoogleSiteVerification(e.target.value)}
                      placeholder="Código content do Search Console"
                      className="w-full h-11 sm:h-10 px-3 bg-brand-background border border-brand-border text-base sm:text-xs font-mono text-brand-text focus:border-brand-text outline-none"
                    />
                  </div>
                </div>
                <p className="text-[11px] text-brand-textMuted">
                  Você pode colar o código de verificação ou a tag &lt;meta&gt; completa — o sistema extrai o valor de <code>content</code> automaticamente.
                </p>
              </div>

              <div className="pt-4 border-t border-brand-border flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full sm:w-auto h-11 px-7 bg-[#0A0A0A] text-white hover:bg-brand-gold hover:text-[#0A0A0A] text-xs font-semibold uppercase tracking-[0.16em] transition-colors disabled:opacity-50"
                >
                  {saving ? 'Salvando...' : 'Salvar Configurações'}
                </button>
              </div>
            </form>

            {/* Painel Lateral: URLs de Catálogo, Sitemap e Template UTM */}
            <div className="lg:col-span-5 space-y-5">
              <div className="bg-white border border-brand-border p-4 sm:p-6 space-y-4">
                <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-text">
                  URLs Oficiais para Meta &amp; Google
                </h2>
                <p className="text-xs text-brand-textMuted leading-relaxed break-all">
                  Domínio ativo:{' '}
                  <strong className="text-brand-text font-mono">{urls.siteUrl}</strong>
                </p>

                {[
                  {
                    key: 'feed',
                    label: 'Feed XML de Catálogo (Meta Advantage+ & Google Shopping)',
                    value: urls.feedUrl,
                  },
                  {
                    key: 'sitemap',
                    label: 'Sitemap XML (Google Search Console)',
                    value: urls.sitemapUrl,
                  },
                  {
                    key: 'robots',
                    label: 'Robots.txt (Rastreamento Googlebot)',
                    value: urls.robotsUrl,
                  },
                ].map((item) => (
                  <div key={item.key} className="space-y-1.5">
                    <span className="text-[11px] font-medium text-brand-text block">
                      {item.label}
                    </span>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        readOnly
                        value={item.value}
                        className="flex-1 min-w-0 h-10 sm:h-9 px-2.5 bg-brand-background border border-brand-border text-xs sm:text-[11px] font-mono text-brand-text outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => copyText(item.key, item.value)}
                        className="h-10 sm:h-9 px-3 bg-white border border-brand-border hover:border-brand-text text-xs font-medium inline-flex items-center gap-1 transition-colors shrink-0"
                      >
                        {copiedKey === item.key ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Copiado</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copiar</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-white border border-brand-border p-4 sm:p-6 space-y-3">
                <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-text">
                  Parâmetros de URL para Anúncios na Meta
                </h2>
                <p className="text-xs text-brand-textMuted leading-relaxed">
                  Cole este modelo no campo{' '}
                  <strong className="text-brand-text">Parâmetros de URL</strong> dos seus anúncios. Cada venda mostrará a campanha e o criativo exato na aba Pedidos:
                </p>
                <div className="p-3 bg-brand-background border border-brand-border font-mono text-[11px] text-brand-text break-all">
                  {META_UTM_TEMPLATE}
                </div>
                <button
                  type="button"
                  onClick={() => copyText('utm', META_UTM_TEMPLATE)}
                  className="w-full h-11 sm:h-9 bg-[#0A0A0A] text-white hover:bg-brand-gold hover:text-[#0A0A0A] text-[11px] font-semibold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  {copiedKey === 'utm' ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Modelo UTM Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copiar Parâmetros UTM da Meta</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
