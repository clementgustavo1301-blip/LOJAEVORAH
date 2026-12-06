'use client';

import React, { memo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Product } from '@/types';
import { useCart } from '@/context/cart-context';
import { Rating } from '@/components/ui/rating';
import { Check, Gift, Heart, ShoppingBag, Truck } from 'lucide-react';

interface ProductCardProps {
  product: Product;
  className?: string;
  priority?: boolean;
}

export const ProductCard = memo(function ProductCard({
  product,
  className = '',
  priority = false,
}: ProductCardProps) {
  const router = useRouter();
  const { addToCart, isWishlisted, toggleWishlist } = useCart();
  const [justAdded, setJustAdded] = useState(false);

  const isFavorite = isWishlisted(product.id);
  const currentPrice = product.promotionalPrice || product.price;
  const originalPrice =
    product.promotionalPrice && product.promotionalPrice < product.price
      ? product.price
      : null;

  const discountPercent = originalPrice
    ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
    : null;

  const ratingValue =
    Number.isFinite(product.rating) && product.rating > 0 ? product.rating : 0;
  const reviewsCount =
    typeof product.reviewsCount === 'number' && product.reviewsCount > 0
      ? product.reviewsCount
      : 0;

  const installments = 6;
  const installmentValue = (currentPrice / installments)
    .toFixed(2)
    .replace('.', ',');
  const pixPrice = (currentPrice * 0.95).toFixed(2).replace('.', ',');
  const isSilver925 = /prata/i.test(product.material || '');
  const sealLabel = isSilver925 ? 'Prata 925' : 'À prova d\u2019água';
  const sizesLabel =
    product.availableSizes && product.availableSizes.length > 0
      ? product.availableSizes.slice(0, 4).join(' • ') +
        (product.availableSizes.length > 4 ? ' • ...' : '')
      : null;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(
      product,
      product.availableFinishes[0] || 'silver',
      product.availableSizes[0] || undefined,
      1,
      true
    );
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1400);
  };

  const handleBuyNow = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(
      product,
      product.availableFinishes[0] || 'silver',
      product.availableSizes[0] || undefined,
      1,
      false
    );
    router.push('/checkout');
  };

  const handleWishlistClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product.id);
  };

  const primaryImage = product.images[0] || '/images/chain-grumet.webp';
  const secondaryImage = product.images[1];

  return (
    <article
      className={`group relative flex flex-col h-full bg-white border border-brand-border hover:border-brand-text/40 transition-colors duration-300 [contain:layout_style] ${className}`}
    >
      {/* Frame Editorial 4:5 */}
      <div className="relative w-full aspect-[4/5] bg-white border-b border-brand-border overflow-hidden flex items-center justify-center">
        {/* Badges arredondados (desconto/novo + Monte seu Kit) */}
        <div className="absolute top-3 left-3 z-10 flex flex-col items-start gap-1.5 pointer-events-none">
          {discountPercent !== null ? (
            <span className="inline-flex items-center rounded-full px-3 py-1.5 bg-brand-gold text-[#0A0A0A] text-[10px] font-bold uppercase tracking-[0.08em] tabular-nums shadow-sm">
              {discountPercent}% OFF
            </span>
          ) : product.isNew ? (
            <span className="inline-flex items-center rounded-full px-3 py-1.5 bg-white/95 text-brand-text border border-brand-border text-[10px] font-bold uppercase tracking-[0.08em] shadow-sm">
              Novo
            </span>
          ) : null}
          <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 bg-[#0A0A0A] text-white border border-brand-gold/70 text-[10px] font-bold uppercase tracking-[0.06em] shadow-sm">
            <Gift className="w-3.5 h-3.5 text-brand-gold shrink-0" strokeWidth={2} />
            Monte seu Kit até 10% OFF
          </span>
        </div>

        {/* Botão Favoritar Minimalista */}
        <button
          type="button"
          onClick={handleWishlistClick}
          aria-label={isFavorite ? 'Remover dos favoritos' : 'Salvar nos favoritos'}
          aria-pressed={isFavorite}
          className="absolute top-3 right-3 z-20 w-8 h-8 bg-white/95 border border-transparent hover:border-brand-border text-brand-textMuted hover:text-brand-text transition-colors flex items-center justify-center"
        >
          <Heart
            className={`w-3.5 h-3.5 stroke-[1.5] transition-transform active:scale-95 ${
              isFavorite ? 'fill-brand-text text-brand-text' : ''
            }`}
          />
        </button>

        {/* Link e Fotografia da Joia (troca de ângulo 100% em CSS GPU sem re-render React) */}
        <Link
          href={`/produto/${product.slug}`}
          prefetch={false}
          className="relative w-full h-full flex items-center justify-center p-3 sm:p-4"
        >
          <Image
            src={primaryImage}
            alt={product.name}
            fill
            priority={priority}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className={`object-contain object-center p-2 transition-all duration-500 ease-out group-hover:scale-[1.04] ${
              secondaryImage ? 'sm:group-hover:opacity-0' : ''
            }`}
          />
          {secondaryImage && (
            <Image
              src={secondaryImage}
              alt=""
              fill
              loading="lazy"
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              aria-hidden="true"
              className="hidden sm:block object-contain object-center p-2 opacity-0 group-hover:opacity-100 group-hover:scale-[1.04] transition-all duration-500 ease-out"
            />
          )}
        </Link>

        {/* Ações Rápidas (sempre visíveis no mobile; surgem suavemente no hover/foco no desktop) */}
        <div className="absolute inset-x-2 bottom-2 sm:inset-x-2.5 sm:bottom-2.5 z-20 flex items-center gap-1.5 opacity-100 translate-y-0 pointer-events-auto sm:opacity-0 sm:translate-y-2 sm:pointer-events-none sm:group-hover:opacity-100 sm:group-hover:translate-y-0 sm:group-hover:pointer-events-auto sm:group-focus-within:opacity-100 sm:group-focus-within:translate-y-0 sm:group-focus-within:pointer-events-auto transition-all duration-200 ease-out">
          <button
            type="button"
            onClick={handleQuickAdd}
            title="Adicionar ao carrinho"
            aria-label={`Adicionar ${product.name} ao carrinho`}
            className="h-9 w-9 sm:w-auto sm:flex-1 sm:px-2.5 shrink-0 bg-white/95 text-[#0A0A0A] border border-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-white active:scale-[0.98] flex items-center justify-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] whitespace-nowrap shadow-sm transition-colors"
          >
            {justAdded ? (
              <Check className="w-3.5 h-3.5 stroke-[2] shrink-0" />
            ) : (
              <ShoppingBag className="w-3.5 h-3.5 stroke-[1.75] shrink-0" />
            )}
            <span className="hidden sm:inline">{justAdded ? 'Na sacola' : 'Carrinho'}</span>
          </button>
          <button
            type="button"
            onClick={handleBuyNow}
            aria-label={`Comprar ${product.name} agora`}
            className="h-9 flex-1 px-2.5 bg-[#0A0A0A] text-white hover:bg-brand-gold hover:text-[#0A0A0A] active:bg-brand-gold active:text-[#0A0A0A] active:scale-[0.98] flex items-center justify-center text-[10px] font-semibold uppercase tracking-[0.14em] whitespace-nowrap shadow-sm transition-colors"
          >
            <span>Comprar</span>
          </button>
        </div>
      </div>

      {/* Grupos de Informação */}
      <div className="p-3.5 sm:p-5 flex flex-col flex-1 gap-5 text-left">
        {/* Grupo 1: Material, Título e Avaliação */}
        <div className="flex flex-col gap-2">
          <span className="text-[10px] uppercase tracking-[0.14em] sm:tracking-[0.16em] text-brand-textMuted line-clamp-1">
            {product.material || 'Aço 316L & Prata 925'}
          </span>

          <Link
            href={`/produto/${product.slug}`}
            className="group-hover:text-brand-gold transition-colors block max-w-full"
          >
            <h3 className="text-sm font-medium text-brand-text line-clamp-2 min-h-[2.45rem] leading-snug">
              {product.name}
            </h3>
          </Link>

          {reviewsCount > 0 && ratingValue > 0 ? (
            <Rating
              rating={ratingValue}
              reviewsCount={reviewsCount}
              size="sm"
            />
          ) : (
            <span className="text-[11px] text-brand-textMuted">
              {sealLabel} • Garantia vitalícia
            </span>
          )}
          {sizesLabel && (
            <span className="text-[11px] text-brand-textMuted tabular-nums">
              Tamanhos: {sizesLabel}
            </span>
          )}
        </div>

        {/* Grupo 2: Preço, Parcelamento e Frete */}
        <div className="mt-auto flex flex-col gap-2">
          <div className="flex flex-wrap items-baseline gap-2 tabular-nums">
            <span className="text-sm sm:text-base font-semibold text-brand-text">
              R$ {currentPrice.toFixed(2).replace('.', ',')}
            </span>
            {originalPrice && (
              <span className="text-xs text-brand-textMuted line-through">
                R$ {originalPrice.toFixed(2).replace('.', ',')}
              </span>
            )}
          </div>

          <p className="text-[11px] text-brand-textMuted tabular-nums leading-snug">
            {installments}x de R$ {installmentValue} sem juros
          </p>
          <p className="text-[11px] text-brand-text tabular-nums leading-snug">
            R$ {pixPrice} no PIX <span className="text-brand-textMuted font-normal">(5% OFF)</span>
          </p>

          <div className="flex items-start gap-1.5 text-[11px] font-medium text-brand-text leading-snug">
            <Truck className="w-3.5 h-3.5 text-brand-gold shrink-0 mt-0.5" strokeWidth={1.6} />
            <span>
              Frete grátis{' '}
              <span className="text-brand-textMuted font-normal tabular-nums">
                (R$ 0,00)
              </span>
            </span>
          </div>
        </div>
      </div>
    </article>
  );
});
