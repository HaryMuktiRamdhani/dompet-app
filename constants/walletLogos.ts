import type { ImageSourcePropType } from 'react-native';

export type WalletLogoKey = 'cash' | 'dana' | 'gopay' | 'ovo' | 'seabank' | 'jago' | 'custom';
export type WalletGroup = 'cash' | 'ewallet' | 'bank';

export const WALLET_LOGOS: Partial<Record<WalletLogoKey, ImageSourcePropType>> = {
  dana: require('@/assets/wallets/dana.png'),
  gopay: require('@/assets/wallets/gopay.png'),
  ovo: require('@/assets/wallets/ovo.png'),
  seabank: require('@/assets/wallets/seabank.png'),
  jago: require('@/assets/wallets/jago.png'),
};

export interface WalletCardTheme {
  colors: [string, string];
  textColor: string;
  mutedColor: string;
  badgeBg: string;
  borderColor: string;
}

export const WALLET_THEMES: Record<WalletLogoKey, WalletCardTheme> = {
  cash: {
    colors: ['#1E2028', '#0D0E12'],
    textColor: '#FFFFFF',
    mutedColor: 'rgba(255,255,255,0.68)',
    badgeBg: 'rgba(181,242,97,0.18)',
    borderColor: 'rgba(255,255,255,0.14)',
  },
  dana: {
    colors: ['#1C85C7', '#0B5A9E'],
    textColor: '#FFFFFF',
    mutedColor: 'rgba(255,255,255,0.78)',
    badgeBg: 'rgba(255,255,255,0.2)',
    borderColor: 'rgba(255,255,255,0.22)',
  },
  gopay: {
    colors: ['#01AED6', '#007FA3'],
    textColor: '#FFFFFF',
    mutedColor: 'rgba(255,255,255,0.82)',
    badgeBg: 'rgba(255,255,255,0.2)',
    borderColor: 'rgba(255,255,255,0.24)',
  },
  ovo: {
    colors: ['#5B21B6', '#3B0F8C'],
    textColor: '#FFFFFF',
    mutedColor: 'rgba(255,255,255,0.78)',
    badgeBg: 'rgba(255,255,255,0.18)',
    borderColor: 'rgba(255,255,255,0.2)',
  },
  seabank: {
    colors: ['#E85D04', '#CF1322'],
    textColor: '#FFFFFF',
    mutedColor: 'rgba(255,255,255,0.82)',
    badgeBg: 'rgba(255,255,255,0.2)',
    borderColor: 'rgba(255,255,255,0.22)',
  },
  jago: {
    colors: ['#FDC056', '#F7C600'],
    textColor: '#1A1A1A',
    mutedColor: 'rgba(26,26,26,0.72)',
    badgeBg: 'rgba(0,0,0,0.1)',
    borderColor: 'rgba(0,0,0,0.12)',
  },
  custom: {
    colors: ['#2C2F3A', '#1A1C24'],
    textColor: '#FFFFFF',
    mutedColor: 'rgba(255,255,255,0.72)',
    badgeBg: 'rgba(255,255,255,0.14)',
    borderColor: 'rgba(255,255,255,0.16)',
  },
};

export interface WalletPreset {
  id: string;
  name: string;
  group: WalletGroup;
  logoKey: WalletLogoKey;
  subtitle: string;
}

export const DEFAULT_WALLET_PRESETS: WalletPreset[] = [
  { id: 'w-cash', name: 'Tunai', group: 'cash', logoKey: 'cash', subtitle: 'Uang Tunai' },
  { id: 'w-dana', name: 'DANA', group: 'ewallet', logoKey: 'dana', subtitle: 'E-Wallet' },
  { id: 'w-gopay', name: 'GoPay', group: 'ewallet', logoKey: 'gopay', subtitle: 'E-Wallet' },
  { id: 'w-ovo', name: 'OVO', group: 'ewallet', logoKey: 'ovo', subtitle: 'E-Wallet' },
  { id: 'w-seabank', name: 'SeaBank', group: 'bank', logoKey: 'seabank', subtitle: 'Bank Digital' },
  { id: 'w-jago', name: 'Bank Jago', group: 'bank', logoKey: 'jago', subtitle: 'Bank Digital' },
];