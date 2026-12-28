import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { api } from '../services/api';
import {
  Brand,
  Category,
  Intensity,
  OlfactoryFamily,
  Product,
} from '../types';
import { formatBRL, formatInstallments, getDiscountPercent, toNumber } from '../utils/format';

const OLFACTORY_FAMILIES: OlfactoryFamily[] = ['FLORAL', 'AMADEIRADO', 'ORIENTAL', 'FRUTAL'];
const INTENSITIES: Intensity[] = ['SUAVE', 'MODERADA', 'MARCANTE'];

export const CatalogPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const selectedCategory = searchParams.get('category') || '';
  const selectedBrand = searchParams.get('brand') || '';
  const selectedOlfactoryFamily = (searchParams.get('olfactoryFamily') || '') as OlfactoryFamily | '';
  const selectedIntensity = (searchParams.get('intensity') || '') as Intensity | '';
  const selectedSort = searchParams.get('sort') || 'newest';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const urlSearch = searchParams.get('search') || '';

  const [searchInput, setSearchInput] = useState(urlSearch);

  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  useEffect(() => {
    api.getCategories().then(setCategories).catch(() => {});
    api.getBrands().then(setBrands).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getProducts({
        category: selectedCategory || undefined,
        brand: selectedBrand || undefined,
        olfactoryFamily: selectedOlfactoryFamily || undefined,
        intensity: selectedIntensity || undefined,
        minPrice: minPrice || undefined,
        maxPrice: maxPrice || undefined,
        sort: selectedSort || 'newest',
        search: urlSearch || undefined,
        limit: 48,
      })
      .then((res) => {
        if (!active) return;
        setProducts(res.items);
        setTotal(res.pagination.total);
      })
      .catch(() => {
        if (!active) return;
        setProducts([]);
        setTotal(0);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [
    selectedCategory,
    selectedBrand,
    selectedOlfactoryFamily,
    selectedIntensity,
    selectedSort,
    minPrice,
    maxPrice,
    urlSearch,
  ]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
  };

  const clearFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const activeCategoryName = categories.find((c) => c.slug === selectedCategory)?.name;
  const activeBrandName = brands.find((b) => b.slug === selectedBrand)?.name;
  const hasAnyFilter = Boolean(
    selectedCategory ||
      selectedBrand ||
      selectedOlfactoryFamily ||
      selectedIntensity ||
      minPrice ||
      maxPrice ||
      urlSearch
  );

  const FilterPanel = (
    <div className="space-y-7">
      {/* Brands */}
      <div>
        <h3 className="text-[11px] uppercase tracking-[0.2em] text-burgundy font-semibold mb-3">
          Marca
        </h3>
        <div className="flex flex-col space-y-1.5">
          <button
            type="button"
            onClick={() => updateParam('brand', '')}
            className={`text-left text-sm py-1.5 px-3 rounded-full transition-colors ${
              !selectedBrand
                ? 'bg-burgundy text-silk font-medium'
                : 'text-charcoal/80 hover:bg-sand'
            }`}
          >
            Todas as marcas
          </button>
          {brands.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => updateParam('brand', b.slug)}
              className={`text-left text-sm py-1.5 px-3 rounded-full transition-colors flex items-center justify-between ${
                selectedBrand === b.slug
                  ? 'bg-burgundy text-silk font-medium'
                  : 'text-charcoal/80 hover:bg-sand'
              }`}
            >
              <span>{b.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Categories */}
      <div>
        <h3 className="text-[11px] uppercase tracking-[0.2em] text-burgundy font-semibold mb-3">
          Categoria
        </h3>
        <div className="flex flex-col space-y-1.5">
          <button
            type="button"
            onClick={() => updateParam('category', '')}
            className={`text-left text-sm py-1.5 px-3 rounded-full transition-colors ${
              !selectedCategory
                ? 'bg-burgundy text-silk font-medium'
                : 'text-charcoal/80 hover:bg-sand'
            }`}
          >
            Todas as categorias
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => updateParam('category', cat.slug)}
              className={`text-left text-sm py-1.5 px-3 rounded-full transition-colors flex items-center justify-between ${
                selectedCategory === cat.slug
                  ? 'bg-burgundy text-silk font-medium'
                  : 'text-charcoal/80 hover:bg-sand'
              }`}
            >
              <span>{cat.name}</span>
              {cat._count && (
                <span className={`text-[11px] ${selectedCategory === cat.slug ? 'text-champagne-light' : 'text-muted'}`}>
                  {cat._count.products}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Olfactory Family */}
      <div>
        <h3 className="text-[11px] uppercase tracking-[0.2em] text-burgundy font-semibold mb-3">
          Família Olfativa
        </h3>
        <div className="flex flex-wrap gap-2">
          {OLFACTORY_FAMILIES.map((fam) => {
            const label = fam
              .toLowerCase()
              .replace(/\b\w/g, (c) => c.toUpperCase());
            const active = selectedOlfactoryFamily === fam;
            return (
              <button
                key={fam}
                type="button"
                onClick={() => updateParam('olfactoryFamily', active ? '' : fam)}
                className={`min-w-[44px] h-10 px-3 rounded-full text-xs font-medium border transition-colors ${
                  active
                    ? 'bg-terracotta text-silk border-terracotta'
                    : 'bg-white/70 text-charcoal border-sand-deep hover:border-terracotta'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Intensity */}
      <div>
        <h3 className="text-[11px] uppercase tracking-[0.2em] text-burgundy font-semibold mb-3">
          Intensidade
        </h3>
        <div className="flex flex-wrap gap-2">
          {INTENSITIES.map((int) => {
            const label = int
              .toLowerCase()
              .replace(/\b\w/g, (c) => c.toUpperCase());
            const active = selectedIntensity === int;
            return (
              <button
                key={int}
                type="button"
                onClick={() => updateParam('intensity', active ? '' : int)}
                className={`min-w-[44px] h-10 px-3 rounded-full text-xs font-medium border transition-colors ${
                  active
                    ? 'bg-terracotta text-silk border-terracotta'
                    : 'bg-white/70 text-charcoal border-sand-deep hover:border-terracotta'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Price Range */}
      <div>
        <h3 className="text-[11px] uppercase tracking-[0.2em] text-burgundy font-semibold mb-3">
          Faixa de Preço (R$)
        </h3>
        <div className="grid grid-cols-2 gap-2.5">
          <input
            type="number"
            min="0"
            placeholder="Mín"
            value={minPrice}
            onChange={(e) => updateParam('minPrice', e.target.value)}
            className="w-full px-3.5 py-2 rounded-full bg-white border border-sand-deep text-xs text-charcoal focus:outline-none focus:border-terracotta"
          />
          <input
            type="number"
            min="0"
            placeholder="Máx"
            value={maxPrice}
            onChange={(e) => updateParam('maxPrice', e.target.value)}
            className="w-full px-3.5 py-2 rounded-full bg-white border border-sand-deep text-xs text-charcoal focus:outline-none focus:border-terracotta"
          />
        </div>
      </div>

      {hasAnyFilter && (
        <button
          type="button"
          onClick={clearFilters}
          className="w-full py-2.5 rounded-full border border-terracotta/40 text-terracotta hover:bg-terracotta hover:text-silk text-xs font-semibold uppercase tracking-[0.14em] transition-colors"
        >
          Limpar filtros
        </button>
      )}
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      {/* Header */}
      <div className="border-b border-sand-deep pb-8 mb-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <span className="text-[11px] uppercase tracking-[0.22em] text-terracotta font-semibold">
            Catálogo ER — Edclaudia Ribeiro
          </span>
          <h1 className="font-serif text-4xl sm:text-5xl text-burgundy mt-1">
            {activeCategoryName || activeBrandName || 'Toda a Coleção'}
          </h1>
          <p className="text-xs text-muted mt-2">
            {loading ? 'Buscando produtos...' : `${total} ${total === 1 ? 'produto encontrado' : 'produtos encontrados'}`}
          </p>
        </div>

        {/* Search + Sort */}
        <div className="flex flex-wrap items-center gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateParam('search', searchInput.trim());
            }}
            className="relative"
          >
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Buscar produto..."
              className="pl-10 pr-4 py-2.5 rounded-full bg-white border border-sand-deep text-xs text-charcoal placeholder:text-muted/75 focus:outline-none focus:border-terracotta w-48 sm:w-60"
            />
          </form>

          <select
            value={selectedSort}
            onChange={(e) => updateParam('sort', e.target.value)}
            className="px-4 py-2.5 rounded-full bg-white border border-sand-deep text-xs text-charcoal focus:outline-none focus:border-terracotta cursor-pointer"
          >
            <option value="newest">Mais recentes</option>
            <option value="price_asc">Menor preço</option>
            <option value="price_desc">Maior preço</option>
            <option value="name_asc">Ordem alfabética</option>
          </select>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-burgundy text-silk text-xs font-medium"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filtros
          </button>
        </div>
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">{FilterPanel}</aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-5 sm:gap-7">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="space-y-3 animate-pulse">
                  <div className="aspect-[3/4] rounded-2xl bg-sand" />
                  <div className="h-3 w-1/3 bg-sand rounded" />
                  <div className="h-5 w-3/4 bg-sand rounded" />
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="py-20 text-center bg-sand/40 rounded-3xl border border-sand-deep px-6">
              <h2 className="font-serif text-3xl text-burgundy mb-2">Nenhum produto encontrado</h2>
              <p className="text-sm text-muted mb-6">
                Tente ajustar os filtros ou buscar por outro termo.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="px-7 py-3 rounded-full bg-burgundy text-silk text-xs font-semibold uppercase tracking-[0.16em] hover:bg-terracotta transition-colors"
              >
                Limpar filtros
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-5 sm:gap-7">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex justify-end">
          <div
            className="fixed inset-0 bg-burgundy-deep/50"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative z-10 w-full max-w-xs bg-silk h-full p-6 overflow-y-auto shadow-editorial animate-slide-in-right">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-sand-deep">
              <h2 className="font-serif text-2xl text-burgundy">Filtros</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-1.5 rounded-full hover:bg-sand"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {FilterPanel}
          </div>
        </div>
      )}
    </div>
  );
};
