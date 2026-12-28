import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Clock,
  DollarSign,
  PackageCheck,
  RefreshCw,
  ShoppingBag,
} from 'lucide-react';
import { api } from '../../services/api';
import { AdminSummary } from '../../types';
import { formatBRL } from '../../utils/format';

export const AdminDashboardTab: React.FC = () => {
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [stockDrafts, setStockDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const loadSummary = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getAdminSummary();
      setSummary(data);
      const drafts: Record<string, string> = {};
      data.lowStockVariants.forEach((v) => {
        drafts[v.id] = String(v.stockQuantity);
      });
      setStockDrafts(drafts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar resumo.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSummary();
  }, []);

  const handleQuickRestock = async (variantId: string) => {
    const qty = Number(stockDrafts[variantId]);
    if (Number.isNaN(qty) || qty < 0) return;
    setSavingId(variantId);
    try {
      await api.updateVariant(variantId, { stockQuantity: qty });
      await loadSummary();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao atualizar estoque.');
    } finally {
      setSavingId(null);
    }
  };

  if (loading && !summary) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 animate-pulse">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-32 rounded-2xl bg-sand" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-[10px] uppercase tracking-[0.22em] text-terracotta font-semibold">
            Visão Geral
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl text-burgundy">
            Dashboard da Loja
          </h2>
        </div>
        <button
          type="button"
          onClick={loadSummary}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-sand-deep bg-white hover:border-terracotta text-xs font-medium text-charcoal transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Atualizar dados
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-terracotta/10 border border-terracotta/30 text-sm text-burgundy">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="p-6 rounded-2xl bg-burgundy text-silk shadow-editorial flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-[0.18em] text-champagne-light font-medium">
              Faturamento Pago
            </span>
            <div className="w-9 h-9 rounded-full bg-silk/10 flex items-center justify-center text-champagne">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <p className="font-serif text-3xl sm:text-4xl font-semibold mt-4">
            {formatBRL(summary?.totalRevenue ?? 0)}
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-white border border-sand-deep shadow-soft flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-[0.18em] text-muted font-medium">
              Total de Pedidos
            </span>
            <div className="w-9 h-9 rounded-full bg-sand flex items-center justify-center text-burgundy">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <p className="font-serif text-4xl font-semibold text-burgundy mt-4">
            {summary?.totalOrders ?? 0}
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-white border border-sand-deep shadow-soft flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-[0.18em] text-muted font-medium">
              Pedidos Pendentes
            </span>
            <div className="w-9 h-9 rounded-full bg-champagne/20 flex items-center justify-center text-burgundy">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="font-serif text-4xl font-semibold text-burgundy mt-4">
            {summary?.pendingOrders ?? 0}
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-sand/70 border border-terracotta/25 shadow-soft flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-[0.18em] text-terracotta font-semibold">
              Estoque Baixo (≤ 3)
            </span>
            <div className="w-9 h-9 rounded-full bg-terracotta/15 flex items-center justify-center text-terracotta">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <p className="font-serif text-4xl font-semibold text-terracotta mt-4">
            {summary?.lowStockVariants.length ?? 0}
          </p>
        </div>
      </div>

      {/* Low Stock Alerts */}
      <div className="rounded-3xl bg-white border border-sand-deep shadow-soft overflow-hidden">
        <div className="px-6 py-5 border-b border-sand-deep flex items-center justify-between gap-4 bg-sand/40">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-terracotta" />
            <h3 className="font-serif text-2xl text-burgundy">Alertas de Estoque Baixo</h3>
          </div>
          <span className="text-xs text-muted">Reposição rápida de variações</span>
        </div>

        {!summary || summary.lowStockVariants.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted flex flex-col items-center gap-2">
            <PackageCheck className="w-7 h-7 text-champagne" />
            Nenhuma variação com estoque crítico no momento.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-sand-deep text-[10px] uppercase tracking-[0.18em] text-muted bg-silk/60">
                  <th className="py-3 px-6">Produto</th>
                  <th className="py-3 px-4">Volume</th>
                  <th className="py-3 px-4">SKU</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-6 text-right">Repor Estoque</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand">
                {summary.lowStockVariants.map((variant) => {
                  const isOut = variant.stockQuantity === 0;
                  return (
                    <tr key={variant.id} className="hover:bg-sand/25 transition-colors">
                      <td className="py-3.5 px-6 font-medium text-burgundy">
                        {variant.product.name}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-2 text-xs text-charcoal">
                          {variant.label} · <strong>SKU {variant.sku}</strong>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-muted">
                        {variant.sku}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-[0.12em] ${
                            isOut
                              ? 'bg-terracotta text-silk'
                              : 'bg-champagne/25 text-burgundy'
                          }`}
                        >
                          {isOut ? 'Esgotado' : `${variant.stockQuantity} un.`}
                        </span>
                      </td>
                      <td className="py-3.5 px-6">
                        <div className="flex items-center justify-end gap-2">
                          <input
                            type="number"
                            min={0}
                            value={stockDrafts[variant.id] ?? String(variant.stockQuantity)}
                            onChange={(e) =>
                              setStockDrafts((prev) => ({
                                ...prev,
                                [variant.id]: e.target.value,
                              }))
                            }
                            className="w-16 px-2.5 py-1.5 rounded-full bg-silk border border-sand-deep text-xs text-center focus:outline-none focus:border-terracotta"
                          />
                          <button
                            type="button"
                            disabled={savingId === variant.id}
                            onClick={() => handleQuickRestock(variant.id)}
                            className="px-3.5 py-1.5 rounded-full bg-burgundy text-silk hover:bg-terracotta text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors disabled:opacity-50"
                          >
                            {savingId === variant.id ? '...' : 'Salvar'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
