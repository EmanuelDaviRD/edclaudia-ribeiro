import React from 'react';
import { Link } from 'react-router-dom';

interface BrandLogoProps {
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'dark',
  size = 'md',
  className = '',
}) => {
  const monogramColor = variant === 'light' ? 'text-champagne' : 'text-burgundy';
  const wordmarkColor = variant === 'light' ? 'text-silk/90' : 'text-charcoal';
  const lineColor = variant === 'light' ? 'bg-champagne/45' : 'bg-champagne/70';

  const sizeClasses = {
    sm: { mono: 'text-2xl', word: 'text-[9px] tracking-[0.32em]', gap: 'gap-2.5' },
    md: { mono: 'text-3xl', word: 'text-[10px] tracking-[0.36em]', gap: 'gap-3' },
    lg: { mono: 'text-5xl', word: 'text-xs tracking-[0.42em]', gap: 'gap-4' },
  }[size];

  return (
    <Link
      to="/"
      className={`inline-flex items-center group select-none ${sizeClasses.gap} ${className}`}
      aria-label="ER — Edclaudia Ribeiro — Página Inicial"
    >
      <span
        className={`font-serif font-semibold leading-none tracking-[-0.06em] transition-transform duration-300 group-hover:scale-105 ${monogramColor} ${sizeClasses.mono}`}
      >
        ER
      </span>
      <span className={`h-5 w-px ${lineColor}`} aria-hidden="true" />
      <span className={`font-sans uppercase font-medium whitespace-nowrap ${wordmarkColor} ${sizeClasses.word}`}>
        EDCLAUDIA RIBEIRO
      </span>
    </Link>
  );
};
