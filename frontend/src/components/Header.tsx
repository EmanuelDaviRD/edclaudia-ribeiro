import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, Search, ShoppingBag, User as UserIcon, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { BrandLogo } from './BrandLogo';

const navLinks = [
  { label: 'Novidades', to: '/produtos?sort=newest' },
  { label: 'Perfumaria Feminina', to: '/produtos?category=perfumaria-feminina' },
  { label: 'Perfumaria Masculina', to: '/produtos?category=perfumaria-masculina' },
  { label: 'Corpo & Banho', to: '/produtos?category=corpo-e-banho' },
  { label: 'Maquiagem', to: '/produtos?category=maquiagem' },
  { label: 'Kits & Presentes', to: '/produtos?category=kits-e-presentes' },
  { label: 'Monte seu Ritual', to: '/#monte-seu-ritual' },
];

export const Header: React.FC = () => {
  const { totalItems, openCart } = useCart();
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    setSearchOpen(false);
    setMobileMenuOpen(false);
    if (q) {
      navigate(`/produtos?search=${encodeURIComponent(q)}`);
    } else {
      navigate('/produtos');
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full">
      {/* Announcement Bar */}
      <div className="bg-burgundy text-silk text-[11px] tracking-[0.18em] uppercase py-2 px-4 text-center">
        <span className="text-champagne font-medium">Frete Grátis</span> acima de R$ 299
        <span className="mx-3 text-champagne/50 hidden sm:inline">•</span>
        <span className="hidden sm:inline">
          1ª compra com 10% OFF: <strong className="text-champagne-light font-semibold">BEMVINDA10</strong>
        </span>
      </div>

      {/* Main Nav */}
      <div className="bg-silk/95 backdrop-blur-md border-b border-sand-deep/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden p-2 -ml-2 text-charcoal hover:text-terracotta transition-colors"
            aria-label="Abrir menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          {/* Logo */}
          <BrandLogo variant="dark" size="md" />

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-7">
            {navLinks.map((link) => (
              <Link
                key={link.label}
                to={link.to}
                className="text-xs uppercase tracking-[0.16em] text-charcoal/85 hover:text-terracotta transition-colors relative py-1 after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-0 after:h-px after:bg-terracotta after:transition-all after:duration-300 hover:after:w-full"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            {user?.role === 'ADMIN' && (
              <Link
                to="/admin"
                className="hidden sm:inline-flex items-center px-3 py-1 rounded-full bg-burgundy text-champagne text-[10px] font-semibold uppercase tracking-[0.16em] hover:bg-terracotta hover:text-silk transition-colors"
              >
                Admin
              </Link>
            )}
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              className="p-2 text-charcoal hover:text-terracotta transition-colors"
              aria-label="Buscar produtos"
            >
              <Search className="w-[19px] h-[19px]" strokeWidth={1.6} />
            </button>

            <Link
              to={isAuthenticated ? '/minha-conta' : '/login'}
              className="flex items-center gap-2 p-2 text-charcoal hover:text-terracotta transition-colors"
              aria-label={isAuthenticated ? 'Minha conta' : 'Entrar'}
              title={isAuthenticated ? user?.name : 'Entrar / Cadastrar'}
            >
              <UserIcon className="w-[19px] h-[19px]" strokeWidth={1.6} />
              {isAuthenticated && (
                <span className="hidden xl:inline text-xs font-medium max-w-[90px] truncate">
                  {user?.name.split(' ')[0]}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={openCart}
              className="relative flex items-center gap-1.5 p-2 text-charcoal hover:text-terracotta transition-colors"
              aria-label="Abrir sacola de compras"
            >
              <ShoppingBag className="w-[19px] h-[19px]" strokeWidth={1.6} />
              {totalItems > 0 && (
                <span className="absolute top-0.5 right-0 min-w-[18px] h-[18px] px-1 rounded-full bg-terracotta text-silk text-[10px] font-semibold flex items-center justify-center shadow-sm">
                  {totalItems}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Search Drawer */}
        {searchOpen && (
          <div className="border-t border-sand-deep/60 bg-silk px-4 sm:px-6 lg:px-8 py-4 animate-fade-in">
            <form onSubmit={handleSearchSubmit} className="max-w-2xl mx-auto flex items-center gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-muted absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Busque por perfumes, hidratantes, body splash..."
                  className="w-full pl-11 pr-4 py-3 rounded-full bg-sand/70 border border-sand-deep text-sm text-charcoal placeholder:text-muted/80 focus:outline-none focus:border-terracotta transition-colors"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-3 rounded-full bg-burgundy text-silk text-xs uppercase tracking-[0.16em] hover:bg-terracotta transition-colors"
              >
                Buscar
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="p-2 text-muted hover:text-burgundy"
                aria-label="Fechar busca"
              >
                <X className="w-5 h-5" />
              </button>
            </form>
          </div>
        )}

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-sand-deep bg-silk px-6 py-5 space-y-4 animate-fade-in">
            <nav className="flex flex-col space-y-3">
              {navLinks.map((link) => (
                <Link
                  key={link.label}
                  to={link.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-sm uppercase tracking-[0.16em] text-charcoal hover:text-terracotta py-1 border-b border-sand/80"
                >
                  {link.label}
                </Link>
              ))}
              <Link
                to="/produtos"
                onClick={() => setMobileMenuOpen(false)}
                className="text-sm uppercase tracking-[0.16em] text-terracotta font-medium py-1"
              >
                Ver todo o catálogo
              </Link>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
};
