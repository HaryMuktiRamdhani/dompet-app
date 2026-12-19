import type {
  Category,
  Transaction,
  TransactionType,
  WalletBase,
} from '@/types/finance';

export const USER_NAME = 'Hary';

export const baseWallets: WalletBase[] = [
  {
    id: 'w-cash',
    name: 'Tunai',
    kind: 'cash',
    accent: 'lime',
    detail: 'Dompet Fisik',
    openingBalance: 600_000,
  },
  {
    id: 'w-dana',
    name: 'DANA',
    kind: 'ewallet',
    accent: 'lavender',
    detail: '0812 **** 3281',
    openingBalance: 350_000,
  },
  {
    id: 'w-bank',
    name: 'Rekening BCA',
    kind: 'bank',
    accent: 'dark',
    detail: '**** **** **** 7741',
    openingBalance: 1_500_000,
  },
];

export const defaultCategories: Category[] = [
  { id: 'c-food', name: 'Makan & Minum', icon: 'food', type: 'expense' },
  { id: 'c-transport', name: 'Transportasi', icon: 'transport', type: 'expense' },
  { id: 'c-shopping', name: 'Belanja', icon: 'shopping', type: 'expense' },
  { id: 'c-fun', name: 'Hiburan', icon: 'entertainment', type: 'expense' },
  { id: 'c-health', name: 'Kesehatan', icon: 'health', type: 'expense' },
  { id: 'c-bills', name: 'Tagihan', icon: 'bills', type: 'expense' },
  { id: 'c-edu', name: 'Pendidikan', icon: 'education', type: 'expense' },
  { id: 'c-other-out', name: 'Lainnya', icon: 'other', type: 'expense' },
  { id: 'c-salary', name: 'Gaji', icon: 'salary', type: 'income' },
  { id: 'c-freelance', name: 'Freelance', icon: 'freelance', type: 'income' },
  { id: 'c-invest', name: 'Investasi', icon: 'invest', type: 'income' },
  { id: 'c-gift', name: 'Hadiah', icon: 'gift', type: 'income' },
  { id: 'c-bonus', name: 'Bonus', icon: 'bonus', type: 'income' },
  { id: 'c-other-in', name: 'Lainnya', icon: 'other', type: 'income' },
];

interface Template {
  day: number;
  type: TransactionType;
  amount: number;
  walletId: string;
  toWalletId?: string;
  categoryId?: string;
  note: string;
  /** Jika diisi, hanya muncul di bulan-bulan ini (0 = bulan ini, 1 = bulan lalu, dst). */
  months?: number[];
  /** Jika true, nominal tidak diberi variasi antar bulan. */
  fixed?: boolean;
}

