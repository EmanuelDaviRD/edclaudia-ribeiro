import React, { useEffect, useState } from 'react';
import { Check, MapPin, Package, RefreshCw, Trash2, Truck } from 'lucide-react';
import { api } from '../../services/api';
import { Order, OrderStatus } from '../../types';
import { formatBRL, formatDateBR } from '../../utils/format';

const ALL_STATUSES: OrderStatus[] = ['PENDING', 'PAID', 'SHIPPED', 'DELIVERED', 'CANCELED'];

const STATUS_META: Record<OrderStatus, { label: string; badge: string }> = {
  PENDING: { label: 'Pendente', badge: 'bg-champagne/25 text-burgundy' },
  PAID: { label: 'Pago', badge: 'bg-terracotta/15 text-terracotta' },
  SHIPPED: { label: 'Enviado', badge: 'bg-burgundy text-silk' },
  DELIVERED: { label: 'Entregue', badge: 'bg-emerald-100 text-emerald-800' },
  CANCELED: { label: 'Cancelado', badge: 'bg-sand-deep text-muted' },
};

export const AdminOrdersTab: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filterStatus, setFilterStatus] = useState<OrderStatus | ''>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [drafts, setDrafts] = useState<Record<string, { status: OrderStatus; trackingCode: string }>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadOrders = async (status: OrderStatus | '' = filterStatus) => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getAllOrders(status);
      setOrders(data);
      const nextDrafts: Record<string, { status: OrderStatus; trackingCode: string }> = {};
      data.forEach((o) => {
        nextDrafts[o.id] = {
          status: o.status,
          trackingCode: o.trackingCode || '',
        };
      });
      setDrafts(nextDrafts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao listar pedidos.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders(filterStatus);
  }, [filterStatus]);

  const handleSave = async (orderId: string) => {
    const draft = drafts[orderId];
    if (!draft) return;
    setSavingId(orderId);
    setError('');
    try {
      const updated = await api.updateOrderStatus(orderId, {
        status: draft.status,
        trackingCode: draft.trackingCode.trim() || null,
      });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      setSavedId(orderId);
      setTimeout(() => setSavedId((curr) => (curr === orderId ? null : curr)), 1800);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar pedido.');
    } finally {
      setSavingId(null);
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order || order.status !== 'CANCELED') return;
    if (!window.confirm('Tem certeza que deseja excluir este pedido cancelado? Esta ação não pode ser desfeita.')) return;
    setDeletingId(orderId);
    setError('');
    try {
      await api.deleteOrder(orderId);
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir pedido.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-[10px] uppercase tracking-[0.22em] text-terracotta font-semibold">
            Gestão de Vendas
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl text-burgundy">Pedidos</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as OrderStatus | '')}
            className="px-4 py-2 rounded-full bg-white border border-sand-deep text-xs text-charcoal focus:outline-none focus:border-terracotta"
          >
            <option value="">Todos os status</option>
            {ALL_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_META[s].label} ({s})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => loadOrders(filterStatus)}
            className="p-2 rounded-full bg-white border border-sand-deep hover:border-terracotta text-charcoal transition-colors"
            aria-label="Atualizar pedidos"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-terracotta/10 border border-terracotta/30 text-sm text-burgundy">
          {error}
        </div>
      )}

      {loading && orders.length === 0 ? (
        <div className="space-y-4 animate-pulse">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-36 rounded-2xl bg-sand" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="p-12 rounded-3xl bg-white border border-sand-deep text-center space-y-2">
          <Package className="w-8 h-8 text-champagne mx-auto" />
          <p className="font-serif text-2xl text-burgundy">Nenhum pedido encontrado</p>
          <p className="text-xs text-muted">
            Quando clientes finalizarem compras na vitrine, eles aparecerão aqui.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const draft = drafts[order.id] || {
              status: order.status,
              trackingCode: order.trackingCode || '',
            };
            const meta = STATUS_META[order.status];

            return (
              <div
                key={order.id}
                className="p-5 sm:p-6 rounded-3xl bg-white border border-sand-deep shadow-soft space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-sand pb-4">
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h3 className="font-serif text-2xl text-burgundy">
                        #{order.id.slice(-8).toUpperCase()}
                      </h3>
                      <span
                        className={`px-3 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-[0.14em] ${meta.badge}`}
                      >
                        {meta.label}
                      </span>
                      <span className="text-[11px] text-muted">{order.paymentMethod}</span>
                    </div>
                    <p className="text-xs text-muted mt-1">
                      {formatDateBR(order.createdAt)} · Cliente:{' '}
                      <strong className="text-charcoal">{order.user?.name || 'Cliente'}</strong>{' '}
                      {order.user?.email ? `(${order.user.email})` : ''}
                    </p>
                    <p className="text-xs text-muted mt-0.5 inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-terracotta" />
                      {order.address.street}, {order.address.number} — {order.address.neighborhood},{' '}
                      {order.address.city}/{order.address.state} · CEP {order.address.cep}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-[10px] uppercase tracking-[0.16em] text-muted">Total</p>
                    <p className="font-serif text-2xl font-semibold text-burgundy">
                      {formatBRL(order.total)}
                    </p>
                  </div>
                </div>

                {/* Items */}
                <div className="flex flex-wrap gap-2">
                  {order.items.map((item) => (
                    <span
                      key={item.id}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-silk border border-sand-deep text-xs"
                    >
                      <strong className="text-terracotta">{item.quantity}x</strong>
                      <span>{item.variant.product.name}</span>
                      <span className="text-muted">({item.variant.label})</span>
                    </span>
                  ))}
                </div>

                {/* Status & Tracking Controls */}
                <div className="pt-2 flex flex-col sm:flex-row sm:items-center gap-3 bg-sand/45 p-3.5 rounded-2xl">
                  <div className="flex items-center gap-2">
                    <label className="text-[10px] uppercase tracking-[0.16em] text-burgundy font-semibold shrink-0">
                      Status
                    </label>
                    <select
                      value={draft.status}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [order.id]: {
                            ...draft,
                            status: e.target.value as OrderStatus,
                          },
                        }))
                      }
                      className="px-3.5 py-2 rounded-full bg-white border border-sand-deep text-xs font-medium focus:outline-none focus:border-terracotta"
                    >
                      {ALL_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {STATUS_META[s].label} ({s})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex-1 flex items-center gap-2">
                    <Truck className="w-4 h-4 text-terracotta shrink-0 hidden sm:block" />
                    <input
                      type="text"
                      value={draft.trackingCode}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [order.id]: {
                            ...draft,
                            trackingCode: e.target.value,
                          },
                        }))
                      }
                      placeholder="Código de rastreio (ex: BR123456789SP)"
                      className="flex-1 px-4 py-2 rounded-full bg-white border border-sand-deep text-xs focus:outline-none focus:border-terracotta"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={savingId === order.id}
                      onClick={() => handleSave(order.id)}
                      className="inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-full bg-burgundy text-silk hover:bg-terracotta text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors disabled:opacity-60 shrink-0"
                    >
                      {savedId === order.id ? (
                        <>
                          <Check className="w-3.5 h-3.5" /> Salvo
                        </>
                      ) : savingId === order.id ? (
                        'Salvando...'
                      ) : (
                        'Salvar alteração'
                      )}
                    </button>

                    {order.status === 'CANCELED' && (
                      <button
                        type="button"
                        disabled={deletingId === order.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteOrder(order.id);
                        }}
                        className="inline-flex items-center gap-1 px-4 py-2 rounded-full border border-terracotta text-terracotta hover:bg-terracotta hover:text-silk text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors disabled:opacity-60 shrink-0"
                      >
                        {deletingId === order.id ? 'Excluindo...' : (
                          <>
                            <Trash2 className="w-3 h-3" /> Excluir
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
