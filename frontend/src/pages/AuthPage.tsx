import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Lock, Mail, Phone, User as UserIcon } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../contexts/AuthContext';

export const AuthPage: React.FC = () => {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/minha-conta';

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const formatPhone = (value: string): string => {
    const digits = value.replace(/\D/g, '');
    if (digits.length <= 2) return digits;
    if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
  };

  const isValidPhone = (value: string): boolean => {
    const digits = value.replace(/\D/g, '');
    if (!digits) return true; // opcional: vazio é permitido
    return digits.length === 10 || digits.length === 11;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setPhoneError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        if (phone && !isValidPhone(phone)) {
          setPhoneError('Informe um número válido com 10 ou 11 dígitos.');
          return;
        }
        await register({ name, email, password, phone: phone || undefined });
      }
      navigate(redirect);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao autenticar.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-[32px] overflow-hidden bg-white shadow-editorial border border-sand-deep">
        {/* Left Editorial Image */}
        <div className="hidden lg:block lg:col-span-5 relative bg-burgundy">
          <img
            src="/imagens/Gemini_Generated_Image_997531ef09b97d98.jpeg"
            alt="ER — Edclaudia Ribeiro Editorial"
            className="w-full h-full object-cover opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-burgundy via-burgundy/40 to-transparent" />
          <div className="absolute inset-x-8 bottom-10 text-silk space-y-3">
            <BrandLogo variant="light" size="sm" />
            <h2 className="font-serif text-3xl leading-snug">
              Seu espaço exclusivo de elegância e estilo.
            </h2>
            <p className="text-xs text-silk/80 leading-relaxed">
              Acompanhe pedidos, salve endereços e finalize suas compras com rapidez e segurança.
            </p>
          </div>
        </div>

        {/* Right Form */}
        <div className="lg:col-span-7 p-7 sm:p-12 lg:p-14 flex flex-col justify-center">
          <div className="max-w-md w-full mx-auto">
            {/* Tabs */}
            <div className="inline-flex p-1 rounded-full bg-sand mb-8">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`px-6 py-2 rounded-full text-xs font-semibold uppercase tracking-[0.14em] transition-all ${
                  mode === 'login' ? 'bg-burgundy text-silk shadow-sm' : 'text-charcoal/70 hover:text-burgundy'
                }`}
              >
                Entrar
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`px-6 py-2 rounded-full text-xs font-semibold uppercase tracking-[0.14em] transition-all ${
                  mode === 'register' ? 'bg-burgundy text-silk shadow-sm' : 'text-charcoal/70 hover:text-burgundy'
                }`}
              >
                Criar Conta
              </button>
            </div>

            <h1 className="font-serif text-4xl text-burgundy mb-2">
              {mode === 'login' ? 'Bem-vinda de volta' : 'Junte-se à Edclaudia Ribeiro'}
            </h1>
            <p className="text-sm text-muted mb-7">
              {mode === 'login'
                ? 'Entre com seus dados para acessar sua conta e pedidos.'
                : 'Crie sua conta em instantes e aproveite 10% OFF com o cupom BEMVINDA10.'}
            </p>

            {error && (
              <div className="mb-5 p-3.5 rounded-2xl bg-terracotta/10 border border-terracotta/30 text-xs text-burgundy">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.16em] text-burgundy font-semibold mb-1.5">
                    Nome completo
                  </label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-muted absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Maria Silva"
                      className="w-full pl-11 pr-4 py-3 rounded-full bg-silk border border-sand-deep text-sm focus:outline-none focus:border-terracotta"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-[11px] uppercase tracking-[0.16em] text-burgundy font-semibold mb-1.5">
                  E-mail
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-muted absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="voce@email.com"
                    className="w-full pl-11 pr-4 py-3 rounded-full bg-silk border border-sand-deep text-sm focus:outline-none focus:border-terracotta"
                  />
                </div>
              </div>

              {mode === 'register' && (
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.16em] text-burgundy font-semibold mb-1.5">
                    WhatsApp / Telefone (opcional)
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-muted absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={15}
                      value={phone}
                      onChange={(e) => {
                        setPhone(formatPhone(e.target.value));
                        setPhoneError('');
                      }}
                      placeholder="(11) 99999-9999"
                      className={`w-full pl-11 pr-4 py-3 rounded-full bg-silk border border-sand-deep text-sm focus:outline-none focus:border-terracotta ${
                        phoneError ? 'border-terracotta' : ''
                      }`}
                    />
                  </div>
                  {phoneError && (
                    <p className="text-xs text-burgundy mt-1 mb-3">{phoneError}</p>
                  )}
                </div>
              )}

              <div>
                <label className="block text-[11px] uppercase tracking-[0.16em] text-burgundy font-semibold mb-1.5">
                  Senha
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-muted absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className="w-full pl-11 pr-4 py-3 rounded-full bg-silk border border-sand-deep text-sm focus:outline-none focus:border-terracotta"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full mt-2 py-3.5 rounded-full bg-burgundy text-silk hover:bg-terracotta disabled:opacity-60 text-xs font-semibold uppercase tracking-[0.18em] flex items-center justify-center gap-2 transition-colors shadow-editorial"
              >
                {submitting
                  ? 'Aguarde...'
                  : mode === 'login'
                  ? 'Entrar na conta'
                  : 'Criar minha conta'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <p className="text-center text-xs text-muted mt-6">
              <Link to="/" className="hover:text-terracotta underline underline-offset-4">
                Continuar explorando a loja
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
