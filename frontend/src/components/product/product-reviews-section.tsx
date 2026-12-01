'use client';

import React, { useMemo, useState } from 'react';
import { CheckCircle2, MessageSquarePlus, ShieldCheck, Star } from 'lucide-react';
import type { ProductReview } from '@/types';
import { useAuth } from '@/context/auth-context';
import {
  TurnstileWidget,
  isTurnstileClientEnabled,
} from '@/components/security/turnstile-widget';

interface ProductReviewsSectionProps {
  productSlug: string;
  productName: string;
  initialReviews: ProductReview[];
  initialAverage: number;
  initialCount: number;
}

const SOURCE_LABELS: Record<string, string> = {
  verified_order: 'Compra verificada',
  whatsapp: 'Feedback verificado • WhatsApp',
  instagram: 'Feedback verificado • Instagram',
  store: 'Cliente EVORAH',
};

export function ProductReviewsSection({
  productSlug,
  productName,
  initialReviews,
  initialAverage,
  initialCount,
}: ProductReviewsSectionProps) {
  const { profile } = useAuth();
  const [reviews, setReviews] = useState<ProductReview[]>(initialReviews);
  const [formOpen, setFormOpen] = useState(false);
  const [authorName, setAuthorName] = useState(profile?.fullName || '');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaReset, setCaptchaReset] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const stats = useMemo(() => {
    const count = Math.max(reviews.length, initialReviews.length === 0 ? initialCount : reviews.length);
    const average =
      reviews.length > 0
        ? reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length
        : initialAverage;

    const buckets = [5, 4, 3, 2, 1].map((star) => {
      const n = reviews.filter((r) => Math.round(r.rating) === star).length;
      const pct = reviews.length > 0 ? Math.round((n / reviews.length) * 100) : 0;
      return { star, count: n, pct };
    });

    return { count, average, buckets };
  }, [reviews, initialReviews.length, initialAverage, initialCount]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (isTurnstileClientEnabled && !captchaToken) {
      setFeedback({ type: 'err', text: 'Complete a verificação anti-robô antes de enviar.' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/products/${encodeURIComponent(productSlug)}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorName: authorName.trim(),
          rating,
          comment: comment.trim(),
          website: honeypot,
          captchaToken: captchaToken || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Não foi possível enviar sua avaliação.');
      }

      if (data.published && data.review) {
        setReviews((prev) => [data.review as ProductReview, ...prev]);
      }

      setFeedback({
        type: 'ok',
        text: data.message || 'Avaliação registrada com sucesso.',
      });
      setComment('');
      setRating(5);
      setFormOpen(false);
      setCaptchaReset((v) => v + 1);
    } catch (err) {
      setCaptchaReset((v) => v + 1);
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao enviar avaliação.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="avaliacoes"
      aria-labelledby="product-reviews-heading"
      className="pt-10 sm:pt-14 border-t border-brand-border scroll-mt-24"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Resumo & Distribuição */}
        <div className="lg:col-span-4 bg-white border border-brand-border p-5 sm:p-6 space-y-5">
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-brand-gold block mb-1">
              Opinião de Quem Usa
            </span>
            <h2
              id="product-reviews-heading"
              className="font-serif text-2xl sm:text-3xl font-normal text-brand-text tracking-tight"
            >
              Avaliações Reais
            </h2>
          </div>

          {stats.count > 0 ? (
            <div className="space-y-4">
              <div className="flex items-end gap-3 pb-4 border-b border-brand-border">
                <span className="font-serif text-4xl sm:text-5xl text-brand-text leading-none tabular-nums">
                  {stats.average.toFixed(1)}
                </span>
                <div className="pb-1">
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        strokeWidth={1.5}
                        className={`w-3.5 h-3.5 ${
                          s <= Math.round(stats.average)
                            ? 'fill-brand-gold text-brand-gold'
                            : 'fill-brand-border text-brand-border'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-xs text-brand-textMuted mt-1 block tabular-nums">
                    Baseado em {stats.count} {stats.count === 1 ? 'avaliação' : 'avaliações'}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                {stats.buckets.map((b) => (
                  <div key={b.star} className="flex items-center gap-2.5 text-xs tabular-nums">
                    <span className="w-8 text-brand-text font-medium">{b.star} ★</span>
                    <div className="flex-1 h-1.5 bg-brand-background border border-brand-border overflow-hidden">
                      <div
                        className="h-full bg-[#0A0A0A]"
                        style={{ width: `${b.pct}%` }}
                      />
                    </div>
                    <span className="w-7 text-right text-brand-textMuted">{b.count}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-xs text-brand-textMuted leading-relaxed">
              Esta peça ainda não recebeu avaliações. Se você já adquiriu{' '}
              <strong className="text-brand-text font-medium">{productName}</strong>, compartilhe sua experiência real com acabamento, brilho e durabilidade.
            </p>
          )}

          <button
            type="button"
            onClick={() => {
              if (!authorName && profile?.fullName) setAuthorName(profile.fullName);
              setFormOpen((v) => !v);
            }}
            className="w-full h-11 bg-[#0A0A0A] hover:bg-brand-gold hover:text-[#0A0A0A] text-white text-[11px] font-semibold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 transition-colors"
          >
            <MessageSquarePlus className="w-4 h-4 stroke-[1.6]" />
            <span>{formOpen ? 'Fechar formulário' : 'Escrever avaliação'}</span>
          </button>
        </div>

        {/* Formulário + Lista */}
        <div className="lg:col-span-8 space-y-5">
          {feedback && (
            <div
              className={`p-4 border text-xs flex items-start gap-2.5 ${
                feedback.type === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-900'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{feedback.text}</span>
            </div>
          )}

          {formOpen && (
            <form
              onSubmit={handleSubmit}
              className="bg-white border border-brand-border p-5 sm:p-6 space-y-4"
            >
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-text">
                  Sua avaliação sobre {productName}
                </h3>
                <p className="text-xs text-brand-textMuted mt-0.5">
                  Clientes logados com compra aprovada têm publicação imediata com selo de compra verificada.
                </p>
              </div>

              {/* Honeypot invisível */}
              <input
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
                className="hidden"
                aria-hidden="true"
              />

              <div>
                <span className="block text-xs font-medium text-brand-text mb-1.5">
                  Sua nota
                </span>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setRating(value)}
                      aria-label={`${value} ${value === 1 ? 'estrela' : 'estrelas'}`}
                      className={`w-10 h-10 border flex items-center justify-center transition-colors ${
                        value <= rating
                          ? 'border-brand-gold bg-brand-background'
                          : 'border-brand-border bg-white hover:border-brand-text'
                      }`}
                    >
                      <Star
                        strokeWidth={1.5}
                        className={`w-4 h-4 ${
                          value <= rating
                            ? 'fill-brand-gold text-brand-gold'
                            : 'text-brand-border'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-xs text-brand-textMuted ml-2 tabular-nums">
                    {rating}.0 / 5.0
                  </span>
                </div>
              </div>

              <div>
                <label
                  htmlFor="review-author-name"
                  className="block text-xs font-medium text-brand-text mb-1"
                >
                  Seu nome
                </label>
                <input
                  id="review-author-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={60}
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="Ex: Rafael M."
                  className="w-full h-11 sm:h-10 px-3 bg-brand-background border border-brand-border text-base sm:text-xs text-brand-text focus:border-brand-text focus:bg-white outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="review-comment"
                  className="block text-xs font-medium text-brand-text mb-1"
                >
                  Seu depoimento
                </label>
                <textarea
                  id="review-comment"
                  rows={3}
                  required
                  minLength={10}
                  maxLength={600}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Conte o que achou do peso, acabamento, brilho e entrega..."
                  className="w-full p-3 bg-brand-background border border-brand-border text-base sm:text-xs text-brand-text focus:border-brand-text focus:bg-white outline-none"
                />
              </div>

              <TurnstileWidget onToken={setCaptchaToken} resetSignal={captchaReset} />

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="h-10 px-4 bg-brand-background border border-brand-border text-xs font-medium text-brand-text"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-10 px-6 bg-[#0A0A0A] hover:bg-brand-gold hover:text-[#0A0A0A] text-white text-xs font-semibold uppercase tracking-[0.14em] transition-colors disabled:opacity-50"
                >
                  {submitting ? 'Enviando...' : 'Enviar avaliação'}
                </button>
              </div>
            </form>
          )}

          {reviews.length > 0 ? (
            <div className="bg-white border border-brand-border divide-y divide-brand-border">
              {reviews.map((rev) => (
                <article key={rev.id} className="p-5 sm:p-6 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-brand-text">
                        {rev.authorName}
                      </span>
                      {(rev.verified || rev.source === 'whatsapp' || rev.source === 'instagram') && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-brand-background border border-brand-border text-[10px] font-medium text-brand-text">
                          <ShieldCheck className="w-3 h-3 text-brand-gold" />
                          <span>{SOURCE_LABELS[rev.source] || 'Compra verificada'}</span>
                        </span>
                      )}
                    </div>
                    <time
                      dateTime={rev.createdAt}
                      className="text-[11px] text-brand-textMuted tabular-nums"
                    >
                      {new Date(rev.createdAt).toLocaleDateString('pt-BR')}
                    </time>
                  </div>

                  <div className="flex items-center gap-0.5" aria-label={`Nota ${rev.rating} de 5`}>
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        strokeWidth={1.5}
                        className={`w-3.5 h-3.5 ${
                          s <= rev.rating
                            ? 'fill-brand-gold text-brand-gold'
                            : 'fill-brand-border text-brand-border'
                        }`}
                      />
                    ))}
                  </div>

                  {rev.comment && (
                    <p className="text-xs sm:text-[13px] text-brand-textMuted leading-relaxed">
                      {rev.comment}
                    </p>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <div className="bg-white border border-brand-border p-8 text-center">
              <p className="text-xs text-brand-textMuted">
                Nenhuma avaliação publicada para esta peça ainda.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
