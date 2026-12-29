import React, { useEffect, useState } from 'react';
import { Phone, RefreshCw, ShoppingBag, X, Trash2, Edit2, Lock } from 'lucide-react';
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
  cpf: string | null;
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
  const [filteredCustomers, setFilteredCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerDetail | null>(null);

  const [editOpen, setEditOpen] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', email: '', phone: '', cpf: '' });
  const [editError, setEditError] = useState('');

  const [resetOpen, setResetOpen] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [resetPassword, setResetPassword] = useState('');
  const [resetError, setResetError] = useState('');

  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const loadCustomers = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getAdminCustomers();
      setCustomers(data);
      setFilteredCustomers(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao listar clientes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  useEffect(() => {
    const term = search.toLowerCase();
    setFilteredCustomers(
      customers.filter(
        (c) =>
          c.name.toLowerCase().includes(term) ||
          c.email.toLowerCase().includes(term) ||
          (c.phone && c.phone.includes(term))
      )
    );
  }, [search, customers]);

  const loadCustomerDetail = async (id: string) => {
    setDetailLoading(true);
    setDetailError('');
    try {
      const data = await api.getAdminCustomerById(id);
      setSelectedCustomer(data as CustomerDetail);
      setEditForm({
        name: (data as CustomerDetail).name,
        email: (data as CustomerDetail).email,
        phone: (data as CustomerDetail).phone || '',
        cpf: (data as CustomerDetail).cpf || '',
      });
      setDetailOpen(true);
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : 'Erro ao carregar detalhes do cliente.');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) return;
    setEditLoading(true);
    setEditError('');
    try {
      await api.updateAdminCustomer(selectedCustomer.id, {
        name: editForm.name.trim() || undefined,
        email: editForm.email.trim() || undefined,
        phone: editForm.phone.trim() || null,
        cpf: editForm.cpf.trim() || null,
      });
      setEditOpen(false);
      await loadCustomers();
      await loadCustomerDetail(selectedCustomer.id);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Erro ao atualizar cliente.');
    } finally {
      setEditLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) return;
    setResetLoading(true);
    setResetError('');
    try {
      await api.resetCustomerPassword(selectedCustomer.id, resetPassword);
      setResetOpen(false);
      setResetPassword('');
    } catch (err) {
      setResetError(err instanceof Error ? err.message : 'Erro ao redefinir senha.');
    } finally {
      setResetLoading(false);
    }
  };

  const handleDeleteCustomer = async () => {
    if (!selectedCustomer) return;
    setDeleteLoading(true);
    setDeleteError('');
    try {
      await api.deleteAdminCustomer(selectedCustomer.id);
      setDeleteConfirmOpen(false);
      setDetailOpen(false);
      await loadCustomers();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Erro ao excluir cliente.');
    } finally {
      setDeleteLoading(false);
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

      {/* Busca rápida */}
      <div className="flex gap-2">
        <input
          type="text"
          placeholder="Buscar por nome, e-mail ou telefone…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 px-4 py-2.5 rounded-xl border border-sand-deep bg-white text-sm text-charcoal focus:border-terracotta focus:outline-none transition-colors"
        />
      </div>

      {filteredCustomers.length === 0 ? (
        <div className="p-12 rounded-3xl bg-white border border-sand-deep text-center space-y-2">
          <ShoppingBag className="w-8 h-8 text-champagne mx-auto" />
          <p className="font-serif text-2xl text-burgundy">
            {search ? 'Nenhum cliente encontrado' : 'Nenhum cliente cadastrado'}
          </p>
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
              {filteredCustomers.map((c) => (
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

                {/* Ações de gestão */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setEditOpen(true);
                    }}
                    className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-sand-deep bg-white text-sm text-charcoal hover:bg-terracotta hover:text-silk hover:border-terracotta transition-colors"
                  >
                    <Edit2 className="w-4 h-4" /> Editar dados
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setResetOpen(true);
                    }}
                    className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-sand-deep bg-white text-sm text-charcoal hover:bg-terracotta hover:text-silk hover:border-terracotta transition-colors"
                  >
                    <Lock className="w-4 h-4" /> Redefinir senha
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteConfirmOpen(true);
                    }}
                    className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-terracotta bg-white text-sm text-terracotta hover:bg-terracotta hover:text-silk transition-colors"
                  >
                    <Trash2 className="w-4 h-4" /> Remover cliente
                  </button>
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

      {/* Modal Editar cliente */}
      {editOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setEditOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-sand-deep">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-serif text-2xl text-burgundy">Editar Cliente</h3>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="p-2 rounded-full hover:bg-sand text-charcoal transition-colors"
                aria-label="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {editError && (
              <div className="mb-4 p-3 rounded-2xl bg-terracotta/10 border border-terracotta/30 text-sm text-burgundy">
                {editError}
              </div>
            )}
            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-xs text-terracotta font-semibold mb-1">Nome</label>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-sand-deep bg-silk text-sm focus:border-terracotta focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-terracotta font-semibold mb-1">E-mail</label>
                <input
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-sand-deep bg-silk text-sm focus:border-terracotta focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-terracotta font-semibold mb-1">Telefone</label>
                <input
                  type="tel"
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-sand-deep bg-silk text-sm focus:border-terracotta focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-terracotta font-semibold mb-1">CPF</label>
                <input
                  type="text"
                  value={editForm.cpf}
                  onChange={(e) => setEditForm({ ...editForm, cpf: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-sand-deep bg-silk text-sm focus:border-terracotta focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  className="px-4 py-2 rounded-xl border border-sand-deep text-sm text-charcoal hover:bg-sand transition-colors disabled:opacity-50 disabled:pointer-events-none"
                  disabled={editLoading}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-terracotta text-silk text-sm font-semibold hover:bg-burgundy transition-colors disabled:opacity-50 disabled:pointer-events-none"
                  disabled={editLoading}
                >
                  {editLoading ? 'Salvando…' : 'Salvar alterações'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Redefinir senha */}
      {resetOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setResetOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-sand-deep">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-serif text-2xl text-burgundy">Redefinir Senha</h3>
              <button
                type="button"
                onClick={() => setResetOpen(false)}
                className="p-2 rounded-full hover:bg-sand text-charcoal transition-colors"
                aria-label="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {resetError && (
              <div className="mb-4 p-3 rounded-2xl bg-terracotta/10 border border-terracotta/30 text-sm text-burgundy">
                {resetError}
              </div>
            )}
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="block text-xs text-terracotta font-semibold mb-1">
                  Nova senha (mínimo 6 caracteres)
                </label>
                <input
                  type="password"
                  value={resetPassword}
                  onChange={(e) => setResetPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-sand-deep bg-silk text-sm focus:border-terracotta focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setResetOpen(false)}
                  className="px-4 py-2 rounded-xl border border-sand-deep text-sm text-charcoal hover:bg-sand transition-colors disabled:opacity-50 disabled:pointer-events-none"
                  disabled={resetLoading}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-terracotta text-silk text-sm font-semibold hover:bg-burgundy transition-colors disabled:opacity-50 disabled:pointer-events-none"
                  disabled={resetLoading || resetPassword.length < 6}
                >
                  {resetLoading ? 'Redefinindo…' : 'Redefinir senha'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Confirmação de exclusão */}
      {deleteConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setDeleteConfirmOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-sand-deep">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-serif text-2xl text-burgundy">Remover Cliente</h3>
              <button
                type="button"
                onClick={() => setDeleteConfirmOpen(false)}
                className="p-2 rounded-full hover:bg-sand text-charcoal transition-colors"
                aria-label="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-charcoal mb-6">
              Tem certeza que deseja remover o cliente <strong>"{selectedCustomer?.name}"</strong>?
              Esta ação não pode ser desfeita. Endereços vinculados serão excluídos.
            </p>
            {deleteError && (
              <div className="mb-4 p-3 rounded-2xl bg-terracotta/10 border border-terracotta/30 text-sm text-burgundy">
                {deleteError}
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmOpen(false)}
                className="px-4 py-2 rounded-xl border border-sand-deep text-sm text-charcoal hover:bg-sand transition-colors disabled:opacity-50 disabled:pointer-events-none"
                disabled={deleteLoading}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleDeleteCustomer}
                className="px-4 py-2 rounded-xl bg-terracotta text-silk text-sm font-semibold hover:bg-burgundy transition-colors disabled:opacity-50 disabled:pointer-events-none"
                disabled={deleteLoading}
              >
                {deleteLoading ? 'Excluindo…' : 'Confirmar exclusão'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
