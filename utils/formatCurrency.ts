export type AppLanguage = 'id' | 'en';

export const USD_RATE = 16_000;

/** Pemisah ribuan titik: 1250000 -> "1.250.000". */
export function formatNumber(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  const rounded = Math.round(Math.abs(safe));
  return rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** Pemisah ribuan koma dengan 2 desimal (USD): 78.5 -> "78.50". */
function formatUsdNumber(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  const [intPart, decPart] = Math.abs(safe).toFixed(2).split('.');
  const withCommas = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${withCommas}.${decPart}`;
}

/**
 * Format mata uang yang kompatibel mundur:
 * - formatCurrency(1250000) -> "Rp 1.250.000"
 * - formatCurrency(1250000, true) -> "+Rp 1.250.000"
 * - formatCurrency(1250000, 'en') -> "$78.13"
 * - formatCurrency(1250000, 'en', true) -> "+$78.13"
 */
export function formatCurrency(
  value: number,
  second: boolean | AppLanguage = false,
  withPlusOpt = false,
): string {
  const safe = Number.isFinite(value) ? value : 0;
  const isLang = second === 'id' || second === 'en';
  const language: AppLanguage = isLang ? second : 'id';
  const withPlus = isLang ? withPlusOpt : second;

  const body =
    language === 'en'
      ? `$${formatUsdNumber(safe / USD_RATE)}`
      : `Rp ${formatNumber(safe)}`;

  if (safe < 0) return `-${body}`;
  if (withPlus && safe > 0) return `+${body}`;
  return body;
}

/** Format ringkas untuk grafik: 1250000 -> "Rp1,3jt" (atau "$78" saat mode EN). */
export function formatCompact(value: number, language: AppLanguage = 'id'): string {
  const safe = Number.isFinite(value) ? value : 0;
  const sign = safe < 0 ? '-' : '';

  if (language === 'en') {
    const usd = Math.abs(safe) / USD_RATE;
    const fmtEn = (n: number) => (Math.round(n * 10) / 10).toString();
    if (usd >= 1_000_000) return `${sign}$${fmtEn(usd / 1_000_000)}M`;
    if (usd >= 1_000) return `${sign}$${fmtEn(usd / 1_000)}K`;
    return `${sign}$${Math.round(usd)}`;
  }

  const abs = Math.abs(safe);
  const fmt = (n: number) => (Math.round(n * 10) / 10).toString().replace('.', ',');
  if (abs >= 1_000_000_000) return `${sign}Rp${fmt(abs / 1_000_000_000)}M`;
  if (abs >= 1_000_000) return `${sign}Rp${fmt(abs / 1_000_000)}jt`;
  if (abs >= 1_000) return `${sign}Rp${fmt(abs / 1_000)}rb`;
  return `${sign}Rp${Math.round(abs)}`;
}