export const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

export const MONTHS_LONG = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

export function formatDateShort(iso: string): string {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
}

export function monthKey(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth()}`;
}

export interface MonthInfo {
  key: string;
  year: number;
  month: number;
  label: string;
}

/** Daftar n bulan terakhir, urut dari yang terlama ke bulan ini. */
export function lastMonths(n: number): MonthInfo[] {
  const now = new Date();
  const result: MonthInfo[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    result.push({
      key: monthKey(d),
      year: d.getFullYear(),
      month: d.getMonth(),
      label: MONTHS_SHORT[d.getMonth()],
    });
  }
  return result;
}

export function greeting(): string {
  const h = new Date().getHours();
  if (h < 11) return 'Selamat pagi,';
  if (h < 15) return 'Selamat siang,';
  if (h < 18) return 'Selamat sore,';
  return 'Selamat malam,';
}
