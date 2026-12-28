import React, { useEffect, useState } from 'react';
import {
  ImagePlus,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../../services/api';
import {
  Brand,
  Category,
  Intensity,
  OlfactoryFamily,
  Product,
} from '../../types';
import { formatBRL, toNumber } from '../../utils/format';

const OLFACTORY_FAMILIES: OlfactoryFamily[] = ['FLORAL', 'AMADEIRADO', 'ORIENTAL', 'FRUTAL'];
const INTENSITIES: Intensity[] = ['SUAVE', 'MODERADA', 'MARCANTE'];

const familyLabel = (f: OlfactoryFamily) => {
  switch (f) {
    case 'FLORAL':
      return 'Floral';
    case 'AMADEIRADO':
      return 'Amadeirado';
    case 'ORIENTAL':
      return 'Oriental';
    case 'FRUTAL':
      return 'Frutal';
  }
};

const intensityLabel = (i: Intensity) => {
  switch (i) {
    case 'SUAVE':
      return 'Suave';
    case 'MODERADA':
      return 'Moderada';
    case 'MARCANTE':
      return 'Marcante';
  }
};

interface ImageDraft {
  url: string;
  altText: string;
  isMain: boolean;
}

interface VariantDraft {
  label: string;
  priceOverride: string;
  sku: string;
  stockQuantity: number;
}

interface ProductFormState {
  name: string;
  slug: string;
  brandId: string;
  categoryId: string;
  basePrice: string;
  promoPrice: string;
  olfactoryFamily: OlfactoryFamily;
  intensity: Intensity;
  topNotes: string;
  heartNotes: string;
  baseNotes: string;
  description: string;
  details: string;
  isFeatured: boolean;
  active: boolean;
  images: ImageDraft[];
  variants: VariantDraft[];
}

const emptyForm = (defaultBrandId = '', defaultCatId = ''): ProductFormState => ({
  name: '',
  slug: '',
  brandId: defaultBrandId,
  categoryId: defaultCatId,
  basePrice: '',
  promoPrice: '',
  olfactoryFamily: 'FLORAL',
  intensity: 'SUAVE',
  topNotes: '',
  heartNotes: '',
  baseNotes: '',
  description: '',
  details: '',
  isFeatured: false,
  active: true,
  images: [{ url: '', altText: '', isMain: true }],
  variants: [{ label: '50ml', priceOverride: '', sku: '', stockQuantity: 5 }],
});

export const AdminProductsTab: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductFormState>(emptyForm());
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [prods, cats, br] = await Promise.all([
        api.getAllProductsAdmin(),
        api.getCategories(),
        api.getBrands(),
      ]);
      setProducts(prods.items);
      setCategories(cats);
      setBrands(br);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar produtos.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreateModal = () => {
    setEditingProductId(null);
    setForm(emptyForm(brands[0]?.id || '', categories[0]?.id || ''));
    setModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProductId(product.id);
    setForm({
      name: product.name,
      slug: product.slug,
      brandId: product.brandId,
      categoryId: product.categoryId,
      basePrice: String(toNumber(product.basePrice)),
      promoPrice: product.promoPrice ? String(toNumber(product.promoPrice)) : '',
      olfactoryFamily: product.olfactoryFamily,
      intensity: product.intensity,
      topNotes: product.topNotes || '',
      heartNotes: product.heartNotes || '',
      baseNotes: product.baseNotes || '',
      description: product.description,
      details: product.details || '',
      isFeatured: product.isFeatured,
      active: product.active,
      images:
        product.images.length > 0
          ? product.images.map((img) => ({
              url: img.url,
              altText: img.altText || '',
              isMain: img.isMain,
            }))
          : [{ url: '', altText: '', isMain: true }],
      variants:
        product.variants.length > 0
          ? product.variants.map((v) => ({
              label: v.label,
              priceOverride: v.priceOverride != null ? String(toNumber(v.priceOverride)) : '',
              sku: v.sku,
              stockQuantity: v.stockQuantity,
            }))
          : [{ label: '50ml', priceOverride: '', sku: '', stockQuantity: 0 }],
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      const validImages = form.images
        .filter((img) => img.url.trim())
        .map((img, idx) => ({
          url: img.url.trim(),
          altText: img.altText.trim() || form.name.trim(),
          isMain: img.isMain || idx === 0,
          sortOrder: idx,
        }));

      const validVariants = form.variants
        .filter((v) => v.label.trim() && v.sku.trim())
        .map((v) => ({
          label: v.label.trim(),
          priceOverride: v.priceOverride.trim()
            ? Number(v.priceOverride)
            : null,
          sku: v.sku.trim().toUpperCase(),
          stockQuantity: Math.max(0, Number(v.stockQuantity) || 0),
        }));

      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim() || undefined,
        brandId: form.brandId,
        categoryId: form.categoryId,
        basePrice: Number(form.basePrice),
        promoPrice: form.promoPrice.trim() ? Number(form.promoPrice) : null,
        olfactoryFamily: form.olfactoryFamily,
        intensity: form.intensity,
        topNotes: form.topNotes.trim() || null,
        heartNotes: form.heartNotes.trim() || null,
        baseNotes: form.baseNotes.trim() || null,
        description: form.description.trim(),
        details: form.details.trim() || null,
        isFeatured: form.isFeatured,
        active: form.active,
        images: validImages,
        variants: validVariants,
      };

      if (editingProductId) {
        await api.updateProduct(editingProductId, payload);
      } else {
        await api.createProduct(payload);
      }

      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar produto.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product: Product) => {
    if (!window.confirm(`Deseja realmente excluir "${product.name}"?`)) return;
    setError('');
    try {
      await api.deleteProduct(product.id);
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível excluir (verifique se há pedidos vinculados).'
      );
    }
  };

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.brand?.name.toLowerCase().includes(search.toLowerCase()) ||
      p.category?.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-[10px] uppercase tracking-[0.22em] text-terracotta font-semibold">
            Catálogo & Estoque
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl text-burgundy">
            Produtos & Variantes
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrar produtos..."
              className="pl-10 pr-4 py-2 rounded-full bg-white border border-sand-deep text-xs focus:outline-none focus:border-terracotta w-48 sm:w-56"
            />
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-burgundy text-silk hover:bg-terracotta text-xs font-semibold uppercase tracking-[0.14em] transition-colors shadow-soft"
          >
            <Plus className="w-4 h-4" /> Novo Produto
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-terracotta/10 border border-terracotta/30 text-sm text-burgundy">
          {error}
        </div>
      )}

      {/* Products Table */}
      <div className="rounded-3xl bg-white border border-sand-deep shadow-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-sand-deep text-[10px] uppercase tracking-[0.18em] text-muted bg-sand/40">
                <th className="py-3.5 px-6">Produto</th>
                <th className="py-3.5 px-4">Marca</th>
                <th className="py-3.5 px-4">Categoria</th>
                <th className="py-3.5 px-4">Família / Intensidade</th>
                <th className="py-3.5 px-4">Preço</th>
                <th className="py-3.5 px-4">Variantes / Estoque</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-6 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-muted text-xs">
                    Carregando catálogo...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-muted text-xs">
                    Nenhum produto encontrado.
                  </td>
                </tr>
              ) : (
                filtered.map((prod) => {
                  const mainImg =
                    prod.images.find((i) => i.isMain)?.url || prod.images[0]?.url;
                  const totalStock = prod.variants.reduce(
                    (sum, v) => sum + v.stockQuantity,
                    0
                  );
                  return (
                    <tr key={prod.id} className="hover:bg-sand/20 transition-colors">
                      <td className="py-3.5 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-14 rounded-lg overflow-hidden bg-sand shrink-0">
                            {mainImg && (
                              <img
                                src={mainImg}
                                alt={prod.name}
                                className="w-full h-full object-cover"
                              />
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <p className="font-serif text-lg text-burgundy leading-tight">
                                {prod.name}
                              </p>
                              {prod.isFeatured && (
                                <Star
                                  className="w-3.5 h-3.5 text-champagne fill-champagne shrink-0"
                                />
                              )}
                            </div>
                            <p className="text-[11px] text-muted">{prod.slug}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-charcoal">
                        {prod.brand?.name || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-charcoal">
                        {prod.category?.name || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        <div className="flex flex-col gap-0.5">
                          <span className="text-charcoal/85">
                            {familyLabel(prod.olfactoryFamily)}
                          </span>
                          <span className="text-muted">{intensityLabel(prod.intensity)}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-serif text-base font-semibold text-burgundy">
                          {formatBRL(prod.promoPrice ?? prod.basePrice)}
                        </p>
                        {prod.promoPrice && (
                          <p className="text-[11px] text-muted line-through">
                            {formatBRL(prod.basePrice)}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        <span className="font-medium text-charcoal">
                          {prod.variants.length} var.
                        </span>
                        <span className="text-muted"> · </span>
                        <span className={totalStock <= 3 ? 'text-terracotta font-semibold' : 'text-muted'}>
                          {totalStock} un.
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-[0.12em] ${
                            prod.active
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-sand-deep text-muted'
                          }`}
                        >
                          {prod.active ? 'Ativo' : 'Oculto'}
                        </span>
                      </td>
                      <td className="py-3.5 px-6">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(prod)}
                            className="p-2 rounded-full border border-sand-deep hover:border-burgundy text-burgundy transition-colors"
                            title="Editar produto"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(prod)}
                            className="p-2 rounded-full border border-sand-deep hover:border-terracotta text-terracotta transition-colors"
                            title="Excluir produto"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-burgundy-deep/60 backdrop-blur-sm"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-silk w-full max-w-5xl max-h-[90vh] overflow-y-auto rounded-3xl shadow-editorial border border-sand-deep"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-sand/90 backdrop-blur-md px-6 py-4 border-b border-sand-deep flex items-center justify-between">
              <h3 className="font-serif text-2xl text-burgundy">
                {editingProductId ? 'Editar Produto & Variantes' : 'Novo Produto'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-full hover:bg-sand-deep/60"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-6">
              {/* Basic Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2">
                  <label className="block text-[10px] uppercase tracking-[0.16em] text-burgundy font-semibold mb-1">
                    Nome do produto *
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-full bg-white border border-sand-deep text-xs focus:outline-none focus:border-terracotta"
                  />
                </div>
                <div className="lg:col-span-2">
                  <label className="block text-[10px] uppercase tracking-[0.16em] text-burgundy font-semibold mb-1">
                    Slug *
                  </label>
                  <input
                    required
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-full bg-white border border-sand-deep text-xs focus:outline-none focus:border-terracotta"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.16em] text-burgundy font-semibold mb-1">
                    Marca *
                  </label>
                  <select
                    required
                    value={form.brandId}
                    onChange={(e) => setForm({ ...form, brandId: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-full bg-white border border-sand-deep text-xs focus:outline-none focus:border-terracotta"
                  >
                    {brands.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.16em] text-burgundy font-semibold mb-1">
                    Categoria *
                  </label>
                  <select
                    required
                    value={form.categoryId}
                    onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-full bg-white border border-sand-deep text-xs focus:outline-none focus:border-terracotta"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.16em] text-burgundy font-semibold mb-1">
                    Preço base (R$) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={form.basePrice}
                    onChange={(e) => setForm({ ...form, basePrice: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-full bg-white border border-sand-deep text-xs focus:outline-none focus:border-terracotta"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.16em] text-burgundy font-semibold mb-1">
                    Preço promocional (opcional)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.promoPrice}
                    onChange={(e) => setForm({ ...form, promoPrice: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-full bg-white border border-sand-deep text-xs focus:outline-none focus:border-terracotta"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.16em] text-burgundy font-semibold mb-1">
                    Família Olfativa *
                  </label>
                  <select
                    value={form.olfactoryFamily}
                    onChange={(e) =>
                      setForm({ ...form, olfactoryFamily: e.target.value as OlfactoryFamily })
                    }
                    className="w-full px-4 py-2.5 rounded-full bg-white border border-sand-deep text-xs focus:outline-none focus:border-terracotta"
                  >
                    {OLFACTORY_FAMILIES.map((fam) => (
                      <option key={fam} value={fam}>
                        {familyLabel(fam)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.16em] text-burgundy font-semibold mb-1">
                    Intensidade *
                  </label>
                  <select
                    value={form.intensity}
                    onChange={(e) =>
                      setForm({ ...form, intensity: e.target.value as Intensity })
                    }
                    className="w-full px-4 py-2.5 rounded-full bg-white border border-sand-deep text-xs focus:outline-none focus:border-terracotta"
                  >
                    {INTENSITIES.map((int) => (
                      <option key={int} value={int}>
                        {intensityLabel(int)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.16em] text-burgundy font-semibold mb-1">
                    Notas de Topo
                  </label>
                  <input
                    value={form.topNotes}
                    placeholder="Ex: Bergamota, Pêra"
                    onChange={(e) => setForm({ ...form, topNotes: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-full bg-white border border-sand-deep text-xs focus:outline-none focus:border-terracotta"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.16em] text-burgundy font-semibold mb-1">
                    Notas de Coração
                  </label>
                  <input
                    value={form.heartNotes}
                    placeholder="Ex: Jasmim, Rosa"
                    onChange={(e) => setForm({ ...form, heartNotes: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-full bg-white border border-sand-deep text-xs focus:outline-none focus:border-terracotta"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.16em] text-burgundy font-semibold mb-1">
                    Notas de Fundo
                  </label>
                  <input
                    value={form.baseNotes}
                    placeholder="Ex: Sândalo, Baunilha"
                    onChange={(e) => setForm({ ...form, baseNotes: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-full bg-white border border-sand-deep text-xs focus:outline-none focus:border-terracotta"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-[0.16em] text-burgundy font-semibold mb-1">
                  Descrição editorial *
                </label>
                <textarea
                  required
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-2xl bg-white border border-sand-deep text-xs focus:outline-none focus:border-terracotta"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-[0.16em] text-burgundy font-semibold mb-1">
                  Detalhes do produto
                </label>
                <input
                  value={form.details}
                  placeholder="Ex: Concentração Eau de Parfum, frasco de vidro..."
                  onChange={(e) => setForm({ ...form, details: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-full bg-white border border-sand-deep text-xs focus:outline-none focus:border-terracotta"
                />
              </div>

              <div className="flex flex-wrap gap-6 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                    className="accent-burgundy w-4 h-4"
                  />
                  <span>Exibir em Destaques</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.active}
                    onChange={(e) => setForm({ ...form, active: e.target.checked })}
                    className="accent-burgundy w-4 h-4"
                  />
                  <span>Produto ativo na loja</span>
                </label>
              </div>

              {/* Images Manager */}
              <div className="space-y-3 pt-2 border-t border-sand-deep">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs uppercase tracking-[0.16em] text-burgundy font-semibold flex items-center gap-1.5">
                    <ImagePlus className="w-4 h-4 text-terracotta" /> Fotos (Links)
                  </h4>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        images: [...form.images, { url: '', altText: '', isMain: false }],
                      })
                    }
                    className="text-xs text-terracotta hover:underline"
                  >
                    + Adicionar foto
                  </button>
                </div>

                {form.images.map((img, idx) => (
                  <div key={idx} className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                    <input
                      type="url"
                      placeholder="https://images.unsplash.com/..."
                      value={img.url}
                      onChange={(e) => {
                        const next = [...form.images];
                        next[idx] = { ...next[idx], url: e.target.value };
                        setForm({ ...form, images: next });
                      }}
                      className="flex-1 min-w-[200px] px-3.5 py-2 rounded-full bg-white border border-sand-deep text-xs"
                    />
                    <label className="inline-flex items-center gap-1 text-[11px] text-muted shrink-0">
                      <input
                        type="radio"
                        name="mainImage"
                        checked={img.isMain}
                        onChange={() => {
                          setForm({
                            ...form,
                            images: form.images.map((item, i) => ({
                              ...item,
                              isMain: i === idx,
                            })),
                          });
                        }}
                        className="accent-burgundy"
                      />
                      Capa
                    </label>
                    {form.images.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            images: form.images.filter((_, i) => i !== idx),
                          })
                        }
                        className="p-1.5 text-terracotta hover:bg-sand rounded-full"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Variants Grid */}
              <div className="space-y-3 pt-2 border-t border-sand-deep">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs uppercase tracking-[0.16em] text-burgundy font-semibold">
                    Variantes (Volume, SKU e Estoque)
                  </h4>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        variants: [
                          ...form.variants,
                          {
                            label: '100ml',
                            priceOverride: '',
                            sku: '',
                            stockQuantity: 5,
                          },
                        ],
                      })
                    }
                    className="text-xs text-terracotta hover:underline"
                  >
                    + Adicionar variante
                  </button>
                </div>

                <div className="space-y-2">
                  {form.variants.map((v, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-2 sm:grid-cols-12 gap-2 items-center bg-sand/50 p-2.5 rounded-2xl"
                    >
                      <input
                        placeholder="Volume (ex: 50ml / Refil)"
                        value={v.label}
                        onChange={(e) => {
                          const next = [...form.variants];
                          next[idx] = { ...next[idx], label: e.target.value };
                          setForm({ ...form, variants: next });
                        }}
                        className="sm:col-span-3 px-3 py-1.5 rounded-full bg-white border border-sand-deep text-xs"
                      />
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="Sobrepreço (R$)"
                        value={v.priceOverride}
                        onChange={(e) => {
                          const next = [...form.variants];
                          next[idx] = { ...next[idx], priceOverride: e.target.value };
                          setForm({ ...form, variants: next });
                        }}
                        className="sm:col-span-3 px-3 py-1.5 rounded-full bg-white border border-sand-deep text-xs"
                      />
                      <input
                        placeholder="SKU único"
                        value={v.sku}
                        onChange={(e) => {
                          const next = [...form.variants];
                          next[idx] = { ...next[idx], sku: e.target.value };
                          setForm({ ...form, variants: next });
                        }}
                        className="sm:col-span-3 px-3 py-1.5 rounded-full bg-white border border-sand-deep text-xs font-mono uppercase"
                      />
                      <input
                        type="number"
                        min={0}
                        placeholder="Qtd"
                        value={v.stockQuantity}
                        onChange={(e) => {
                          const next = [...form.variants];
                          next[idx] = {
                            ...next[idx],
                            stockQuantity: Number(e.target.value),
                          };
                          setForm({ ...form, variants: next });
                        }}
                        className="sm:col-span-2 px-3 py-1.5 rounded-full bg-white border border-sand-deep text-xs text-center"
                      />
                      <div className="sm:col-span-1 flex justify-end">
                        {form.variants.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setForm({
                                ...form,
                                variants: form.variants.filter((_, i) => i !== idx),
                              })
                            }
                            className="p-1.5 text-terracotta hover:bg-white rounded-full"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-sand-deep">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-6 py-2.5 rounded-full border border-sand-deep text-xs font-medium text-charcoal hover:bg-sand"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-7 py-2.5 rounded-full bg-burgundy text-silk hover:bg-terracotta text-xs font-semibold uppercase tracking-[0.16em] disabled:opacity-60"
                >
                  {saving ? 'Salvando...' : editingProductId ? 'Salvar alterações' : 'Criar produto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
