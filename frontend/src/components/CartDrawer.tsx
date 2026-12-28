import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Tag, Trash2, Truck, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { FREE_SHIPPING_THRESHOLD, formatBRL } from '../utils/format';

export const CartDrawer: React.FC = () => {
  const {
    items,
    isOpen,
    coupon,
    totalItems,
    subtotal,
    discountAmount,
    subtotalAfterDiscount,
    closeCart,
    updateQuantity,
    removeItem,
    applyCoupon,
    removeCoupon,
  } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);

  if (!isOpen) return null;

  const missingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotalAfterDiscount);
  const freeShippingProgress = Math.min(100, (subtotalAfterDiscount / FREE_SHIPPING_THRESHOLD) * 100);
  const hasFreeShipping = subtotalAfterDiscount >= FREE_SHIPPING_THRESHOLD;

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setCouponError('');
    setCouponLoading(true);
    try {
      await applyCoupon(couponInput);
      setCouponInput('');
    } catch (err) {
      setCouponError(err instanceof Error ? err.message : 'Cupom inválido.');
    } finally {
      setCouponLoading(false);
    }
  };

  const handleGoCheckout = () => {
    closeCart();
    if (isAuthenticated) {
      navigate('/minha-conta');
    } else {
      navigate('/login?redirect=/minha-conta');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-burgundy-deep/50 backdrop-blur-[2px] transition-opacity"
        onClick={closeCart}
        aria-hidden="true"
      />

      {/* Drawer */}
      <aside className="relative z-10 w-full max-w-md bg-silk h-full flex flex-col shadow-editorial animate-slide-in-right">
        {/* Header */}
        <div className="px-6 py-5 border-b border-sand-deep flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-burgundy" strokeWidth={1.6} />
            <h2 className="font-serif text-2xl text-burgundy">Sua Sacola</h2>
            <span className="text-xs text-muted">({totalItems})</span>
          </div>
          <button
            type="button"
            onClick={closeCart}
            className="p-2 rounded-full hover:bg-sand text-charcoal transition-colors"
            aria-label="Fechar sacola"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Shipping Progress Bar */}
        <div className="px-6 py-4 bg-sand/65 border-b border-sand-deep/70">
          <div className="flex items-center gap-2 text-xs text-charcoal mb-2">
            <Truck className="w-4 h-4 text-terracotta shrink-0" />
            {hasFreeShipping ? (
              <span className="font-medium text-burgundy">
                Parabéns! Você ganhou <strong>Frete Grátis</strong> ✨
              </span>
            ) : (
              <span>
                Falta <strong className="text-terracotta">{formatBRL(missingForFreeShipping)}</strong> para{' '}
                <strong>Frete Grátis</strong>
              </span>
            )}
          </div>
          <div className="w-full h-1.5 rounded-full bg-sand-deep overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-champagne via-terracotta to-burgundy transition-all duration-500 ease-out"
              style={{ width: `${freeShippingProgress}%` }}
            />
          </div>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-16 h-16 rounded-full bg-sand flex items-center justify-center mb-4">
                <ShoppingBag className="w-7 h-7 text-terracotta/70" strokeWidth={1.4} />
              </div>
              <h3 className="font-serif text-2xl text-burgundy mb-1.5">Sua sacola está vazia</h3>
              <p className="text-sm text-muted max-w-[240px] mb-6">
                Explore nossa coleção de perfumaria e descubra fragrâncias que traduzem sua presença.
              </p>
              <Link
                to="/produtos"
                onClick={closeCart}
                className="px-7 py-3 rounded-full bg-burgundy text-silk text-xs font-semibold uppercase tracking-[0.16em] hover:bg-terracotta transition-colors"
              >
                Explorar coleção
              </Link>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.variantId}
                className="flex gap-4 p-3 rounded-2xl bg-white/75 border border-sand-deep/60"
              >
                <Link
                  to={`/produto/${item.productSlug}`}
                  onClick={closeCart}
                  className="w-20 h-24 rounded-xl overflow-hidden bg-sand shrink-0"
                >
                  <img
                    src={item.imageUrl}
                    alt={item.productName}
                    className="w-full h-full object-cover"
                  />
                </Link>

                <div className="flex-1 min-w-0 flex flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/produto/${item.productSlug}`}
                      onClick={closeCart}
                      className="font-serif text-lg leading-tight text-burgundy hover:text-terracotta line-clamp-1"
                    >
                      {item.productName}
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeItem(item.variantId)}
                      className="text-muted hover:text-terracotta transition-colors p-0.5"
                      aria-label={`Remover ${item.productName}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2 mt-1 text-xs text-muted">
                    <span>{item.label}</span>
                    <span>• Qtd {item.quantity}</span>
                  </div>

                  <div className="mt-auto pt-2 flex items-center justify-between">
                    <div className="inline-flex items-center border border-sand-deep rounded-full bg-silk">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                        className="w-7 h-7 flex items-center justify-center text-charcoal hover:text-terracotta"
                        aria-label="Diminuir quantidade"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      {item.quantity >= item.maxStock && item.maxStock > 0 && (
                        <p className="text-[10px] text-terracotta font-medium">Estoque máximo atingido</p>
                      )}
                      <span className="w-6 text-center text-xs font-medium">{item.quantity}</span>
                      <button
                        type="button"
                        disabled={item.quantity >= item.maxStock}
                        onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                        className="w-7 h-7 flex items-center justify-center text-charcoal hover:text-terracotta disabled:opacity-40"
                        aria-label="Aumentar quantidade"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <span className="font-serif text-lg font-semibold text-burgundy">
                      {formatBRL(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-sand-deep bg-white/80 px-6 py-5 space-y-4">
            {/* Coupon */}
            {coupon ? (
              <div className="flex items-center justify-between px-3.5 py-2 rounded-full bg-sand text-xs">
                <span className="inline-flex items-center gap-1.5 text-burgundy font-medium">
                  <Tag className="w-3.5 h-3.5 text-terracotta" />
                  Cupom <strong>{coupon.code}</strong> (-{coupon.discountPercent}%)
                </span>
                <button
                  type="button"
                  onClick={removeCoupon}
                  className="text-muted hover:text-terracotta text-[11px] underline"
                >
                  Remover
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplyCoupon} className="space-y-1.5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Cupom (ex: BEMVINDA10)"
                    className="flex-1 px-4 py-2 rounded-full bg-silk border border-sand-deep text-xs text-charcoal placeholder:text-muted/70 focus:outline-none focus:border-terracotta uppercase"
                  />
                  <button
                    type="submit"
                    disabled={couponLoading}
                    className="px-4 py-2 rounded-full border border-burgundy text-burgundy hover:bg-burgundy hover:text-silk text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors disabled:opacity-60"
                  >
                    {couponLoading ? '...' : 'Aplicar'}
                  </button>
                </div>
                {couponError && <p className="text-[11px] text-terracotta px-2">{couponError}</p>}
              </form>
            )}

            {/* Totals */}
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-muted">
                <span>Subtotal</span>
                <span>{formatBRL(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-terracotta">
                  <span>Desconto</span>
                  <span>-{formatBRL(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-muted">
                <span>Frete estimado</span>
                <span>{hasFreeShipping ? 'Grátis' : formatBRL(24.9)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-sand-deep items-baseline">
                <span className="font-medium text-charcoal">Total</span>
                <span className="font-serif text-2xl font-semibold text-burgundy">
                  {formatBRL(subtotalAfterDiscount + (hasFreeShipping ? 0 : 24.9))}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGoCheckout}
              className="w-full py-3.5 rounded-full bg-burgundy text-silk hover:bg-terracotta text-xs font-semibold uppercase tracking-[0.18em] transition-colors shadow-editorial"
            >
              {isAuthenticated ? 'Finalizar Compra' : 'Entrar para Finalizar'}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
