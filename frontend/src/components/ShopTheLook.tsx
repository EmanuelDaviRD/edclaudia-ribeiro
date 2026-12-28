import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Plus, ShoppingBag, Sparkles } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { Lookbook, Product } from '../types';
import { formatBRL, toNumber } from '../utils/format';

interface ShopTheLookProps {
  lookbook: Lookbook;
}

function getDefaultVariant(product: Product) {
  return (product.variants || []).find((v) => v.stockQuantity > 0) || product.variants?.[0] || null;
}

export const ShopTheLook: React.FC<ShopTheLookProps> = ({ lookbook }) => {
  const { addItem, openCart } = useCart();
  const [activeIndex, setActiveIndex] = useState(0);
  const [addedAll, setAddedAll] = useState(false);

  const items = lookbook.items || [];
  const activeItem = items[activeIndex] || items[0];

  const handleAddCompleteLook = () => {
    let addedCount = 0;
    for (const item of items) {
      const variant = (item.product.variants || []).find((v) => v.stockQuantity > 0);
      if (variant) {
        addItem(item.product, variant, 1, false);
        addedCount++;
      }
    }
    if (addedCount > 0) {
      setAddedAll(true);
      openCart();
      setTimeout(() => setAddedAll(false), 1800);
    }
  };

  const totalLookPrice = items.reduce((sum, item) => {
    const p = item.product;
    const price = p.promoPrice ? toNumber(p.promoPrice) : toNumber(p.basePrice);
    return sum + price;
  }, 0);

  if (!lookbook || items.length === 0) return null;

  return (
    <section id="monte-seu-ritual" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
        <div>
          <span className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-terracotta font-semibold mb-2">
            <Sparkles className="w-3.5 h-3.5" /> Ritual de Perfumaria
          </span>
          <h2 className="font-serif text-4xl sm:text-5xl text-burgundy leading-tight">
            Monte seu Ritual / Kit
          </h2>
          {lookbook.subtitle && (
            <p className="text-sm text-muted mt-2 max-w-xl">{lookbook.subtitle}</p>
          )}
        </div>
        <button
          type="button"
          onClick={handleAddCompleteLook}
          className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full bg-burgundy text-silk hover:bg-terracotta text-xs font-semibold uppercase tracking-[0.16em] transition-colors shadow-editorial self-start md:self-auto"
        >
          {addedAll ? <Check className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
          {addedAll ? 'Ritual adicionado!' : `Adicionar ritual completo · ${formatBRL(totalLookPrice)}`}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Interactive Photo with Hotspots */}
        <div className="lg:col-span-7 relative aspect-[4/5] sm:aspect-[5/4] lg:aspect-auto lg:min-h-[560px] rounded-3xl overflow-hidden bg-sand shadow-editorial">
          <img
            src={lookbook.imageUrl}
            alt={lookbook.title}
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-burgundy/40 via-transparent to-transparent pointer-events-none" />

          {/* Title overlay */}
          <div className="absolute bottom-6 left-6 right-6 flex items-end justify-between gap-4 text-silk pointer-events-none">
            <div>
              <p className="text-[10px] uppercase tracking-[0.24em] text-champagne-light">
                Ritual ER
              </p>
              <h3 className="font-serif text-2xl sm:text-3xl leading-tight">{lookbook.title}</h3>
            </div>
            <span className="hidden sm:inline-block px-3 py-1 rounded-full bg-silk/20 backdrop-blur-md text-[10px] uppercase tracking-[0.16em] border border-silk/30">
              Clique nos pontos
            </span>
          </div>

          {/* Clickable Hotspots */}
          {items.map((item, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                style={{ left: `${item.posX}%`, top: `${item.posY}%` }}
                aria-label={`Ver produto: ${item.product.name}`}
                className="absolute -translate-x-1/2 -translate-y-1/2 z-20 group"
              >
                <span
                  className={`absolute inset-0 rounded-full animate-pulse-ring ${
                    isActive ? 'bg-champagne' : 'bg-silk'
                  }`}
                />
                <span
                  className={`relative w-8 h-8 rounded-full flex items-center justify-center shadow-lg border-2 transition-all duration-300 ${
                    isActive
                      ? 'bg-terracotta text-silk border-champagne-light scale-110'
                      : 'bg-silk/95 text-burgundy border-silk hover:scale-110'
                  }`}
                >
                  <Plus
                    className={`w-4 h-4 transition-transform duration-300 ${
                      isActive ? 'rotate-45' : ''
                    }`}
                  />
                </span>
              </button>
            );
          })}
        </div>

        {/* Side List of Ritual Pieces */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {items.map((item, idx) => {
            const p = item.product;
            const isActive = idx === activeIndex;
            const img =
              p.images.find((i) => i.isMain)?.url ||
              p.images[0]?.url ||
              '/imagens/Gemini_Generated_Image_997531ef09b97d98 (3).jpeg';
            const price = p.promoPrice ? toNumber(p.promoPrice) : toNumber(p.basePrice);
            const variant = getDefaultVariant(p);

            return (
              <div
                key={item.id}
                onClick={() => setActiveIndex(idx)}
                className={`cursor-pointer p-4 rounded-2xl border transition-all duration-300 flex gap-4 items-center ${
                  isActive
                    ? 'bg-white border-champagne shadow-soft ring-1 ring-champagne/40'
                    : 'bg-sand/55 border-sand-deep/60 hover:bg-sand/90'
                }`}
              >
                <Link
                  to={`/produto/${p.slug}`}
                  className="w-20 h-24 rounded-xl overflow-hidden bg-sand shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <img src={img} alt={p.name} className="w-full h-full object-cover" />
                </Link>

                <div className="flex-1 min-w-0">
                  <span className="text-[10px] uppercase tracking-[0.18em] text-terracotta font-semibold">
                    Item 0{idx + 1} · {p.category?.name || 'Ritual'}
                  </span>
                  <Link
                    to={`/produto/${p.slug}`}
                    onClick={(e) => e.stopPropagation()}
                    className="block font-serif text-xl text-burgundy leading-snug hover:text-terracotta transition-colors truncate"
                  >
                    {p.name}
                  </Link>
                  <div className="flex items-center justify-between gap-2 mt-2">
                    <span className="font-serif text-lg font-semibold text-charcoal">
                      {formatBRL(price)}
                    </span>
                    <button
                      type="button"
                      disabled={!variant || variant.stockQuantity <= 0}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (variant && variant.stockQuantity > 0) {
                          addItem(p, variant, 1, true);
                        }
                      }}
                      className="px-3.5 py-1.5 rounded-full bg-burgundy text-silk hover:bg-terracotta disabled:opacity-50 text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors"
                    >
                      {variant && variant.stockQuantity > 0
                        ? `Adicionar (${variant.label})`
                        : 'Esgotado'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          {activeItem && (
            <div className="mt-auto p-5 rounded-2xl bg-burgundy text-silk flex items-center justify-between gap-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-champagne">
                  {items.length} itens selecionados
                </p>
                <p className="font-serif text-2xl text-silk mt-0.5">
                  {formatBRL(totalLookPrice)}
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddCompleteLook}
                className="px-5 py-3 rounded-full bg-champagne text-burgundy hover:bg-champagne-light text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors shrink-0"
              >
                Levar tudo
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
