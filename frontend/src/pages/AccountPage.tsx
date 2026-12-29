import React, { useEffect, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  CheckCircle2,
  Copy,
  LogOut,
  MapPin,
  Package,
  Plus,
  QrCode,
  ShoppingBag,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { api } from '../services/api';
import { Address, Order, OrderStatus } from '../types';
import { FREE_SHIPPING_THRESHOLD, formatBRL, formatDateBR } from '../utils/format';

const STATUS_LABEL: Record<OrderStatus, { label: string; className: string }> = {
  PENDING: { label: 'Aguardando pagamento', className: 'bg-champagne/25 text-burgundy' },
  PAID: { label: 'Pago', className: 'bg-terracotta/15 text-terracotta' },
  SHIPPED: { label: 'Enviado', className: 'bg-burgundy text-silk' },
  DELIVERED: { label: 'Entregue', className: 'bg-emerald-100 text-emerald-800' },
  CANCELED: { label: 'Cancelado', className: 'bg-sand-deep text-muted' },
};

export const AccountPage: React.FC = () => {
  const { user, loading, isAuthenticated, logout } = useAuth();
  const { items, coupon, subtotal, discountAmount, subtotalAfterDiscount, clearCart } = useCart();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'PIX' | 'CREDIT_CARD'>('PIX');

  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrForm, setAddrForm] = useState({
    cep: '',
    street: '',
    number: '',
    complement: '',
    neighborhood: '',
    city: '',
    state: 'SP',
  });
  const [addrError, setAddrError] = useState('');

  const [orderSuccess, setOrderSuccess] = useState('');
  const [orderError, setOrderError] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);

  const [pixModalOpen, setPixModalOpen] = useState(false);
  const [pixQrCode, setPixQrCode] = useState<string | null>(null);
  const [pixCopyPaste, setPixCopyPaste] = useState<string | null>(null);
  const [syncingPaymentIds, setSyncingPaymentIds] = useState<Set<string>>(new Set());
  const dataLoadedRef = useRef(false);
  const syncInFlightRef = useRef(false);

  const formatCep = (value: string): string => {
    const digits = value.replace(/\D/g, '');
    if (digits.length <= 5) return digits;
    return `${digits.slice(0, 5)}-${digits.slice(5, 8)}`;
  };

  const isValidCep = (value: string): boolean => {
    const digits = value.replace(/\D/g, '');
    return digits.length === 8;
  };

  const handleDeleteAddress = async (id: string) => {
    if (!window.confirm('Tem certeza que deseja excluir este endereço?')) return;
    try {
      await api.deleteAddress(id);
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      if (selectedAddressId === id) {
        setSelectedAddressId('');
      }
    } catch (err) {
      setOrderError(err instanceof Error ? err.message : 'Erro ao excluir endereço.');
    }
  };

  const loadData = async () => {
    try {
      const [addrs, ords] = await Promise.all([api.getAddresses(), api.getMyOrders()]);
      setAddresses(addrs);
      setOrders(ords);
      if (addrs.length > 0 && !selectedAddressId) {
        setSelectedAddressId(addrs[0].id);
      }
    } catch {
      // handled gracefully
    }
  };

  // Query params vindos do retorno do Mercado Pago (payment_id, collection_id, external_reference)
  const urlParams = new URLSearchParams(window.location.search);
  const urlPaymentId = urlParams.get('payment_id') || urlParams.get('collection_id');

  // Carrega endereços e pedidos assim que o usuário está autenticado.
  useEffect(() => {
    if (!isAuthenticated) return;
    if (dataLoadedRef.current) return;
    loadData();
    dataLoadedRef.current = true;
  }, [isAuthenticated]);

  // Sincroniza automaticamente pedidos PENDING ao carregar a tela e sempre que a lista muda.
  // Usa useRef para evitar loops: só dispara quando há pedidos PENDING e não há sync em andamento.
  useEffect(() => {
    if (!isAuthenticated || !orders.length) return;

    const pendingOrders = orders.filter((o) => o.status === 'PENDING');
    if (pendingOrders.length === 0) return;

    const paymentId =
      urlPaymentId && /^\d+$/.test(urlPaymentId) ? urlPaymentId : undefined;

    if (syncInFlightRef.current) return;
    syncInFlightRef.current = true;

    const runSync = async () => {
      let hasPaid = false;

      await Promise.allSettled(
        pendingOrders.map(async (order) => {
          try {
            const res = await api.syncPayment(order.id, paymentId);
            if (res.status === 'PAID') {
              hasPaid = true;
              setOrderSuccess('Pagamento confirmado!');
              setTimeout(() => setOrderSuccess(''), 3000);
            }
          } catch {
            // Silencioso: sincronização em background, não trava a tela.
          } finally {
            syncInFlightRef.current = false;
          }
        })
      );

      if (hasPaid) {
        loadData();
      }
    };

    runSync();
  }, [orders, isAuthenticated, urlPaymentId]);

  // Auto-refresh com backoff exponencial: verifica pedidos PENDING enquanto houver algum na tela.
  // Atraso começa em 10s e dobra a cada ciclo sem sucesso (10s → 20s → 40s → 60s → 60s), com teto
  // de 60s. Para após 30 min sem sucesso ou quando não houver mais PENDING / ao desmontar.
  const backoffDelayRef = useRef<number>(10_000);
  const backoffAttemptsRef = useRef(0);
  const MAX_BACKOFF_DELAY = 60_000;
  const MAX_BACKOFF_TIME = 30 * 60 * 1000; // 30 min
  const backoffStartTimeRef = useRef<number>(Date.now());

  const scheduleNextSync = (hasPaid: boolean) => {
    if (hasPaid) {
      backoffDelayRef.current = 10_000;
      backoffAttemptsRef.current = 0;
      backoffStartTimeRef.current = Date.now();
    } else {
      backoffAttemptsRef.current += 1;
      backoffDelayRef.current = Math.min(
        backoffDelayRef.current * 2,
        MAX_BACKOFF_DELAY
      );
    }
  };

  const runSyncCycle = async (paymentId: string | undefined) => {
    const currentPending = orders.filter((o) => o.status === 'PENDING');
    if (currentPending.length === 0) return;

    if (syncInFlightRef.current) return;
    syncInFlightRef.current = true;

    let hasPaid = false;

    await Promise.allSettled(
      currentPending.map(async (order) => {
        try {
          const res = await api.syncPayment(order.id, paymentId);
          if (res.status === 'PAID') {
            hasPaid = true;
            setOrderSuccess('Pagamento confirmado!');
            setTimeout(() => setOrderSuccess(''), 3000);
          }
        } catch {
          // Silencioso: não propaga erros de background.
        } finally {
          syncInFlightRef.current = false;
        }
      })
    );

    scheduleNextSync(hasPaid);

    if (hasPaid) {
      await loadData();
    }
  };

  useEffect(() => {
    const hasPending = orders.some((o) => o.status === 'PENDING');
    if (!hasPending) return;

    const paymentId =
      urlPaymentId && /^\d+$/.test(urlPaymentId) ? urlPaymentId : undefined;

    // Não inicia se já passou do tempo máximo de backoff.
    if (Date.now() - backoffStartTimeRef.current > MAX_BACKOFF_TIME) {
      console.log('[Auto-sync] Tempo máximo de backoff atingido; parando atualizações.');
      return;
    }

    let timeoutId: ReturnType<typeof setTimeout>;

    const loop = async () => {
      const hasPendingNow = orders.some((o) => o.status === 'PENDING');
      if (!hasPendingNow) return;
      if (Date.now() - backoffStartTimeRef.current > MAX_BACKOFF_TIME) return;

      await runSyncCycle(paymentId);

      const hasPendingAfter = orders.some((o) => o.status === 'PENDING');
      if (!hasPendingAfter) return;

      timeoutId = setTimeout(loop, backoffDelayRef.current);
    };

    loop();

    return () => clearTimeout(timeoutId);
  }, [orders, urlPaymentId]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-20 text-center text-muted">
        Carregando sua conta...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login?redirect=/minha-conta" replace />;
  }

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddrError('');
    if (!isValidCep(addrForm.cep)) {
      setAddrError('Informe um CEP válido com 8 dígitos.');
      return;
    }
    try {
      const created = await api.createAddress({
        ...addrForm,
        cep: addrForm.cep.replace(/\D/g, ''),
      });
      setAddresses((prev) => [...prev, created]);
      setSelectedAddressId(created.id);
      setShowAddrForm(false);
      setAddrForm({
        cep: '',
        street: '',
        number: '',
        complement: '',
        neighborhood: '',
        city: '',
        state: 'SP',
      });
    } catch (err) {
      if (err && typeof err === 'object' && 'details' in err && Array.isArray((err as any).details) && (err as any).details.length > 0) {
        setAddrError((err as any).details[0].message);
      } else {
        setAddrError(err instanceof Error ? err.message : 'Erro ao salvar endereço.');
      }
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      setOrderError('Cadastre e selecione um endereço de entrega.');
      setShowAddrForm(true);
      return;
    }
    setOrderError('');
    setPlacingOrder(true);
    try {
      const res = await api.createOrder({
        addressId: selectedAddressId,
        paymentMethod,
        couponCode: coupon?.code || null,
        items: items.map((i) => ({ productVariantId: i.variantId, quantity: i.quantity })),
      });

      if (res.payment?.initPoint) {
        window.location.href = res.payment.initPoint;
        return;
      }
      if (res.payment?.sandboxInitPoint) {
        window.location.href = res.payment.sandboxInitPoint;
        return;
      }

      if (res.payment?.qrCodeBase64 || res.payment?.qrCode) {
        setPixQrCode(res.payment.qrCodeBase64 ?? null);
        setPixCopyPaste(res.payment.qrCode ?? null);
        setPixModalOpen(true);
        clearCart();
        await loadData();
        return;
      }

      setOrderSuccess(`Pedido #${res.order.id.slice(-8).toUpperCase()} criado com sucesso!`);
      clearCart();
      await loadData();
    } catch (err) {
      setOrderError(err instanceof Error ? err.message : 'Não foi possível finalizar o pedido.');
    } finally {
      setPlacingOrder(false);
    }
  };

  const handleSyncPayment = async (orderId: string, paymentId?: string) => {
    setSyncingPaymentIds((prev) => new Set([...prev, orderId]));
    try {
      const res = await api.syncPayment(orderId, paymentId);
      await loadData();
      setOrderSuccess(res.message || 'Pagamento sincronizado com sucesso!');
      setTimeout(() => setOrderSuccess(''), 3000);
    } catch (err) {
      setOrderError(err instanceof Error ? err.message : 'Erro ao sincronizar pagamento.');
    } finally {
      setSyncingPaymentIds((prev) => {
        const next = new Set(prev);
        next.delete(orderId);
        return next;
      });
    }
  };

  const shippingCost = subtotalAfterDiscount >= FREE_SHIPPING_THRESHOLD ? 0 : 24.9;
  const totalWithShipping = subtotalAfterDiscount + shippingCost;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-sand-deep pb-6">
        <div>
          <span className="text-[11px] uppercase tracking-[0.22em] text-terracotta font-semibold">
            Área da Cliente
          </span>
          <h1 className="font-serif text-4xl sm:text-5xl text-burgundy mt-1">
            Olá, {user?.name.split(' ')[0]}
          </h1>
          <p className="text-xs text-muted mt-1">{user?.email}</p>
        </div>
        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-sand-deep hover:border-terracotta text-xs font-medium text-charcoal hover:text-terracotta transition-colors self-start"
        >
          <LogOut className="w-4 h-4" />
          Sair
        </button>
      </div>

      {orderSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2.5">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          {orderSuccess}
        </div>
      )}

      {orderError && (
        <div className="p-4 rounded-2xl bg-terracotta/10 border border-terracotta/30 text-burgundy text-sm">
          {orderError}
        </div>
      )}

      {/* Checkout Section (only if cart has items) */}
      {items.length > 0 && (
        <section className="p-6 sm:p-8 rounded-3xl bg-white border border-champagne/40 shadow-soft space-y-6">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-terracotta" />
            <h2 className="font-serif text-3xl text-burgundy">Finalizar Pedido</h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs uppercase tracking-[0.16em] text-burgundy font-semibold">
                  Endereço de entrega
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddrForm((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs text-terracotta hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" /> Novo endereço
                </button>
              </div>

              {addresses.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {addresses.map((addr) => (
                    <div
                      key={addr.id}
                      className={`p-4 rounded-2xl border text-xs transition-all ${
                        selectedAddressId === addr.id
                          ? 'border-burgundy bg-sand/60 ring-1 ring-burgundy'
                          : 'border-sand-deep hover:border-terracotta'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedAddressId(addr.id)}
                          className="flex-1 text-left hover:underline"
                        >
                          <p className="font-semibold text-burgundy">
                            {addr.street}, {addr.number}
                          </p>
                          <p className="text-muted mt-0.5">
                            {addr.neighborhood} · {addr.city}/{addr.state}
                          </p>
                          <p className="text-muted">CEP {addr.cep}</p>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteAddress(addr.id);
                          }}
                          className="p-1 text-muted hover:text-terracotta transition-colors"
                          aria-label="Excluir endereço"
                        >
                          <span className="text-[10px]">×</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {(showAddrForm || addresses.length === 0) && (
                <form onSubmit={handleSaveAddress} className="grid grid-cols-2 gap-3 pt-2">
                  <input
                    required
                    inputMode="numeric"
                    maxLength={9}
                    placeholder="CEP"
                    value={addrForm.cep}
                    onChange={(e) => {
                      setAddrForm({ ...addrForm, cep: formatCep(e.target.value) });
                      setAddrError('');
                    }}
                    className={`px-4 py-2.5 rounded-full bg-silk border text-xs ${addrError ? 'border-terracotta' : 'border-sand-deep'}`}
                  />
                  {addrError && <p className="col-span-2 text-[10px] text-terracotta mt-0.5">{addrError}</p>}
                  <input
                    required
                    placeholder="Rua"
                    value={addrForm.street}
                    onChange={(e) => setAddrForm({ ...addrForm, street: e.target.value })}
                    className="px-4 py-2.5 rounded-full bg-silk border border-sand-deep text-xs"
                  />
                  <input
                    required
                    placeholder="Número"
                    value={addrForm.number}
                    onChange={(e) => setAddrForm({ ...addrForm, number: e.target.value })}
                    className="px-4 py-2.5 rounded-full bg-silk border border-sand-deep text-xs"
                  />
                  <input
                    placeholder="Complemento"
                    value={addrForm.complement}
                    onChange={(e) => setAddrForm({ ...addrForm, complement: e.target.value })}
                    className="px-4 py-2.5 rounded-full bg-silk border border-sand-deep text-xs"
                  />
                  <input
                    required
                    placeholder="Bairro"
                    value={addrForm.neighborhood}
                    onChange={(e) => setAddrForm({ ...addrForm, neighborhood: e.target.value })}
                    className="px-4 py-2.5 rounded-full bg-silk border border-sand-deep text-xs"
                  />
                  <div className="flex gap-2">
                    <input
                      required
                      placeholder="Cidade"
                      value={addrForm.city}
                      onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                      className="flex-1 min-w-0 px-4 py-2.5 rounded-full bg-silk border border-sand-deep text-xs"
                    />
                    <input
                      required
                      maxLength={2}
                      placeholder="UF"
                      value={addrForm.state}
                      onChange={(e) =>
                        setAddrForm({ ...addrForm, state: e.target.value.toUpperCase() })
                      }
                      className="w-16 px-3 py-2.5 rounded-full bg-silk border border-sand-deep text-xs uppercase text-center"
                    />
                  </div>
                  <button
                    type="submit"
                    className="col-span-2 py-2.5 rounded-full bg-terracotta text-silk text-xs font-semibold uppercase tracking-[0.14em]"
                  >
                    Salvar endereço
                  </button>
                </form>
              )}

              <div className="pt-2">
                <h3 className="text-xs uppercase tracking-[0.16em] text-burgundy font-semibold mb-2">
                  Forma de pagamento
                </h3>
                <div className="flex gap-3">
                  {(['PIX', 'CREDIT_CARD'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPaymentMethod(m)}
                      className={`px-5 py-2.5 rounded-full text-xs font-medium border transition-colors ${
                        paymentMethod === m
                          ? 'bg-burgundy text-silk border-burgundy'
                          : 'border-sand-deep text-charcoal hover:border-terracotta'
                      }`}
                    >
                      {m === 'PIX' ? 'Pix Instantâneo' : 'Cartão de Crédito'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 bg-sand/55 rounded-2xl p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-muted">
                  <span>{items.length} item(ns)</span>
                  <span>{formatBRL(subtotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-terracotta">
                    <span>Cupom {coupon?.code}</span>
                    <span>-{formatBRL(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-muted">
                  <span>Frete</span>
                  <span>{shippingCost === 0 ? 'Grátis' : formatBRL(shippingCost)}</span>
                </div>
                <div className="flex justify-between pt-3 border-t border-sand-deep items-baseline">
                  <span className="font-medium text-charcoal">Total</span>
                  <span className="font-serif text-3xl font-semibold text-burgundy">
                    {formatBRL(totalWithShipping)}
                  </span>
                </div>
              </div>
              <button
                type="button"
                disabled={placingOrder}
                onClick={handlePlaceOrder}
                className="w-full py-3.5 rounded-full bg-burgundy text-silk hover:bg-terracotta text-xs font-semibold uppercase tracking-[0.18em] transition-colors disabled:opacity-60"
              >
                {placingOrder ? 'Confirmando pedido...' : 'Confirmar Pedido'}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Order History */}
      <section className="space-y-5">
        <div className="flex items-center gap-2.5">
          <Package className="w-5 h-5 text-burgundy" />
          <h2 className="font-serif text-3xl text-burgundy">Meus Pedidos</h2>
        </div>

        {orders.length === 0 ? (
          <div className="p-10 rounded-3xl bg-sand/45 border border-sand-deep text-center">
            <p className="text-sm text-muted mb-4">Você ainda não realizou nenhum pedido.</p>
            <Link
              to="/produtos"
              className="inline-block px-6 py-2.5 rounded-full bg-burgundy text-silk text-xs font-semibold uppercase tracking-[0.16em]"
            >
              Explorar coleção
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const st = STATUS_LABEL[order.status];
              return (
                <div
                  key={order.id}
                  className="p-5 sm:p-6 rounded-2xl bg-white border border-sand-deep shadow-soft space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand pb-3">
                    <div>
                      <p className="font-serif text-xl text-burgundy">
                        Pedido #{order.id.slice(-8).toUpperCase()}
                      </p>
                      <p className="text-xs text-muted">{formatDateBR(order.createdAt)}</p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-[11px] font-semibold ${st.className}`}>
                      {st.label}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex items-center gap-3 text-xs bg-silk px-3 py-2 rounded-xl border border-sand">
                        <span className="font-medium text-burgundy">{item.quantity}x</span>
                        <span>{item.variant.product.name}</span>
                        <span className="text-muted">
                          ({item.variant.label})
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs pt-1">
                    <span className="inline-flex items-center gap-1.5 text-muted">
                      <MapPin className="w-3.5 h-3.5 text-terracotta" />
                      {order.address.city}/{order.address.state}
                      {order.trackingCode && ` · Rastreio: ${order.trackingCode}`}
                    </span>
                    <span className="font-serif text-2xl font-semibold text-burgundy">
                      {formatBRL(order.total)}
                    </span>
                  </div>

                  {order.status === 'PENDING' && order.checkoutUrl && (
                    <div className="mt-3 flex items-center gap-2">
                      <a
                        href={order.checkoutUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 rounded-full border border-terracotta text-terracotta text-xs font-semibold hover:bg-terracotta hover:text-silk transition-colors"
                      >
                        Finalizar pagamento
                      </a>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
