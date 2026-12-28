import React, { useEffect, useState } from 'react';
import { Phone, RefreshCw, ShoppingBag, X } from 'lucide-react';
import { api } from '../../services/api';
import { formatBRL, formatDateBR } from '../../utils/format';

interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  createdAt: string;
  orderCount: number;
}

interface CustomerDetail extends Customer {
  addresses: Array<{
    id: string;
    street: string;
    number: string;
    complement: string;
    neighborhood: string;
    city: string;
    state: string;
    cep: string;
  }>;
  orders: Array<{
    id: string;
    status: string;
    paymentMethod: string;
    total: number | string;
    createdAt: string;
    items: Array<{
      id: string;
      quantity: number;
      variant: {
        product: { name: string };
        label: string;
      };
    }>;
  }>;
}

export const AdminCustomersTab: React.FC = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerDetail | null>(null);

  const loadCustomers = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getAdminCustomers();
      setCustomers(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao listar clientes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const loadCustomerDetail = async (id: string) => {
    setDetailLoading(true);
    setDetailError('');
    try {
      const data = await api.getAdminCustomerById(id);
      setSelectedCustomer(data as CustomerDetail);
      setDetailOpen(true);
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : 'Erro ao carregar detalhes do cliente.');
    } finally {
      setDetailLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-12 rounded-3xl bg-white border border-sand-deep text-center space-y-2 animate-pulse">
        <div className="w-8 h-8 rounded-full bg-sand mx-auto" />
        <div className="h-24 w-full bg-sand rounded" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-12 rounded-3xl bg-terracotta/10 border border-terracotta/30 text-sm text-burgundy text-center">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-[10px] uppercase tracking-[0.22em] text-terracotta font-semibold">
            Gestão de Clientes
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl text-burgundy">Clientes</h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadCustomers}
            className="p-2 rounded-full bg-white border border-sand-deep hover:border-terracotta text-charcoal transition-colors"
            aria-label="Atualizar clientes"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {customers.length === 0 ? (
        <div className="p-12 rounded-3xl bg-white border border-sand-deep text-center space-y-2">
          <ShoppingBag className="w-8 h-8 text-champagne mx-auto" />
          <p className="font-serif text-2xl text-burgundy">Nenhum cliente cadastrado</p>
          <p className="text-xs text-muted">
            Quando clientes criarem contas na vitrine, eles aparecerão aqui.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-sand-deep text-xs text-muted">
                <th className="pb-3 font-semibold text-charcoal">Nome</th>
                <th className="pb-3 font-semibold text-charcoal">E-mail</th>
                <th className="pb-3 font-semibold text-charcoal">WhatsApp / Telefone</th>
                <th className="pb-3 font-semibold text-charcoal">Pedidos</th>
                <th className="pb-3 font-semibold text-charcoal">Cadastro</th>
                <th className="pb-3 font-semibold text-charcoal text-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr
                  key={c.id}
                  className="border-b border-sand-deep hover:bg-sand/30 transition-colors"
                >
                  <td className="py-4 text-charcoal font-medium">{c.name}</td>
                  <td className="py-4 text-xs text-muted">{c.email}</td>
                  <td className="py-4 text-xs">
                    {c.phone ? (
                      <a
                        href={`https://wa.me/55${c.phone.replace(/\D/g, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-terracotta hover:underline text-xs"
                      >
                        {c.phone}
                        <Phone className="w-3 h-3 inline ml-0.5" />
                      </a>
                    ) : (
                      <span className="text-muted">Não informado</span>
                    )}
                  </td>
                  <td className="py-4 text-xs font-medium text-burgundy">
                    {c.orderCount}
                  </td>
                  <td className="py-4 text-xs text-muted">
                    {formatDateBR(c.createdAt)}
                  </td>
                  <td className="py-4 text-right">
                    <button
                      type="button"
                      onClick={() => loadCustomerDetail(c.id)}
                      className="px-4 py-2 rounded-full border border-sand-deep text-xs text-charcoal hover:bg-terracotta hover:text-silk hover:border-terracotta transition-colors"
                    >
                      Ver detalhes
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {detailOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setDetailOpen(false)}
            aria-hidden="true"
          />
          <div
            className="relative w-full max-w-2xl bg-white rounded-3xl p-6 shadow-2xl border border-sand-deep max-h-[85vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-serif text-3xl text-burgundy">Detalhes do Cliente</h2>
              <button
                type="button"
                onClick={() => setDetailOpen(false)}
                className="p-2 rounded-full hover:bg-sand text-charcoal transition-colors"
                aria-label="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {detailLoading ? (
              <div className="p-10 text-center animate-pulse">
                <div className="w-8 h-8 rounded-full bg-sand mx-auto mb-4" />
                <p className="text-sm text-muted">Carregando...</p>
              </div>
            ) : detailError ? (
              <div className="p-4 rounded-2xl bg-terracotta/10 border border-terracotta/30 text-sm text-burgundy">
                {detailError}
              </div>
            ) : (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-[10px] uppercase tracking-[0.22em] text-terracotta font-semibold mb-2">
                      Dados de contato
                    </h3>
                    <p className="text-charcoal text-lg">{selectedCustomer?.name}</p>
                    <p className="text-xs text-muted">{selectedCustomer?.email}</p>
                    {selectedCustomer?.phone ? (
                      <div className="flex items-center gap-2 mt-2">
                        <Phone className="w-4 h-4 text-terracotta" />
                        <a
                          href={`https://wa.me/55${selectedCustomer.phone.replace(/\D/g, '')}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-terracotta hover:underline text-sm"
                        >
                          {selectedCustomer.phone}
                        </a>
                      </div>
                    ) : (
                      <p className="text-xs text-muted mt-2">Telefone não informado.</p>
                    )}
                  </div>

                  <div>
                    <h3 className="text-[10px] uppercase tracking-[0.22em] text-terracotta font-semibold mb-2">
                      Cadastro
                    </h3>
                    <p className="text-xs text-muted">
                      {formatDateBR(selectedCustomer?.createdAt || '')}
                    </p>
                    <p className="text-xs text-muted">
                      Pedidos: {selectedCustomer?.orderCount || 0}
                    </p>
                  </div>
                </div>

                {selectedCustomer?.addresses && selectedCustomer.addresses.length > 0 && (
                  <div>
                    <h3 className="text-[10px] uppercase tracking-[0.22em] text-terracotta font-semibold mb-3">
                      Endereços
                    </h3>
                    <div className="space-y-3">
                      {selectedCustomer.addresses.map((addr) => (
                        <div
                          key={addr.id}
                          className="p-4 rounded-2xl bg-sand border border-sand-deep"
                        >
                          <p className="text-xs font-medium text-burgundy">
                            {addr.street}, {addr.number}
                          </p>
                          <p className="text-xs text-muted mt-0.5">
                            {addr.neighborhood}, {addr.city}/{addr.state} — CEP {addr.cep}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {!selectedCustomer?.addresses || selectedCustomer.addresses.length === 0 && (
                  <p className="text-xs text-muted">Nenhum endereço cadastrado.</p>
                )}

                {selectedCustomer?.orders && selectedCustomer.orders.length > 0 && (
                  <div>
                    <h3 className="text-[10px] uppercase tracking-[0.22em] text-terracotta font-semibold mb-3">
                      Pedidos ({selectedCustomer.orders.length})
                    </h3>
                    <div className="space-y-3">
                      {selectedCustomer.orders.map((order) => (
                        <div
                          key={order.id}
                          className="p-4 rounded-2xl bg-white border border-sand-deep"
                        >
                          <div className="flex items-center justify-between mb-2">
                            <p className="text-xs font-medium text-burgundy">
                              Pedido #{order.id.slice(-8).toUpperCase()}
                            </p>
                            <span className="text-[10px] px-2 py-0.5 rounded-full border text-xs font-medium border-terracotta text-terracotta">
                              {order.status}
                            </span>
                          </div>
                          <p className="text-xs text-muted mb-1">
                            {formatDateBR(order.createdAt)} · {order.paymentMethod}
                          </p>
                          <p className="text-xs text-muted">
                            Total: {formatBRL(Number(order.total))}
                          </p>
                          <div className="mt-2 space-y-1">
                            {order.items.map((item: any) => (
                              <div
                                key={item.id}
                                className="flex items-center gap-2 text-xs bg-silk px-3 py-1.5 rounded-xl border border-sand"
                              >
                                <span className="font-medium text-burgundy">{item.quantity}x</span>
                                <span className="text-charcoal">{item.variant.product.name}</span>
                                <span className="text-muted">({item.variant.label})</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {!selectedCustomer?.orders || selectedCustomer.orders.length === 0 && (
                  <p className="text-xs text-muted">Nenhum pedido realizado ainda.</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
