import React, { useEffect, useState } from 'react';
import {
  FolderKanban,
  Pencil,
  Plus,
  Sparkles,
  Tag,
  Trash2,
} from 'lucide-react';
import { api } from '../../services/api';
import { Brand, Category, Lookbook, Product } from '../../types';

interface HotspotDraft {
  productId: string;
  posX: number;
  posY: number;
}

export const AdminCategoriesLookbooksTab: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [lookbooks, setLookbooks] = useState<Lookbook[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Category Form
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catImageUrl, setCatImageUrl] = useState('');

  // Brand Form
  const [editingBrandId, setEditingBrandId] = useState<string | null>(null);
  const [brandName, setBrandName] = useState('');
  const [brandSlug, setBrandSlug] = useState('');

  // Lookbook Form
  const [editingLookId, setEditingLookId] = useState<string | null>(null);
  const [lookTitle, setLookTitle] = useState('');
  const [lookSubtitle, setLookSubtitle] = useState('');
  const [lookImageUrl, setLookImageUrl] = useState('');
  const [lookActive, setLookActive] = useState(true);
  const [hotspots, setHotspots] = useState<HotspotDraft[]>([]);
  const [selectedHotspotIdx, setSelectedHotspotIdx] = useState<number | null>(null);

  const loadAll = async () => {
    try {
      const [cats, brs, looks, prods] = await Promise.all([
        api.getCategories(),
        api.getBrands(),
        api.getAllLookbooksAdmin(),
        api.getAllProductsAdmin(),
      ]);
      setCategories(cats);
      setBrands(brs);
      setLookbooks(looks);
      setProducts(prods.items);
      if (looks[0] && !editingLookId && !lookTitle) {
        selectLookbookToEdit(looks[0]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar dados.');
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const flashSuccess = (msg: string) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(''), 2500);
  };

  /* ---------- Categories ---------- */

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const payload = {
        name: catName.trim(),
        imageUrl: catImageUrl.trim() || null,
      };
      if (editingCatId) {
        await api.updateCategory(editingCatId, payload);
        flashSuccess('Categoria atualizada!');
      } else {
        await api.createCategory(payload);
        flashSuccess('Categoria criada!');
      }
      setEditingCatId(null);
      setCatName('');
      setCatImageUrl('');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar categoria.');
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    if (!window.confirm(`Excluir categoria "${cat.name}"?`)) return;
    setError('');
    try {
      await api.deleteCategory(cat.id);
      await loadAll();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível excluir categoria com produtos vinculados.'
      );
    }
  };

  /* ---------- Brands ---------- */

  const handleSaveBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const payload = {
        name: brandName.trim(),
        slug: brandSlug.trim(),
      };
      if (editingBrandId) {
        await api.updateBrand(editingBrandId, payload);
        flashSuccess('Marca atualizada!');
      } else {
        await api.createBrand(payload);
        flashSuccess('Marca criada!');
      }
      setEditingBrandId(null);
      setBrandName('');
      setBrandSlug('');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar marca.');
    }
  };

  const handleDeleteBrand = async (brand: Brand) => {
    if (!window.confirm(`Excluir marca "${brand.name}"?`)) return;
    setError('');
    try {
      await api.deleteBrand(brand.id);
      await loadAll();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível excluir marca com produtos vinculados.'
      );
    }
  };

  /* ---------- Lookbooks (Ritual) ---------- */

  const selectLookbookToEdit = (lb: Lookbook) => {
    setEditingLookId(lb.id);
    setLookTitle(lb.title);
    setLookSubtitle(lb.subtitle || '');
    setLookImageUrl(lb.imageUrl);
    setLookActive(lb.active);
    setHotspots(
      lb.items.map((item) => ({
        productId: item.productId,
        posX: Math.round(item.posX),
        posY: Math.round(item.posY),
      }))
    );
    setSelectedHotspotIdx(lb.items.length > 0 ? 0 : null);
  };

  const startNewLookbook = () => {
    setEditingLookId(null);
    setLookTitle('');
    setLookSubtitle('');
    setLookImageUrl('');
    setLookActive(true);
    setHotspots([]);
    setSelectedHotspotIdx(null);
  };

  const handleImageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const posX = Math.max(0, Math.min(100, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
    const posY = Math.max(0, Math.min(100, Math.round(((e.clientY - rect.top) / rect.height) * 100)));

    if (selectedHotspotIdx !== null && hotspots[selectedHotspotIdx]) {
      setHotspots((prev) =>
        prev.map((h, idx) => (idx === selectedHotspotIdx ? { ...h, posX, posY } : h))
      );
    } else if (products.length > 0) {
      const nextIdx = hotspots.length;
      setHotspots((prev) => [...prev, { productId: products[0].id, posX, posY }]);
      setSelectedHotspotIdx(nextIdx);
    }
  };

  const handleSaveLookbook = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const payload = {
        title: lookTitle.trim(),
        subtitle: lookSubtitle.trim() || null,
        imageUrl: lookImageUrl.trim(),
        active: lookActive,
        items: hotspots,
      };
      if (editingLookId) {
        await api.updateLookbook(editingLookId, payload);
        flashSuccess('Ritual atualizado!');
      } else {
        await api.createLookbook(payload);
        flashSuccess('Ritual criado!');
      }
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar ritual.');
    }
  };

  return (
    <div className="space-y-10">
      {error && (
        <div className="p-4 rounded-2xl bg-terracotta/10 border border-terracotta/30 text-sm text-burgundy">
          {error}
        </div>
      )}
      {success && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
          {success}
        </div>
      )}

      {/* Categories Section */}
      <section className="p-6 sm:p-8 rounded-3xl bg-white border border-sand-deep shadow-soft space-y-6">
        <div className="flex items-center gap-2.5">
          <FolderKanban className="w-5 h-5 text-terracotta" />
          <h2 className="font-serif text-3xl text-burgundy">Categorias</h2>
        </div>

        <form onSubmit={handleSaveCategory} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <input
            required
            placeholder="Nome da categoria (ex: Perfumaria Feminina)"
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            className="sm:col-span-4 px-4 py-2.5 rounded-full bg-silk border border-sand-deep text-xs focus:outline-none focus:border-terracotta"
          />
          <input
            type="url"
            placeholder="URL da foto circular (opcional)"
            value={catImageUrl}
            onChange={(e) => setCatImageUrl(e.target.value)}
            className="sm:col-span-5 px-4 py-2.5 rounded-full bg-silk border border-sand-deep text-xs focus:outline-none focus:border-terracotta"
          />
          <div className="sm:col-span-3 flex gap-2">
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-full bg-burgundy text-silk hover:bg-terracotta text-xs font-semibold uppercase tracking-[0.14em] transition-colors"
            >
              {editingCatId ? 'Atualizar' : 'Adicionar'}
            </button>
            {editingCatId && (
              <button
                type="button"
                onClick={() => {
                  setEditingCatId(null);
                  setCatName('');
                  setCatImageUrl('');
                }}
                className="px-3 py-2.5 rounded-full border border-sand-deep text-xs"
              >
                Cancelar
              </button>
            )}
          </div>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-silk border border-sand-deep"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full overflow-hidden bg-sand shrink-0">
                  {cat.imageUrl && (
                    <img src={cat.imageUrl} alt={cat.name} className="w-full h-full object-cover" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="font-serif text-lg text-burgundy truncate leading-tight">
                    {cat.name}
                  </p>
                  <p className="text-[11px] text-muted">{cat.slug}</p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingCatId(cat.id);
                    setCatName(cat.name);
                    setCatImageUrl(cat.imageUrl || '');
                  }}
                  className="p-1.5 rounded-full hover:bg-sand text-burgundy"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteCategory(cat)}
                  className="p-1.5 rounded-full hover:bg-sand text-terracotta"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Brands Section */}
      <section className="p-6 sm:p-8 rounded-3xl bg-white border border-sand-deep shadow-soft space-y-6">
        <div className="flex items-center gap-2.5">
          <Tag className="w-5 h-5 text-terracotta" />
          <h2 className="font-serif text-3xl text-burgundy">Marcas</h2>
        </div>

        <form onSubmit={handleSaveBrand} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <input
            required
            placeholder="Nome da marca (ex: Natura)"
            value={brandName}
            onChange={(e) => setBrandName(e.target.value)}
            className="sm:col-span-4 px-4 py-2.5 rounded-full bg-silk border border-sand-deep text-xs focus:outline-none focus:border-terracotta"
          />
          <input
            placeholder="Slug (ex: natura)"
            value={brandSlug}
            onChange={(e) => setBrandSlug(e.target.value)}
            className="sm:col-span-5 px-4 py-2.5 rounded-full bg-silk border border-sand-deep text-xs focus:outline-none focus:border-terracotta"
          />
          <div className="sm:col-span-3 flex gap-2">
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-full bg-burgundy text-silk hover:bg-terracotta text-xs font-semibold uppercase tracking-[0.14em] transition-colors"
            >
              {editingBrandId ? 'Atualizar' : 'Adicionar'}
            </button>
            {editingBrandId && (
              <button
                type="button"
                onClick={() => {
                  setEditingBrandId(null);
                  setBrandName('');
                  setBrandSlug('');
                }}
                className="px-3 py-2.5 rounded-full border border-sand-deep text-xs"
              >
                Cancelar
              </button>
            )}
          </div>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {brands.map((brand) => (
            <div
              key={brand.id}
              className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-silk border border-sand-deep"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="min-w-0">
                  <p className="font-serif text-lg text-burgundy truncate leading-tight">
                    {brand.name}
                  </p>
                  <p className="text-[11px] text-muted">{brand.slug}</p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingBrandId(brand.id);
                    setBrandName(brand.name);
                    setBrandSlug(brand.slug);
                  }}
                  className="p-1.5 rounded-full hover:bg-sand text-burgundy"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteBrand(brand)}
                  className="p-1.5 rounded-full hover:bg-sand text-terracotta"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Lookbook Builder Section (Monte seu Ritual / Kit) */}
      <section className="p-6 sm:p-8 rounded-3xl bg-white border border-sand-deep shadow-soft space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-champagne" />
            <div>
              <h2 className="font-serif text-3xl text-burgundy leading-none">
                Monte seu Ritual / Kit
              </h2>
              <p className="text-xs text-muted mt-1">
                Selecione um ponto e clique na imagem para reposicionar (posX, posY).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {lookbooks.map((lb) => (
              <button
                key={lb.id}
                type="button"
                onClick={() => selectLookbookToEdit(lb)}
                className={`px-4 py-2 rounded-full text-xs font-medium border transition-colors ${
                  editingLookId === lb.id
                    ? 'bg-burgundy text-silk border-burgundy'
                    : 'bg-silk border-sand-deep text-charcoal hover:border-terracotta'
                }`}
              >
                {lb.title}
              </button>
            ))}
            <button
              type="button"
              onClick={startNewLookbook}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-full border border-terracotta/40 text-terracotta hover:bg-terracotta hover:text-silk text-xs font-semibold transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Novo Ritual
            </button>
          </div>
        </div>

        <form onSubmit={handleSaveLookbook} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Interactive Preview Image */}
          <div className="lg:col-span-6">
            <div
              onClick={handleImageClick}
              className="relative aspect-[4/5] rounded-2xl overflow-hidden bg-sand border-2 border-dashed border-champagne/60 cursor-crosshair select-none"
            >
              {lookImageUrl ? (
                <img
                  src={lookImageUrl}
                  alt={lookTitle || 'Preview Ritual'}
                  className="w-full h-full object-cover pointer-events-none"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-muted p-6 text-center">
                  Informe a URL da imagem ao lado para posicionar os pontos clicáveis.
                </div>
              )}

              {hotspots.map((h, idx) => {
                const isSel = idx === selectedHotspotIdx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedHotspotIdx(idx);
                    }}
                    style={{ left: `${h.posX}%`, top: `${h.posY}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shadow-lg border-2 transition-transform ${
                      isSel
                        ? 'bg-terracotta text-silk border-champagne-light scale-125'
                        : 'bg-silk text-burgundy border-burgundy hover:scale-110'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ritual Controls */}
          <div className="lg:col-span-6 space-y-4">
            <input
              required
              placeholder="Título do Ritual"
              value={lookTitle}
              onChange={(e) => setLookTitle(e.target.value)}
              className="w-full px-4 py-2.5 rounded-full bg-silk border border-sand-deep text-xs focus:outline-none focus:border-terracotta"
            />
            <input
              placeholder="Subtítulo editorial"
              value={lookSubtitle}
              onChange={(e) => setLookSubtitle(e.target.value)}
              className="w-full px-4 py-2.5 rounded-full bg-silk border border-sand-deep text-xs focus:outline-none focus:border-terracotta"
            />
            <input
              type="url"
              required
              placeholder="URL da foto principal do ritual"
              value={lookImageUrl}
              onChange={(e) => setLookImageUrl(e.target.value)}
              className="w-full px-4 py-2.5 rounded-full bg-silk border border-sand-deep text-xs focus:outline-none focus:border-terracotta"
            />
            <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={lookActive}
                onChange={(e) => setLookActive(e.target.checked)}
                className="accent-burgundy w-4 h-4"
              />
              <span>Ritual ativo na Home</span>
            </label>

            <div className="pt-3 border-t border-sand-deep space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-[11px] uppercase tracking-[0.16em] text-burgundy font-semibold">
                  Pontos Clicáveis ({hotspots.length})
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    if (products.length === 0) return;
                    const idx = hotspots.length;
                    setHotspots([...hotspots, { productId: products[0].id, posX: 50, posY: 50 }]);
                    setSelectedHotspotIdx(idx);
                  }}
                  className="text-xs text-terracotta hover:underline"
                >
                  + Adicionar ponto
                </button>
              </div>

              {hotspots.map((h, idx) => (
                <div
                  key={idx}
                  onClick={() => setSelectedHotspotIdx(idx)}
                  className={`p-3 rounded-2xl border flex flex-wrap items-center gap-2 cursor-pointer transition-colors ${
                    selectedHotspotIdx === idx
                      ? 'bg-sand border-terracotta'
                      : 'bg-silk border-sand-deep'
                  }`}
                >
                  <span className="w-6 h-6 rounded-full bg-burgundy text-silk text-[11px] font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <select
                    value={h.productId}
                    onChange={(e) => {
                      const next = [...hotspots];
                      next[idx] = { ...next[idx], productId: e.target.value };
                      setHotspots(next);
                    }}
                    className="flex-1 min-w-[150px] px-3 py-1.5 rounded-full bg-white border border-sand-deep text-xs"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <span className="text-[11px] font-mono text-muted">
                    X:{h.posX}% Y:{h.posY}%
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setHotspots((prev) => prev.filter((_, i) => i !== idx));
                      setSelectedHotspotIdx(null);
                    }}
                    className="p-1 text-terracotta hover:bg-white rounded-full"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}

              <button
                type="submit"
                className="w-full py-3 rounded-full bg-burgundy text-silk hover:bg-terracotta text-xs font-semibold uppercase tracking-[0.18em] transition-colors shadow-editorial"
              >
                {editingLookId ? 'Salvar Ritual' : 'Criar Ritual'}
              </button>
            </div>
          </div>
        </form>
      </section>
    </div>
  );
};
