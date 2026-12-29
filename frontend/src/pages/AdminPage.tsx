import React, { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  ArrowLeft,
  FolderKanban,
  LayoutDashboard,
  Lock,
  LogOut,
  Package,
  Shirt,
  Users,
  Key,
  X,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { AdminCategoriesLookbooksTab } from '../components/admin/AdminCategoriesLookbooksTab';
import { AdminCustomersTab } from '../components/admin/AdminCustomersTab';
import { AdminDashboardTab } from '../components/admin/AdminDashboardTab';
import { AdminOrdersTab } from '../components/admin/AdminOrdersTab';
import { AdminProductsTab } from '../components/admin/AdminProductsTab';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

type AdminTab = 'dashboard' | 'products' | 'catalog' | 'orders' | 'customers';

const TABS: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'products', label: 'Produtos & Variantes', icon: Shirt },
  { id: 'catalog', label: 'Categorias, Marcas & Ritual', icon: FolderKanban },
  { id: 'orders', label: 'Pedidos', icon: Package },
  { id: 'customers', label: 'Clientes', icon: Users },
];

export const AdminPage: React.FC = () => {
  const { user, loading, isAuthenticated, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');

  // Admin password recovery modal
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [recoveryLoading, setRecoveryLoading] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [recoveryNewPassword, setRecoveryNewPassword] = useState('');
  const [recoveryError, setRecoveryError] = useState('');
  const [recoverySuccess, setRecoverySuccess] = useState('');

  const handleRecoverySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryLoading(true);
    setRecoveryError('');
    setRecoverySuccess('');
    try {
      await api.adminResetPassword({
        email: recoveryEmail,
        recoveryCode,
        newPassword: recoveryNewPassword,
      });
      setRecoverySuccess('Senha redefinida com sucesso.');
      setRecoveryEmail('');
      setRecoveryCode('');
      setRecoveryNewPassword('');
    } catch (err) {
      setRecoveryError(err instanceof Error ? err.message : 'Erro ao redefinir senha.');
    } finally {
      setRecoveryLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-silk flex items-center justify-center text-sm text-muted">
        Verificando credenciais...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login?redirect=/admin" replace />;
  }

  if (user?.role !== 'ADMIN') {
    return (
      <div className="min-h-screen bg-silk flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-sand-deep shadow-editorial text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-terracotta/15 text-terracotta flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="font-serif text-3xl text-burgundy">Acesso Restrito</h1>
          <p className="text-sm text-muted leading-relaxed">
            Esta área é exclusiva para administradores da <strong>Edclaudia Ribeiro</strong>.
          </p>
          <div className="pt-2 flex flex-col gap-2.5">
            <Link
              to="/"
              className="py-3 rounded-full bg-burgundy text-silk hover:bg-terracotta text-xs font-semibold uppercase tracking-[0.16em] transition-colors"
            >
              Voltar para a Loja
            </Link>
            <button
              type="button"
              onClick={logout}
              className="py-2.5 rounded-full border border-sand-deep text-xs text-muted hover:text-burgundy"
            >
              Trocar de conta
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-silk flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 bg-burgundy text-silk flex flex-col justify-between shrink-0 lg:min-h-screen">
        <div className="p-6 space-y-8">
          <div className="space-y-1">
            <BrandLogo variant="light" size="sm" />
            <p className="text-[10px] uppercase tracking-[0.24em] text-champagne/80 pt-1">
              Painel Administrativo
            </p>
          </div>

          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto no-scrollbar">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-medium tracking-[0.04em] transition-all whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-champagne text-burgundy font-semibold shadow-sm'
                      : 'text-silk/80 hover:bg-silk/10 hover:text-silk'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-6 border-t border-silk/10 space-y-3 hidden lg:block">
          <div className="text-xs">
            <p className="text-champagne-light font-medium truncate">{user.name}</p>
            <p className="text-silk/55 text-[11px] truncate">{user.email}</p>
          </div>
          <div className="flex flex-col gap-2">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-xs text-silk/80 hover:text-champagne transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Ver vitrine
            </Link>
            <button
              type="button"
              onClick={() => setRecoveryOpen(true)}
              className="inline-flex items-center gap-2 text-xs text-silk/65 hover:text-champagne transition-colors"
            >
              <Key className="w-3.5 h-3.5" /> Recuperar senha (Admin)
            </button>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-2 text-xs text-silk/65 hover:text-terracotta transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" /> Sair
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 sm:p-8 lg:p-10 max-w-7xl w-full mx-auto">
        {activeTab === 'dashboard' && <AdminDashboardTab />}
        {activeTab === 'products' && <AdminProductsTab />}
        {activeTab === 'catalog' && <AdminCategoriesLookbooksTab />}
        {activeTab === 'orders' && <AdminOrdersTab />}
        {activeTab === 'customers' && <AdminCustomersTab />}
      </main>

      {/* Modal Recuperar senha do Admin */}
      {recoveryOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setRecoveryOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-sand-deep">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-serif text-2xl text-burgundy">Recuperar Senha do Admin</h3>
              <button
                type="button"
                onClick={() => setRecoveryOpen(false)}
                className="p-2 rounded-full hover:bg-sand text-charcoal transition-colors"
                aria-label="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {recoveryError && (
              <div className="mb-4 p-3 rounded-2xl bg-terracotta/10 border border-terracotta/30 text-sm text-burgundy">
                {recoveryError}
              </div>
            )}
            {recoverySuccess && (
              <div className="mb-4 p-3 rounded-2xl bg-terracotta/10 border border-terracotta/30 text-sm text-burgundy">
                {recoverySuccess}
              </div>
            )}
            <form onSubmit={handleRecoverySubmit} className="space-y-4">
              <div>
                <label className="block text-xs text-terracotta font-semibold mb-1">
                  E-mail do Administrador
                </label>
                <input
                  type="email"
                  value={recoveryEmail}
                  onChange={(e) => setRecoveryEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-sand-deep bg-silk text-sm focus:border-terracotta focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-terracotta font-semibold mb-1">
                  Código de Segurança
                </label>
                <input
                  type="text"
                  value={recoveryCode}
                  onChange={(e) => setRecoveryCode(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-sand-deep bg-silk text-sm focus:border-terracotta focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-terracotta font-semibold mb-1">
                  Nova Senha (mínimo 6 caracteres)
                </label>
                <input
                  type="password"
                  value={recoveryNewPassword}
                  onChange={(e) => setRecoveryNewPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-sand-deep bg-silk text-sm focus:border-terracotta focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setRecoveryOpen(false)}
                  className="px-4 py-2 rounded-xl border border-sand-deep text-sm text-charcoal hover:bg-sand transition-colors disabled:opacity-50 disabled:pointer-events-none"
                  disabled={recoveryLoading}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-terracotta text-silk text-sm font-semibold hover:bg-burgundy transition-colors disabled:opacity-50 disabled:pointer-events-none"
                  disabled={
                    recoveryLoading ||
                    !recoveryEmail ||
                    !recoveryCode ||
                    recoveryNewPassword.length < 6
                  }
                >
                  {recoveryLoading ? 'Redefinindo…' : 'Redefinir senha'}
                </button>
              </div>
              <p className="text-[10px] text-muted mt-4">
                O código de segurança é definido na variável de ambiente
                <code className="font-mono">ADMIN_RECOVERY_CODE</code> no servidor.
              </p>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
