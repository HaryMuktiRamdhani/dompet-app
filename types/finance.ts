export type TransactionType = 'expense' | 'income' | 'transfer';
export type WalletKind = 'cash' | 'ewallet' | 'bank';
export type WalletAccent = 'lime' | 'lavender' | 'dark';

export type IconKey =
  | 'food'
  | 'transport'
  | 'shopping'
  | 'entertainment'
  | 'health'
  | 'bills'
  | 'education'
  | 'gift'
  | 'salary'
  | 'freelance'
  | 'invest'
  | 'bonus'
  | 'coffee'
  | 'home'
  | 'phone'
  | 'savings'
  | 'other'
  | 'transfer';

export interface WalletBase {
  id: string;
  name: string;
  kind: WalletKind;
  accent: WalletAccent;
  /** Teks di tengah kartu (nomor tersamar / keterangan). */
  detail: string;
  /** Saldo awal sebelum semua transaksi. */
  openingBalance: number;
}

export interface Wallet extends WalletBase {
  /** Saldo saat ini = saldo awal + efek semua transaksi. */
  balance: number;
}

export interface Category {
  id: string;
  name: string;
  icon: IconKey;
  type: 'expense' | 'income';
  custom?: boolean;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  walletId: string;
  /** Hanya untuk transfer. */
  toWalletId?: string;
  /** Tidak dipakai untuk transfer. */
  categoryId?: string;
  note: string;
  /** Format ISO string. */
  date: string;
}

export type TransactionInput = Omit<Transaction, 'id'>;
