export const FREE_SHIPPING_THRESHOLD = 299;

export function toNumber(value: string | number | null | undefined): number {
  if (value === null || value === undefined) return 0;
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

export function formatBRL(value: string | number | null | undefined): string {
  return toNumber(value).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function formatInstallments(value: string | number, count = 6): string {
  const installment = toNumber(value) / count;
  return `${count}x de ${formatBRL(installment)} sem juros`;
}

export function getDiscountPercent(basePrice: string | number, promoPrice?: string | number | null): number {
  const base = toNumber(basePrice);
  const promo = toNumber(promoPrice);
  if (!promo || promo >= base) return 0;
  return Math.round(((base - promo) / base) * 100);
}

export function formatDateBR(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}
