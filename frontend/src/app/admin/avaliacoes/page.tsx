'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { ProductReview, ReviewSource, ReviewStatus } from '@/types';
import { AdminModal } from '@/components/admin/admin-modal';

interface ProductSummary {
  id: string;
  name: string;
  slug: string;
  rating: number;
  reviewsCount: number;
}

const SOURCE_LABELS: Record<string, string> = {
  verified_order: 'Compra verificada',
  whatsapp: 'WhatsApp',
  instagram: 'Instagram',
  store: 'Site',
};

export default function AdminAvaliacoesPage() {
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [products, setProducts] = useState<ProductSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'ALL' | ReviewStatus>('ALL');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Modal registrar avaliação real
  const [modalOpen, setModalOpen] = useState(false);
  const [formProductId, setFormProductId] = useState('');
  const [formAuthorName, setFormAuthorName] = useState('');
  const [formRating, setFormRating] = useState(5);
  const [formSource, setFormSource] = useState<ReviewSource>('whatsapp');
  const [formComment, setFormComment] = useState('');
  const [formVerified, setFormVerified] = useState(true);
  const [saving, setSaving] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const loadData = async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      const res = await fetch('/api/admin/reviews', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data?.reviews)) setReviews(data.reviews);
      if (Array.isArray(data?.products)) {
        setProducts(data.products);
        if (!formProductId && data.products[0]?.id) {
          setFormProductId(data.products[0].id);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUpdateStatus = async (review: ProductReview, nextStatus: ReviewStatus) => {
    setBusyId(review.id);
    try {
      const res = await fetch('/api/admin/reviews', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: review.id, status: nextStatus }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Falha ao atualizar avaliação.');
      }
      setReviews((prev) =>
        prev.map((r) => (r.id === review.id ? { ...r, status: nextStatus } : r))
      );
      showToast(
        nextStatus === 'approved'
          ? 'Avaliação aprovada e nota do produto recalculada.'
          : 'Avaliação rejeitada e removida da vitrine.'
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao atualizar status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (review: ProductReview) => {
    if (!confirm(`Excluir a avaliação de "${review.authorName}"?`)) return;
    setBusyId(review.id);
    try {
      const res = await fetch('/api/admin/reviews', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: review.id }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Falha ao excluir avaliação.');
      }
      setReviews((prev) => prev.filter((r) => r.id !== review.id));
      showToast('Avaliação excluída e média recalculada.');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao excluir.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formProductId || !formAuthorName.trim() || !formComment.trim()) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: formProductId,
          authorName: formAuthorName.trim(),
          rating: formRating,
          source: formSource,
          comment: formComment.trim(),
          verified: formVerified,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao registrar avaliação.');
      }
      if (data.review) {
        setReviews((prev) => [data.review as ProductReview, ...prev]);
      }
      setFormAuthorName('');
      setFormRating(5);
      setFormComment('');
      setModalOpen(false);
      showToast('Avaliação real publicada e nota do produto atualizada.');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao salvar.');
    } finally {
      setSaving(false);
    }
  };

  const totalCount = reviews.length;
  const pendingCount = reviews.filter((r) => r.status === 'pending').length;
  const approvedCount = reviews.filter((r) => r.status === 'approved').length;

  const filtered = reviews.filter((r) => {
    if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        r.authorName.toLowerCase().includes(q) ||
        (r.productName || '').toLowerCase().includes(q) ||
        r.comment.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="w-full bg-brand-background py-5 sm:py-8 px-4 sm:px-6 lg:px-8 text-brand-text">
      <div className="max-w-6xl mx-auto space-y-5 sm:space-y-6">
        {/* Cabeçalho */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-4 pb-4 sm:pb-5 border-b border-brand-border">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-medium text-brand-text tracking-tight">
              Avaliações Reais
            </h1>
            <p className="text-xs text-brand-textMuted mt-1">
              Modere avaliações enviadas no site ou registre feedbacks reais recebidos no WhatsApp/Instagram. As notas de cada produto são recalculadas automaticamente.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => void loadData(true)}
              className="h-10 sm:h-9 px-3 rounded-sm border border-brand-border bg-white hover:bg-brand-elevated text-xs font-semibold text-brand-text flex items-center justify-center gap-1.5 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5 shrink-0" />
              <span>Atualizar</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (!formProductId && products[0]?.id) setFormProductId(products[0].id);
                setModalOpen(true);
              }}
              className="h-10 sm:h-9 px-4 rounded-sm bg-[#0A0A0A] text-white hover:bg-brand-gold hover:text-[#0A0A0A] text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Nova avaliação</span>
            </button>
          </div>
        </div>

        {/* Métricas */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
          <div className="bg-white rounded border border-brand-border p-3 sm:p-4">
            <span className="text-[11px] sm:text-xs text-brand-textMuted block truncate">Total</span>
            <span className="text-xl sm:text-2xl font-semibold text-brand-text font-mono mt-0.5 sm:mt-1 block tabular-nums">
              {totalCount}
            </span>
          </div>
          <div className="bg-white rounded border border-brand-border p-3 sm:p-4">
            <span className="text-[11px] sm:text-xs text-brand-textMuted block truncate">Pendentes</span>
            <span className="text-xl sm:text-2xl font-semibold text-amber-700 font-mono mt-0.5 sm:mt-1 block tabular-nums">
              {pendingCount}
            </span>
          </div>
          <div className="bg-white rounded border border-brand-border p-3 sm:p-4">
            <span className="text-[11px] sm:text-xs text-brand-textMuted block truncate">Publicadas</span>
            <span className="text-xl sm:text-2xl font-semibold text-emerald-700 font-mono mt-0.5 sm:mt-1 block tabular-nums">
              {approvedCount}
            </span>
          </div>
        </div>

        {/* Filtros e Busca */}
        <div className="bg-white rounded border border-brand-border p-3.5 sm:p-4 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-3">
          <div className="flex overflow-x-auto no-scrollbar sm:flex-wrap items-center gap-1.5 -mx-0.5 px-0.5">
            {[
              { label: `Todas (${totalCount})`, value: 'ALL' as const },
              { label: `Pendentes (${pendingCount})`, value: 'pending' as const },
              { label: `Publicadas (${approvedCount})`, value: 'approved' as const },
              { label: 'Rejeitadas', value: 'rejected' as const },
            ].map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={`shrink-0 whitespace-nowrap h-9 sm:h-8 px-3 rounded-sm text-xs transition-colors ${
                  statusFilter === tab.value
                    ? 'bg-brand-text text-white font-medium'
                    : 'bg-brand-background text-brand-text hover:bg-brand-elevated'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar cliente, produto ou texto..."
              className="w-full h-10 sm:h-9 pl-8 pr-3 bg-brand-background border border-brand-border rounded-sm text-base sm:text-xs text-brand-text placeholder:text-brand-textMuted focus:border-brand-text outline-none"
            />
            <Search className="w-3.5 h-3.5 text-brand-textMuted absolute left-2.5 top-1/2 -translate-y-1/2" />
          </div>
        </div>

        {/* Lista de Avaliações */}
        <div className="bg-white rounded border border-brand-border overflow-hidden">
          {loading ? (
            <div className="p-10 text-center text-xs text-brand-textMuted">
              Carregando avaliações...
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <Star className="w-7 h-7 text-brand-gold mx-auto stroke-[1.4]" />
              <p className="text-sm font-medium text-brand-text">
                Nenhuma avaliação encontrada
              </p>
              <p className="text-xs text-brand-textMuted max-w-sm mx-auto">
                Quando clientes avaliarem peças no site ou você cadastrar feedbacks reais de WhatsApp/Instagram, eles aparecerão aqui e atualizarão a nota da peça.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-brand-border">
              {filtered.map((rev) => (
                <div
                  key={rev.id}
                  className="p-4 sm:p-5 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 hover:bg-brand-background/40 transition-colors"
                >
                  <div className="flex-1 min-w-0 w-full space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-brand-text">
                        {rev.authorName}
                      </span>

                      <span className="inline-flex items-center gap-0.5">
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
                      </span>

                      {rev.status === 'approved' ? (
                        <span className="px-2 py-0.5 rounded-sm bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-medium inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          Publicada
                        </span>
                      ) : rev.status === 'rejected' ? (
                        <span className="px-2 py-0.5 rounded-sm bg-red-50 text-red-800 border border-red-200 text-[11px] font-medium inline-flex items-center gap-1">
                          <XCircle className="w-3 h-3" />
                          Rejeitada
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-sm bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-medium inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          Pendente
                        </span>
                      )}

                      <span className="px-2 py-0.5 rounded-sm bg-brand-background border border-brand-border text-[11px] text-brand-textMuted inline-flex items-center gap-1">
                        {rev.verified && <ShieldCheck className="w-3 h-3 text-brand-gold" />}
                        {SOURCE_LABELS[rev.source] || 'Site'}
                      </span>

                      <span className="text-[11px] text-brand-textMuted">
                        • {new Date(rev.createdAt).toLocaleDateString('pt-BR')}
                      </span>
                    </div>

                    <div className="text-xs text-brand-textMuted">
                      Produto:{' '}
                      {rev.productSlug ? (
                        <Link
                          href={`/produto/${rev.productSlug}`}
                          target="_blank"
                          className="text-brand-text font-medium hover:underline inline-flex items-center gap-1"
                        >
                          <span>{rev.productName}</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      ) : (
                        <span className="text-brand-text font-medium">{rev.productName}</span>
                      )}
                    </div>

                    <p className="text-xs text-brand-text leading-relaxed bg-brand-background/70 border border-brand-border p-3">
                      &ldquo;{rev.comment}&rdquo;
                    </p>
                  </div>

                  <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full lg:w-auto shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-brand-border">
                    {rev.status !== 'approved' && (
                      <button
                        type="button"
                        disabled={busyId === rev.id}
                        onClick={() => void handleUpdateStatus(rev, 'approved')}
                        className="h-10 sm:h-8 px-3 rounded-sm bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Aprovar</span>
                      </button>
                    )}

                    {rev.status !== 'rejected' && (
                      <button
                        type="button"
                        disabled={busyId === rev.id}
                        onClick={() => void handleUpdateStatus(rev, 'rejected')}
                        className="h-10 sm:h-8 px-3 rounded-sm bg-white border border-brand-border hover:border-brand-text text-xs font-medium text-brand-text flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5 text-brand-textMuted" />
                        <span>Ocultar</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={busyId === rev.id}
                      onClick={() => void handleDelete(rev)}
                      aria-label="Excluir avaliação"
                      className="h-10 sm:h-8 px-3 sm:px-2.5 rounded-sm bg-white border border-red-200 hover:border-red-500 hover:bg-red-50 text-red-600 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span className="sm:hidden">Excluir</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modal: Registrar Avaliação Real */}
      <AdminModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Registrar Avaliação Real"
        subtitle="Cadastre feedbacks autênticos recebidos de clientes via WhatsApp, Instagram ou pós-venda."
        maxWidthClass="sm:max-w-lg"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="flex-1 sm:flex-none h-11 sm:h-10 px-4 rounded-sm bg-brand-background hover:bg-brand-elevated text-xs font-medium text-brand-text transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="admin-create-review-form"
              disabled={saving}
              className="flex-1 sm:flex-none h-11 sm:h-10 px-5 rounded-sm bg-[#0A0A0A] text-white hover:bg-brand-gold hover:text-[#0A0A0A] text-xs font-semibold uppercase tracking-wider transition-colors disabled:opacity-50"
            >
              {saving ? 'Salvando...' : 'Publicar avaliação'}
            </button>
          </div>
        }
      >
        <form id="admin-create-review-form" onSubmit={handleCreateReview} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-brand-text mb-1">
              Produto avaliado
            </label>
            <select
              required
              value={formProductId}
              onChange={(e) => setFormProductId(e.target.value)}
              className="w-full h-11 sm:h-10 px-3 bg-white border border-brand-border rounded-sm text-base sm:text-xs text-brand-text focus:border-brand-text outline-none"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.reviewsCount} aval.)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-brand-text mb-1">
                Nome do cliente
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={60}
                value={formAuthorName}
                onChange={(e) => setFormAuthorName(e.target.value)}
                placeholder="Ex: Lucas S."
                className="w-full h-11 sm:h-10 px-3 bg-white border border-brand-border rounded-sm text-base sm:text-xs text-brand-text focus:border-brand-text outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-brand-text mb-1">
                Canal de origem
              </label>
              <select
                value={formSource}
                onChange={(e) => setFormSource(e.target.value as ReviewSource)}
                className="w-full h-11 sm:h-10 px-3 bg-white border border-brand-border rounded-sm text-base sm:text-xs text-brand-text focus:border-brand-text outline-none"
              >
                <option value="whatsapp">WhatsApp</option>
                <option value="instagram">Instagram</option>
                <option value="verified_order">Compra verificada</option>
                <option value="store">Site</option>
              </select>
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-brand-text mb-1.5">
              Nota dada pelo cliente
            </span>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setFormRating(value)}
                  aria-label={`${value} estrelas`}
                  className={`w-10 h-10 border flex items-center justify-center transition-colors ${
                    value <= formRating
                      ? 'border-brand-gold bg-brand-background'
                      : 'border-brand-border bg-white'
                  }`}
                >
                  <Star
                    strokeWidth={1.5}
                    className={`w-4 h-4 ${
                      value <= formRating
                        ? 'fill-brand-gold text-brand-gold'
                        : 'text-brand-border'
                    }`}
                  />
                </button>
              ))}
              <span className="text-xs text-brand-textMuted ml-2 tabular-nums">
                {formRating}.0 / 5.0
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-brand-text mb-1">
              Comentário real do cliente
            </label>
            <textarea
              rows={3}
              required
              minLength={5}
              maxLength={600}
              value={formComment}
              onChange={(e) => setFormComment(e.target.value)}
              placeholder="Cole ou transcreva o depoimento real enviado pelo cliente..."
              className="w-full p-3 bg-white border border-brand-border rounded-sm text-base sm:text-xs text-brand-text focus:border-brand-text outline-none"
            />
          </div>

          <label className="flex items-center gap-2.5 text-xs text-brand-text cursor-pointer select-none">
            <input
              type="checkbox"
              checked={formVerified}
              onChange={(e) => setFormVerified(e.target.checked)}
              className="w-4 h-4 accent-[#0A0A0A]"
            />
            <span>Marcar como cliente verificado</span>
          </label>
        </form>
      </AdminModal>

      {toast && (
        <div className="fixed bottom-20 md:bottom-6 inset-x-4 sm:inset-x-auto sm:right-6 sm:max-w-sm z-50 bg-[#0A0A0A] text-white px-4 py-3 rounded-sm shadow-lg flex items-center gap-2 text-xs font-medium border border-white/10">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