const templates: Template[] = [
  { day: 1, type: 'income', amount: 4_500_000, walletId: 'w-bank', categoryId: 'c-salary', note: 'Gaji bulanan', fixed: true },
  { day: 2, type: 'expense', amount: 850_000, walletId: 'w-bank', categoryId: 'c-bills', note: 'Bayar kos', fixed: true },
  { day: 3, type: 'expense', amount: 300_000, walletId: 'w-bank', categoryId: 'c-bills', note: 'Listrik & internet', fixed: true },
  { day: 4, type: 'transfer', amount: 500_000, walletId: 'w-bank', toWalletId: 'w-dana', note: 'Isi saldo DANA', fixed: true },
  { day: 5, type: 'expense', amount: 45_000, walletId: 'w-dana', categoryId: 'c-food', note: 'Makan siang' },
  { day: 6, type: 'expense', amount: 25_000, walletId: 'w-dana', categoryId: 'c-transport', note: 'Ojek online' },
  { day: 8, type: 'expense', amount: 320_000, walletId: 'w-bank', categoryId: 'c-shopping', note: 'Belanja bulanan' },
  { day: 9, type: 'expense', amount: 54_000, walletId: 'w-dana', categoryId: 'c-fun', note: 'Netflix', fixed: true },
  { day: 10, type: 'income', amount: 1_200_000, walletId: 'w-dana', categoryId: 'c-freelance', note: 'Proyek freelance', months: [0, 2, 4] },
  { day: 12, type: 'expense', amount: 38_000, walletId: 'w-cash', categoryId: 'c-food', note: 'Nasi goreng' },
  { day: 14, type: 'expense', amount: 120_000, walletId: 'w-bank', categoryId: 'c-health', note: 'Obat & vitamin', months: [1, 3, 5] },
  { day: 15, type: 'expense', amount: 65_000, walletId: 'w-cash', categoryId: 'c-food', note: 'Makan malam' },
  { day: 17, type: 'expense', amount: 200_000, walletId: 'w-bank', categoryId: 'c-edu', note: 'Buku & kursus online' },
  { day: 18, type: 'transfer', amount: 300_000, walletId: 'w-bank', toWalletId: 'w-cash', note: 'Tarik tunai', fixed: true },
  { day: 20, type: 'expense', amount: 50_000, walletId: 'w-cash', categoryId: 'c-transport', note: 'Bensin' },
  { day: 22, type: 'income', amount: 250_000, walletId: 'w-cash', categoryId: 'c-gift', note: 'Hadiah dari keluarga', months: [1, 4] },
  { day: 24, type: 'expense', amount: 30_000, walletId: 'w-cash', categoryId: 'c-food', note: 'Kopi & roti' },
  { day: 26, type: 'expense', amount: 100_000, walletId: 'w-dana', categoryId: 'c-fun', note: 'Nonton bioskop', months: [1, 2, 5] },
  { day: 27, type: 'expense', amount: 180_000, walletId: 'w-dana', categoryId: 'c-shopping', note: 'Belanja online' },
  { day: 28, type: 'income', amount: 150_000, walletId: 'w-bank', categoryId: 'c-invest', note: 'Dividen reksa dana', months: [0, 1, 3, 5] },
];

/** Variasi nominal per bulan (indeks = berapa bulan yang lalu). */
const VARIATION = [0.92, 1.08, 0.95, 1.12, 0.9, 1.0];

function dateOf(monthsAgo: number, day: number): Date {
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1, 12, 0, 0);
  const lastDay = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  first.setDate(Math.min(day, lastDay));
  return first;
}

/** Transaksi contoh selalu ada di beberapa hari terakhir agar Beranda tidak kosong. */
function recentTransactions(now: Date): Omit<Transaction, 'id'>[] {
  const at = (daysAgo: number, hoursAgo: number) =>
    new Date(now.getTime() - daysAgo * 86_400_000 - hoursAgo * 3_600_000).toISOString();
  return [
    { type: 'expense', amount: 28_000, walletId: 'w-cash', categoryId: 'c-food', note: 'Sarapan bubur ayam', date: at(0, 2) },
    { type: 'expense', amount: 15_000, walletId: 'w-dana', categoryId: 'c-transport', note: 'Ongkos angkot', date: at(0, 5) },
    { type: 'expense', amount: 55_000, walletId: 'w-dana', categoryId: 'c-fun', note: 'Langganan Spotify', date: at(1, 3) },
    { type: 'income', amount: 1_500_000, walletId: 'w-bank', categoryId: 'c-freelance', note: 'Proyek website klien', date: at(2, 1) },
    { type: 'expense', amount: 42_000, walletId: 'w-cash', categoryId: 'c-food', note: 'Makan siang bareng teman', date: at(3, 4) },
  ];
}

export function buildInitialTransactions(): Transaction[] {
  const now = new Date();
  const list: Omit<Transaction, 'id'>[] = [];

  for (let monthsAgo = 0; monthsAgo <= 5; monthsAgo++) {
    for (const t of templates) {
      if (t.months && !t.months.includes(monthsAgo)) continue;
      const date = dateOf(monthsAgo, t.day);
      if (date.getTime() > now.getTime()) continue;
      const factor = t.fixed || t.type !== 'expense' ? 1 : VARIATION[monthsAgo];
      const amount = Math.round((t.amount * factor) / 500) * 500;
      list.push({
        type: t.type,
        amount,
        walletId: t.walletId,
        toWalletId: t.toWalletId,
        categoryId: t.categoryId,
        note: t.note,
        date: date.toISOString(),
      });
    }
  }

  list.push(...recentTransactions(now));

  return list
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .map((t, i) => ({ ...t, id: `t-${i + 1}` }));
}
