import type { WalletGroup, WalletLogoKey } from '@/constants/walletLogos';

export interface WalletPreset {
  key: string;
  name: string;
  subtitle: string;
  group: WalletGroup;
  logoKey: WalletLogoKey;
}

export const WALLET_PRESETS: WalletPreset[] = [
  // Tunai
  { key: 'cash', name: 'Tunai', subtitle: 'Uang Tunai', group: 'cash', logoKey: 'cash' },

  // E-Wallet
  { key: 'dana', name: 'DANA', subtitle: 'E-Wallet', group: 'ewallet', logoKey: 'dana' as WalletLogoKey },
  { key: 'gopay', name: 'GoPay', subtitle: 'E-Wallet', group: 'ewallet', logoKey: 'gopay' as WalletLogoKey },
  { key: 'ovo', name: 'OVO', subtitle: 'E-Wallet', group: 'ewallet', logoKey: 'ovo' as WalletLogoKey },
  { key: 'shopeepay', name: 'ShopeePay', subtitle: 'E-Wallet', group: 'ewallet', logoKey: 'shopeepay' as WalletLogoKey },
  { key: 'linkaja', name: 'LinkAja', subtitle: 'E-Wallet', group: 'ewallet', logoKey: 'linkaja' as WalletLogoKey },

  // Bank
  { key: 'bca', name: 'BCA', subtitle: 'Bank', group: 'bank', logoKey: 'bca' as WalletLogoKey },
  { key: 'bri', name: 'BRI', subtitle: 'Bank', group: 'bank', logoKey: 'bri' as WalletLogoKey },
  { key: 'mandiri', name: 'Mandiri', subtitle: 'Bank', group: 'bank', logoKey: 'mandiri' as WalletLogoKey },
  { key: 'bni', name: 'BNI', subtitle: 'Bank', group: 'bank', logoKey: 'bni' as WalletLogoKey },
  { key: 'jago', name: 'Bank Jago', subtitle: 'Bank Digital', group: 'bank', logoKey: 'jago' as WalletLogoKey },
  { key: 'seabank', name: 'SeaBank', subtitle: 'Bank Digital', group: 'bank', logoKey: 'seabank' as WalletLogoKey },
];

export const WALLET_GROUP_LABELS: Record<WalletGroup, string> = {
  cash: 'Tunai',
  ewallet: 'E-Wallet',
  bank: 'Bank',
};