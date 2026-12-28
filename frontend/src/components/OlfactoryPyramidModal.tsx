import React from 'react';
import { X } from 'lucide-react';

interface OlfactoryPyramidModalProps {
  open: boolean;
  onClose: () => void;
  product?: {
    topNotes?: string | null;
    heartNotes?: string | null;
    baseNotes?: string | null;
    intensity?: string | null;
    olfactoryFamily?: string | null;
  } | null;
}

const LEVELS: Array<{
  key: 'top' | 'heart' | 'base';
  label: string;
  sublabel: string;
  y: number;
  color: string;
}> = [
  {
    key: 'top',
    label: 'Topo',
    sublabel: 'Saída · primeira impressão',
    y: 78,
    color: 'bg-terracotta',
  },
  {
    key: 'heart',
    label: 'Coração',
    sublabel: 'Corpo · personalidade da fragrância',
    y: 50,
    color: 'bg-burgundy',
  },
  {
    key: 'base',
    label: 'Fundo',
    sublabel: 'Rastro · fixação na pele',
    y: 22,
    color: 'bg-champagne',
  },
];

export const OlfactoryPyramidModal: React.FC<OlfactoryPyramidModalProps> = ({
  open,
  onClose,
  product,
}) => {
  if (!open) return null;

  const topNotes = product?.topNotes ? product.topNotes.split(',').map((s) => s.trim()) : [];
  const heartNotes = product?.heartNotes ? product.heartNotes.split(',').map((s) => s.trim()) : [];
  const baseNotes = product?.baseNotes ? product.baseNotes.split(',').map((s) => s.trim()) : [];

  const notesByLevel: Record<string, string[]> = {
    top: topNotes,
    heart: heartNotes,
    base: baseNotes,
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-burgundy-deep/60 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="olfactory-pyramid-title"
    >
      <div
        className="bg-silk w-full max-w-2xl rounded-3xl shadow-editorial overflow-hidden border border-sand-deep"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-sand/70 px-6 sm:px-8 py-5 flex items-center justify-between border-b border-sand-deep">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-burgundy text-champagne flex items-center justify-center">
              <span className="text-xl">🌸</span>
            </div>
            <div>
              <h2 id="olfactory-pyramid-title" className="font-serif text-2xl text-burgundy leading-none">
                Pirâmide Olfativa
              </h2>
              <p className="text-[11px] uppercase tracking-[0.18em] text-muted mt-1">
                Notas de saída, corpo e fundo
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-sand-deep/60 text-charcoal transition-colors"
            aria-label="Fechar pirâmide olfativa"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8 space-y-8">
          {/* Família e intensidade */}
          {product && (
            <div className="grid grid-cols-2 gap-4 bg-sand/50 rounded-2xl p-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-muted font-semibold mb-1">
                  Família Olfativa
                </p>
                <p className="text-sm font-serif text-charcoal capitalize">
                  {product.olfactoryFamily}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-muted font-semibold mb-1">
                  Intensidade
                </p>
                <p className="text-sm font-serif text-burgundy capitalize">
                  {product.intensity}
                </p>
              </div>
            </div>
          )}

          {/* Pirâmide visual */}
          <div className="relative h-64 sm:h-80 flex items-end justify-center gap-2 pb-10">
            {LEVELS.map((level) => {
              const notes = notesByLevel[level.key];
              const isActive = notes.length > 0;
              return (
                <div
                  key={level.key}
                  className="relative z-10 flex flex-col items-center"
                  style={{ height: `${level.y}%` }}
                >
                  <div
                    className={`w-12 h-12 rounded-full flex items-center justify-center text-xs font-bold shadow-lg border-2 transition-all duration-300 ${
                      isActive
                        ? level.color + ' text-silk scale-110'
                        : 'bg-silk/60 border-sand-deep text-muted'
                    }`}
                  >
                    {isActive ? <span className="w-6 h-6 rounded-full bg-silk/20" /> : level.label[0]}
                  </div>
                  <span className={`mt-2 text-[10px] font-semibold uppercase tracking-[0.16em] ${
                    isActive ? 'text-burgundy' : 'text-muted'
                  }`}>
                    {level.label}
                  </span>
                  {isActive && (
                    <span className="absolute -top-4 left-1/2 -translate-x-1/2 text-xs text-terracotta font-medium whitespace-nowrap">
                      {level.sublabel}
                    </span>
                  )}
                </div>
              );
            })}
            <div className="absolute bottom-0 left-0 right-0 h-px bg-sand-deep" />
          </div>

          {/* Notas por nível */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {LEVELS.map((level) => {
              const notes = notesByLevel[level.key];
              return (
                <div
                  key={level.key}
                  className="space-y-3 pt-2 border-t border-sand-deep/40"
                >
                  <h4 className="text-[11px] uppercase tracking-[0.16em] font-semibold flex items-center gap-1.5">
                    <span
                      className={`w-3 h-3 rounded-full ${level.color} shrink-0`}
                    />
                    {level.label}
                  </h4>
                  {notes.length > 0 ? (
                    <ul className="space-y-1 text-sm text-charcoal leading-relaxed">
                      {notes.map((note) => (
                        <li key={note} className="flex items-start gap-1.5">
                          <span className="text-[10px] text-terracotta">•</span>
                          {note}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-[11px] text-muted italic">Não informado</p>
                  )}
                </div>
              );
            })}
          </div>

          <p className="text-xs text-center text-muted italic">
            A pirâmide olfativa revela como a fragrância se revela ao longo do tempo na pele:
            primeiro as notas de topo, depois o coração e, por fim, o fundo que fixa o aroma.
          </p>
        </div>
      </div>
    </div>
  );
};
