import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Instagram, Mail, MapPin, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

export const Footer: React.FC = () => {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail('');
  };

  return (
    <footer className="bg-burgundy text-silk mt-20">
      {/* Benefits bar */}
      <div className="border-b border-silk/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 md:grid-cols-3 gap-6 text-center md:text-left">
          <div className="flex items-center justify-center md:justify-start gap-3.5">
            <Truck className="w-5 h-5 text-champagne shrink-0" strokeWidth={1.5} />
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-champagne-light font-medium">
                Frete Grátis Brasil
              </p>
              <p className="text-xs text-silk/70 mt-0.5">Em pedidos acima de R$ 299,00</p>
            </div>
          </div>
          <div className="flex items-center justify-center md:justify-start gap-3.5">
            <Sparkles className="w-5 h-5 text-champagne shrink-0" strokeWidth={1.5} />
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-champagne-light font-medium">
                Curadoria Editorial
              </p>
              <p className="text-xs text-silk/70 mt-0.5">Perfumaria e cosméticos multimarcas</p>
            </div>
          </div>
          <div className="flex items-center justify-center md:justify-start gap-3.5">
            <ShieldCheck className="w-5 h-5 text-champagne shrink-0" strokeWidth={1.5} />
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-champagne-light font-medium">
                Compra Segura
              </p>
              <p className="text-xs text-silk/70 mt-0.5">Pix instantâneo e até 6x sem juros</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main footer */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        <div className="space-y-4">
          <BrandLogo variant="light" size="md" />
          <p className="text-sm text-silk/75 leading-relaxed max-w-xs">
            Perfumaria e cosméticos multimarcas (Natura, O Boticário, Avon e Eudora) criados para
            celebrar a beleza com leveza, presença e sofisticação atemporal.
          </p>
          <div className="flex items-center gap-3 pt-1">
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noreferrer"
              className="w-9 h-9 rounded-full border border-silk/20 flex items-center justify-center text-champagne-light hover:bg-champagne hover:text-burgundy hover:border-champagne transition-colors"
              aria-label="Instagram"
            >
              <Instagram className="w-4 h-4" />
            </a>
            <a
              href="mailto:contato@edclaudiaribeiro.com.br"
              className="w-9 h-9 rounded-full border border-silk/20 flex items-center justify-center text-champagne-light hover:bg-champagne hover:text-burgundy hover:border-champagne transition-colors"
              aria-label="E-mail"
            >
              <Mail className="w-4 h-4" />
            </a>
          </div>
        </div>

        <div>
          <h3 className="font-serif text-xl text-champagne-light mb-4">Categorias</h3>
          <ul className="space-y-2.5 text-sm text-silk/75">
            <li><Link to="/produtos?category=perfumaria-feminina" className="hover:text-champagne transition-colors">Perfumaria Feminina</Link></li>
            <li><Link to="/produtos?category=perfumaria-masculina" className="hover:text-champagne transition-colors">Perfumaria Masculina</Link></li>
            <li><Link to="/produtos?category=corpo-e-banho" className="hover:text-champagne transition-colors">Corpo & Banho</Link></li>
            <li><Link to="/produtos?category=maquiagem" className="hover:text-champagne transition-colors">Maquiagem</Link></li>
            <li><Link to="/produtos?category=kits-e-presentes" className="hover:text-champagne transition-colors">Kits & Presentes</Link></li>
            <li><Link to="/produtos" className="hover:text-champagne transition-colors">Ver tudo</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="font-serif text-xl text-champagne-light mb-4">Cliente</h3>
          <ul className="space-y-2.5 text-sm text-silk/75">
            <li><Link to="/minha-conta" className="hover:text-champagne transition-colors">Minha Conta & Pedidos</Link></li>
            <li><Link to="/login" className="hover:text-champagne transition-colors">Entrar / Criar Conta</Link></li>
            <li className="flex items-center gap-2 text-silk/65">
              <MapPin className="w-3.5 h-3.5 text-champagne shrink-0" />
              Envio para todo o Brasil
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-serif text-xl text-champagne-light mb-3">Clube ER</h3>
          <p className="text-xs text-silk/75 leading-relaxed mb-4">
            Receba lançamentos exclusivos e acesso antecipado aos rituais cápsula.
          </p>
          {subscribed ? (
            <div className="flex items-center gap-2 text-xs text-champagne-light bg-silk/10 px-4 py-3 rounded-full">
              <Check className="w-4 h-4" /> Bem-vinda ao Clube ER!
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-2.5">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Seu melhor e-mail"
                className="w-full px-4 py-2.5 rounded-full bg-silk/10 border border-silk/20 text-sm text-silk placeholder:text-silk/50 focus:outline-none focus:border-champagne transition-colors"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-full bg-champagne text-burgundy text-xs font-semibold uppercase tracking-[0.16em] hover:bg-champagne-light transition-colors"
              >
                Inscrever-se
              </button>
            </form>
          )}
        </div>
      </div>

      <div className="border-t border-silk/10 py-5 px-4 text-center text-[11px] tracking-[0.14em] uppercase text-silk/55">
        © {new Date().getFullYear()} ER — Edclaudia Ribeiro. Todos os direitos reservados.
      </div>
    </footer>
  );
};
