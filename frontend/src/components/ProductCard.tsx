import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { Product } from '../types';
import { formatBRL, formatInstallments, getDiscountPercent, toNumber } from '../utils/format';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { addItem } = useCart();

  const sortedImages = useMemo(() => {
    const imgs = [...(product.images || [])].sort((a, b) => {
      if (a.isMain !== b.isMain) return a.isMain ? -1 : 1;
      return a.sortOrder - b.sortOrder;
    });
    return imgs;
  }, [product.images]);

  const primaryImage =
    sortedImages[0]?.url ||
    '/imagens/Gemini_Generated_Image_997531ef09b97d98.jpeg';
  const secondaryImage = sortedImages[1]?.url || primaryImage;

  const variantsWithStock = useMemo(
    () => (product.variants || []).filter((v) => v.stockQuantity > 0),
    [product.variants]
  );
  const [selectedVariantIndex, setSelectedVariantIndex] = useState(0);
  const [justAdded, setJustAdded] = useState(false);

  const selectedVariant = variantsWithStock[selectedVariantIndex] || null;

  const hasPromo = Boolean(product.promoPrice && toNumber(product.promoPrice) < toNumber(product.basePrice));
  const displayPrice = selectedVariant?.priceOverride != null
    ? toNumber(selectedVariant.priceOverride)
    : hasPromo
      ? toNumber(product.promoPrice)
      : toNumber(product.basePrice);
  const baseForDiscount = hasPromo ? toNumber(product.promoPrice) || toNumber(product.basePrice) : toNumber(product.basePrice);
  const discount = getDiscountPercent(baseForDiscount, product.promoPrice);

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!selectedVariant) return;
    addItem(product, selectedVariant, 1, true);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1200);
  };

  return (
    <article className="group flex flex-col">
      {/* 3:4 Editorial Image Container */}
      <Link
        to={`/produto/${product.slug}`}
        className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-sand block shadow-soft"
      >
        <img
          src={primaryImage}
          alt={product.name}
          loading="lazy"
          className="absolute inset-0 w-full h-full object-cover object-center transition-all duration-700 ease-out group-hover:opacity-0 group-hover:scale-105"
        />
        <img
          src={secondaryImage}
          alt={`${product.name} — detalhe`}
          loading="lazy"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-0 scale-105 transition-all duration-700 ease-out group-hover:opacity-100 group-hover:scale-100"
        />

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10">
          {discount > 0 && (
            <span className="px-2.5 py-1 rounded-full bg-terracotta text-silk text-[10px] font-semibold uppercase tracking-[0.14em] shadow-sm">
              -{discount}%
            </span>
          )}
          {product.isFeatured && !discount && (
            <span className="px-2.5 py-1 rounded-full bg-silk/90 backdrop-blur-sm text-burgundy text-[10px] font-semibold uppercase tracking-[0.14em] border border-champagne/40">
              Destaque
            </span>
          )}
          <span className="px-2.5 py-1 rounded-full bg-burgundy text-champagne text-[10px] font-semibold uppercase tracking-[0.14em] shadow-sm">
            {product.brand?.name || 'Edclaudia Ribeiro'}
          </span>
        </div>

        {/* Quick Add Button */}
        <div className="absolute inset-x-3 bottom-3 z-10 translate-y-3 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <button
            type="button"
            disabled={!selectedVariant}
            onClick={handleQuickAdd}
            className="w-full py-2.5 px-4 rounded-full bg-silk/95 backdrop-blur-md text-burgundy hover:bg-burgundy hover:text-silk disabled:opacity-60 disabled:cursor-not-allowed text-[11px] font-semibold uppercase tracking-[0.16em] flex items-center justify-center gap-2 shadow-editorial transition-colors"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {!selectedVariant
              ? 'Esgotado'
              : justAdded
                ? 'Adicionado!'
                : `Adicionar · ${selectedVariant.label}`}
          </button>
        </div>
      </Link>

      {/* Info */}
      <div className="pt-3.5 flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] uppercase tracking-[0.18em] text-muted">
            {product.category?.name || 'Edclaudia Ribeiro'}
          </span>

          {/* Volume selector */}
          {variantsWithStock.length > 1 && (
            <div className="flex items-center gap-1">
              {variantsWithStock.map((v, idx) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSelectedVariantIndex(idx)}
                  className={`w-7 h-7 rounded-full text-[10px] font-medium transition-all border ${
                    selectedVariantIndex === idx
                      ? 'bg-burgundy text-silk border-burgundy scale-110'
                      : 'bg-white/70 text-charcoal border-sand-deep hover:scale-110'
                  }`}
                >
                  {v.label.replace('ml', 'ml')}
                </button>
              ))}
            </div>
          )}
        </div>

        <Link
          to={`/produto/${product.slug}`}
          className="font-serif text-lg leading-snug text-charcoal group-hover:text-terracotta transition-colors line-clamp-1"
        >
          {product.name}
        </Link>

        <div className="flex items-baseline gap-2">
          <span className="font-serif text-lg font-semibold text-burgundy">
            {formatBRL(displayPrice)}
          </span>
          {hasPromo && (
            <span className="text-xs text-muted line-through">
              {formatBRL(toNumber(product.basePrice))}
            </span>
          )}
        </div>
        <span className="text-[11px] text-muted">{formatInstallments(displayPrice, 6)}</span>

        {selectedVariant && (
          <span className="text-[11px] text-muted uppercase tracking-[0.12em]">
            Família: {product.olfactoryFamily?.toLowerCase()} · {selectedVariant.sku}
          </span>
        )}
      </div>
    </article>
  );
};
