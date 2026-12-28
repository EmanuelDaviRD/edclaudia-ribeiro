import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { ShopTheLook } from '../components/ShopTheLook';
import { api } from '../services/api';
import { Category, Lookbook, Product } from '../types';

export const HomePage: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [lookbook, setLookbook] = useState<Lookbook | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [cats, prods, looks] = await Promise.all([
          api.getCategories(),
          api.getProducts({ limit: 8, sort: 'newest' }),
          api.getLookbooks(),
        ]);
        if (!active) return;
        setCategories(cats);
        setProducts(prods.items);
        setLookbook(looks[0] || null);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Não foi possível carregar a coleção.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const featuredProducts = products.filter((p) => p.isFeatured);
  const displayProducts = featuredProducts.length >= 4 ? featuredProducts : products;

  return (
    <div className="overflow-x-hidden">
      {/* Asymmetric Editorial Hero */}
      <section className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-16 lg:pt-12 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center">
          {/* Left Copy Column */}
          <div className="lg:col-span-6 relative z-10 lg:pr-6 animate-fade-in">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-sand border border-champagne/40 text-burgundy text-[11px] font-semibold uppercase tracking-[0.2em] mb-6">
              <Sparkles className="w-3.5 h-3.5 text-champagne" />
              Nova Coleção · Outono / Inverno
            </span>

            <h1 className="font-serif text-5xl sm:text-6xl xl:text-[74px] leading-[0.98] text-burgundy font-medium tracking-[-0.02em]">
              Elegância em <span className="italic text-terracotta">fragrâncias</span> que
              atravessam estações.
            </h1>

            <p className="mt-6 text-sm sm:text-base text-muted leading-relaxed max-w-md">
              Perfumaria e cosméticos multimarcas (Natura, O Boticário, Avon e Eudora) pensados
              para celebrar a beleza com leveza, presença e sofisticação atemporal.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/produtos"
                className="inline-flex items-center gap-2.5 px-8 py-4 rounded-full bg-burgundy text-silk hover:bg-terracotta text-xs font-semibold uppercase tracking-[0.18em] transition-all duration-300 shadow-editorial"
              >
                Explorar Coleção
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#monte-seu-ritual"
                className="inline-flex items-center gap-2 px-7 py-4 rounded-full border border-burgundy/30 text-burgundy hover:border-terracolla hover:text-terracotta text-xs font-semibold uppercase tracking-[0.18em] transition-colors"
              >
                Monte seu Ritual
              </a>
            </div>

            <div className="mt-12 pt-6 border-t border-sand-deep grid grid-cols-3 gap-4 max-w-md">
              <div>
                <p className="font-serif text-2xl sm:text-3xl text-burgundy font-semibold">100%</p>
                <p className="text-[11px] uppercase tracking-[0.14em] text-muted mt-0.5">Curadoria própria</p>
              </div>
              <div>
                <p className="font-serif text-2xl sm:text-3xl text-burgundy font-semibold">6x</p>
                <p className="text-[11px] uppercase tracking-[0.14em] text-muted mt-0.5">Sem juros</p>
              </div>
              <div>
                <p className="font-serif text-2xl sm:text-3xl text-burgundy font-semibold">R$299</p>
                <p className="text-[11px] uppercase tracking-[0.14em] text-muted mt-0.5">Frete grátis</p>
              </div>
            </div>
          </div>

          {/* Right Asymmetric Image Composition */}
          <div className="lg:col-span-6 relative">
            <div className="relative ml-auto w-full sm:w-[88%] aspect-[3/4] rounded-[32px] overflow-hidden bg-sand shadow-editorial">
              <img
                src="/imagens/Gemini_Generated_Image_997531ef09b97d98.jpeg"
                alt="Editorial ER — Edclaudia Ribeiro"
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-burgundy/30 via-transparent to-transparent" />
            </div>

            {/* Overlapping secondary detail card */}
            <Link
              to="/produto/cuide-se-bem-flor-de-cerejeira"
              className="hidden sm:block absolute -left-4 bottom-10 w-44 md:w-52 bg-silk/95 backdrop-blur-md p-2.5 rounded-2xl shadow-editorial border border-champagne/35 hover:-translate-y-1.5 transition-transform duration-300"
            >
              <div className="aspect-[3/4] rounded-xl overflow-hidden bg-sand mb-2.5">
                <img
                  src="/imagens/Gemini_Generated_Image_997531ef09b97d98 (1).jpeg"
                  alt="Fragrância Ícone — Edclaudia Ribeiro"
                  className="w-full h-full object-cover"
                />
              </div>
              <p className="text-[9px] uppercase tracking-[0.2em] text-terracotta font-semibold">
                Fragrância Ícone
              </p>
              <p className="font-serif text-base text-burgundy leading-tight">
                Flor de Cerejeira
              </p>
            </Link>

            {/* Floating Monogram Stamp */}
            <div className="hidden md:flex absolute -top-5 -right-3 w-24 h-24 rounded-full bg-burgundy text-champagne border-2 border-champagne/60 flex-col items-center justify-center shadow-editorial rotate-12">
              <span className="font-serif text-3xl leading-none font-semibold tracking-tighter">
                ER
              </span>
              <span className="text-[8px] uppercase tracking-[0.22em] text-silk/85 mt-0.5">
                ER PERFUMARIA
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Circular Categories Carousel */}
      {categories.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-[11px] uppercase tracking-[0.22em] text-terracotta font-semibold">
                Explore por estilo
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl text-burgundy mt-1">
                Categorias
              </h2>
            </div>
            <Link
              to="/produtos"
              className="text-xs uppercase tracking-[0.16em] text-burgundy hover:text-terracotta inline-flex items-center gap-1.5"
            >
              Ver todas <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="flex gap-6 sm:gap-8 overflow-x-auto no-scrollbar pb-2">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/produtos?category=${cat.slug}`}
                className="group flex flex-col items-center gap-3 shrink-0 w-28 sm:w-32"
              >
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full p-1 border border-champagne/50 group-hover:border-terracotta transition-colors">
                  <div className="w-full h-full rounded-full overflow-hidden bg-sand">
                    <img
                      src={
                        cat.imageUrl ||
                        '/imagens/Gemini_Generated_Image_f1cd3260eaa5c5b1.jpeg'
                      }
                      alt={cat.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                  </div>
                </div>
                <span className="font-serif text-lg text-charcoal group-hover:text-terracotta transition-colors text-center leading-tight">
                  {cat.name}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured Products Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span className="text-[11px] uppercase tracking-[0.22em] text-terracotta font-semibold">
              Lançamentos Selecionados
            </span>
            <h2 className="font-serif text-4xl sm:text-5xl text-burgundy mt-1">
              Destaques da Temporada
            </h2>
          </div>
          <Link
            to="/produtos"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-burgundy border-b border-burgundy/40 pb-1 hover:text-terracotta hover:border-terracotta transition-colors self-start sm:self-auto"
          >
            Ver catálogo completo <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {error && (
          <div className="p-6 rounded-2xl bg-sand border border-terracotta/30 text-sm text-burgundy">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-7">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-3 animate-pulse">
                <div className="aspect-[3/4] rounded-2xl bg-sand" />
                <div className="h-3 w-1/3 bg-sand rounded" />
                <div className="h-5 w-3/4 bg-sand rounded" />
                <div className="h-4 w-1/2 bg-sand rounded" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-7">
            {displayProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Interactive Monte seu Ritual */}
      {lookbook && <ShopTheLook lookbook={lookbook} />}

      {/* Editorial Manifesto Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="relative rounded-[32px] overflow-hidden bg-burgundy text-silk px-8 py-14 sm:px-14 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5 relative z-10">
            <span className="text-[11px] uppercase tracking-[0.24em] text-champagne font-semibold">
              ER — Manifesto Edclaudia Ribeiro
            </span>
            <h2 className="font-serif text-4xl sm:text-5xl leading-[1.06] text-silk">
              Perfume-se com a confiança de criações feitas para <span className="italic text-champagne-light">durar e encantar</span>.
            </h2>
            <p className="text-sm text-silk/75 leading-relaxed max-w-xl">
              Cada fragrância é selecionada priorizando a pirâmide olfativa, a fixação e o acabamento refinado — do primeiro borrifo aos encontros inesquecíveis.
            </p>
            <div className="pt-2">
              <Link
                to="/produtos?category=perfumaria-feminina"
                className="inline-flex items-center gap-2.5 px-8 py-3.5 rounded-full bg-champagne text-burgundy hover:bg-champagne-light text-xs font-semibold uppercase tracking-[0.18em] transition-colors"
              >
                Descobrir Perfumaria <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <div className="w-full max-w-xs aspect-[3/4] rounded-2xl overflow-hidden border border-champagne/30 shadow-editorial">
              <img
                src="/imagens/Gemini_Generated_Image_997531ef09b97d98 (2).jpeg"
                alt="Coleção Manifesto Edclaudia Ribeiro"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
