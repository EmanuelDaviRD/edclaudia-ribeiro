import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ChevronRight,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
} from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { OlfactoryPyramidModal } from '../components/OlfactoryPyramidModal';
import { useCart } from '../contexts/CartContext';
import { api } from '../services/api';
import { Product } from '../types';
import { formatBRL, formatInstallments, getDiscountPercent, toNumber } from '../utils/format';

export const ProductDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { addItem } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pyramidOpen, setPyramidOpen] = useState(false);

  const [activeImage, setActiveImage] = useState(0);
  const [selectedVariantIndex, setSelectedVariantIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setError('');
    setActiveImage(0);
    setSelectedVariantIndex(0);
    setQuantity(1);

    api
      .getProductBySlug(slug)
      .then((prod) => {
        if (!active) return;
        setProduct(prod);
        const firstInStock = prod.variants.find((v) => v.stockQuantity > 0) || prod.variants[0];
        setSelectedVariantIndex(
          prod.variants.findIndex((v) => v.id === firstInStock?.id) || 0
        );
        api
          .getProducts({ category: prod.category?.slug, limit: 5 })
          .then((res) => {
            if (active) setRelated(res.items.filter((p) => p.id !== prod.id).slice(0, 4));
          })
          .catch(() => {});
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Produto não encontrado.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  const images = useMemo(() => {
    return [...(product?.images || [])].sort((a, b) => {
      if (a.isMain !== b.isMain) return a.isMain ? -1 : 1;
      return a.sortOrder - b.sortOrder;
    });
  }, [product]);

  const variantsWithStock = useMemo(
    () => (product?.variants || []).filter((v) => v.stockQuantity > 0),
    [product?.variants]
  );
  const allVariants = product?.variants || [];

  const selectedVariant = useMemo(() => {
    return allVariants[selectedVariantIndex] || null;
  }, [allVariants, selectedVariantIndex]);

  const handleSelectVariant = (index: number) => {
    setSelectedVariantIndex(index);
    setQuantity(1);
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10 animate-pulse">
        <div className="lg:col-span-7 aspect-[3/4] bg-sand rounded-3xl" />
        <div className="lg:col-span-5 space-y-4">
          <div className="h-4 w-1/3 bg-sand rounded" />
          <div className="h-12 w-3/4 bg-sand rounded" />
          <div className="h-8 w-1/2 bg-sand rounded" />
          <div className="h-24 w-full bg-sand rounded" />
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center">
        <h1 className="font-serif text-4xl text-burgundy mb-3">Produto não encontrado</h1>
        <p className="text-sm text-muted mb-8">{error || 'Talvez tenha saído de catálogo.'}</p>
        <Link
          to="/produtos"
          className="px-7 py-3 rounded-full bg-burgundy text-silk text-xs font-semibold uppercase tracking-[0.16em]"
        >
          Voltar ao catálogo
        </Link>
      </div>
    );
  }

  const hasPromo = Boolean(
    product.promoPrice && toNumber(product.promoPrice) < toNumber(product.basePrice)
  );
  const selectedVariantForPrice = selectedVariant || variantsWithStock[0] || null;
  const price = selectedVariantForPrice?.priceOverride != null
    ? toNumber(selectedVariantForPrice.priceOverride)
    : hasPromo
      ? toNumber(product.promoPrice)
      : toNumber(product.basePrice);
  const discount = getDiscountPercent(product.basePrice, product.promoPrice);
  const outOfStock = !selectedVariant || selectedVariant.stockQuantity <= 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-muted mb-8 flex-wrap">
        <Link to="/" className="hover:text-burgundy">Início</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link to="/produtos" className="hover:text-burgundy">Catálogo</Link>
        {product.category && (
          <>
            <ChevronRight className="w-3.5 h-3.5" />
            <Link to={`/produtos?category=${product.category.slug}`} className="hover:text-burgundy">
              {product.category.name}
            </Link>
          </>
        )}
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-burgundy font-medium truncate">{product.name}</span>
      </nav>

      {/* Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Editorial Gallery */}
        <div className="lg:col-span-7 flex flex-col-reverse sm:flex-row gap-4">
          {images.length > 1 && (
            <div className="flex sm:flex-col gap-3 overflow-x-auto no-scrollbar sm:w-24 shrink-0">
              {images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImage(idx)}
                  className={`w-20 h-24 sm:w-24 sm:h-32 rounded-xl overflow-hidden shrink-0 border-2 transition-all ${
                    idx === activeImage
                      ? 'border-burgundy shadow-sm'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={img.url} alt={img.altText || product.name} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          <div className="relative flex-1 aspect-[3/4] rounded-3xl overflow-hidden bg-sand shadow-editorial">
            <img
              src={
                images[activeImage]?.url ||
                '/imagens/Gemini_Generated_Image_997531ef09b97d98.jpeg'
              }
              alt={product.name}
              className="w-full h-full object-cover object-center"
            />
            {discount > 0 && (
              <span className="absolute top-4 left-4 px-3 py-1.5 rounded-full bg-terracotta text-silk text-[11px] font-semibold uppercase tracking-[0.14em]">
                -{discount}% OFF
              </span>
            )}
          </div>
        </div>

        {/* Details Column */}
        <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-28">
          <div>
            <span className="text-[11px] uppercase tracking-[0.22em] text-terracotta font-semibold">
              {product.brand?.name || 'Edclaudia Ribeiro'}
            </span>
            <h1 className="font-serif text-4xl sm:text-5xl text-burgundy leading-[1.06] mt-1">
              {product.name}
            </h1>

            <div className="mt-4 flex items-baseline gap-3">
              <span className="font-serif text-3xl sm:text-4xl font-semibold text-burgundy">
                {formatBRL(price)}
              </span>
              {hasPromo && (
                <span className="text-base text-muted line-through">
                  {formatBRL(product.basePrice)}
                </span>
              )}
            </div>
            <p className="text-xs text-muted mt-1">{formatInstallments(price, 6)}</p>

            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-burgundy text-champagne text-[10px] font-semibold uppercase tracking-[0.14em] mt-2 inline-block">
              {product.olfactoryFamily}
            </span>
          </div>

          <p className="text-sm text-charcoal/85 leading-relaxed">{product.description}</p>

          {/* Variant / Volume Selector */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs uppercase tracking-[0.16em] text-burgundy font-semibold">
                Volume
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {allVariants.map((v, idx) => {
                const disabled = v.stockQuantity <= 0;
                const active = selectedVariantIndex === idx;
                const priceOverride = v.priceOverride != null ? ` (+${formatBRL(toNumber(v.priceOverride))})` : '';
                return (
                  <button
                    key={v.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => handleSelectVariant(idx)}
                    className={`min-w-[60px] h-11 px-4 rounded-full text-xs font-semibold border transition-all ${
                      disabled
                        ? 'border-sand-deep bg-sand/60 text-muted/60 cursor-not-allowed line-through'
                        : active
                          ? 'bg-burgundy text-silk border-burgundy shadow-sm'
                          : 'bg-white border-sand-deep text-charcoal hover:border-terracotta'
                    }`}
                  >
                    {v.label}{priceOverride}
                  </button>
                );
              })}
            </div>

            {selectedVariant && selectedVariant.stockQuantity > 0 && selectedVariant.stockQuantity <= 3 && (
              <p className="text-xs text-terracotta font-medium mt-2">
                Restam apenas {selectedVariant.stockQuantity} unidade(s) neste volume!
              </p>
            )}
          </div>

          {/* Quantity + Add to Cart */}
          <div className="flex items-center gap-3 pt-2">
            <div className="inline-flex items-center border border-sand-deep rounded-full bg-white h-12 px-1">
              <button
                type="button"
                disabled={quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-9 h-9 flex items-center justify-center text-charcoal hover:text-terracotta disabled:opacity-40"
                aria-label="Diminuir"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-8 text-center text-sm font-medium">{quantity}</span>
              {quantity >= (selectedVariant?.stockQuantity || 1) && selectedVariant?.stockQuantity > 0 && (
                <p className="text-[10px] text-terracotta font-medium">Estoque máximo atingido</p>
              )}
              <button
                type="button"
                disabled={outOfStock || quantity >= (selectedVariant?.stockQuantity || 1)}
                onClick={() =>
                  setQuantity((q) => Math.min(selectedVariant?.stockQuantity || 1, q + 1))
                }
                className="w-9 h-9 flex items-center justify-center text-charcoal hover:text-terracotta disabled:opacity-40"
                aria-label="Aumentar"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              disabled={outOfStock}
              onClick={() => {
                if (selectedVariant && !outOfStock) {
                  addItem(product, selectedVariant, quantity, true);
                }
              }}
              className="flex-1 h-12 rounded-full bg-burgundy text-silk hover:bg-terracotta disabled:bg-muted/40 disabled:cursor-not-allowed text-xs font-semibold uppercase tracking-[0.18em] flex items-center justify-center gap-2.5 shadow-editorial transition-colors"
            >
              <ShoppingBag className="w-4 h-4" />
              {outOfStock ? 'Volume Esgotado' : 'Adicionar à Sacola'}
            </button>
          </div>

          {/* Olfactory Pyramid */}
          <button
            type="button"
            onClick={() => setPyramidOpen(true)}
            className="inline-flex items-center gap-2 w-full py-2.5 rounded-full border border-sand-deep bg-white text-xs font-semibold text-burgundy hover:bg-sand/50 transition-colors"
          >
            <span className="text-xl">🌸</span>
            Ver Pirâmide Olfativa
          </button>

          {/* Fabric & Care Details */}
          {product.details && (
            <div className="p-5 rounded-2xl bg-sand/60 border border-sand-deep space-y-1.5">
              <h3 className="text-[11px] uppercase tracking-[0.18em] text-burgundy font-semibold flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-champagne" />
                Detalhes do Produto
              </h3>
              <p className="text-xs text-muted leading-relaxed">{product.details}</p>
            </div>
          )}

          {/* Guarantees */}
          <div className="grid grid-cols-2 gap-3 pt-1 text-xs text-muted">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-terracotta shrink-0" />
              <span>Frete grátis acima de R$ 299</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-terracotta shrink-0" />
              <span>Troca fácil em até 30 dias</span>
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-24 pt-14 border-t border-sand-deep">
          <h2 className="font-serif text-3xl sm:text-4xl text-burgundy mb-8">
            Você também pode amar
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-7">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      <OlfactoryPyramidModal
        open={pyramidOpen}
        onClose={() => setPyramidOpen(false)}
        product={{
          topNotes: product.topNotes,
          heartNotes: product.heartNotes,
          baseNotes: product.baseNotes,
          intensity: product.intensity,
          olfactoryFamily: product.olfactoryFamily,
        }}
      />
    </div>
  );
};
