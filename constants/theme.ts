export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
} as const;

export const palette = {
  lime: '#3E7A12',
  limeDark: '#3E7A12',
  lavender: '#A78BFA',
  lavenderDark: '#6D4AFF',
  danger: '#EF4444',
  warning: '#D97706',
  success: '#3E7A12',
  onAccent: '#FFFFFF',
  ink: '#111827',
  inkMuted: '#64748B',
  surface: '#FFFFFF',
} as const;

export interface ThemeColors {
  bg: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  accentText: string;
  accentSoft: string;
  lavenderText: string;
  dangerText: string;
  heroColors: [string, string, string];
  heroBorder: string;
  heroText: string;
  heroMuted: string;
  heroBoxBg: string;
  heroBoxBorder: string;
  tabBarBg: string;
  tabBarBorder: string;
}

export const darkTheme: ThemeColors = {
  bg: '#0C0D10',
  surface: '#16181F',
  surfaceElevated: '#1F222B',
  border: 'rgba(255,255,255,0.09)',
  text: '#FFFFFF',
  muted: '#9CA3AF',
  accent: '#3E7A12',
  accentText: '#3E7A12',
  accentSoft: 'rgba(62,122,18,0.16)',
  lavenderText: '#C4B5FD',
  dangerText: '#F87171',
  heroColors: ['#162111', '#14161C', '#1A1829'],
  heroBorder: 'rgba(62,122,18,0.32)',
  heroText: '#FFFFFF',
  heroMuted: '#A1A1AA',
  heroBoxBg: 'rgba(255,255,255,0.06)',
  heroBoxBorder: 'rgba(255,255,255,0.10)',
  tabBarBg: '#14161C',
  tabBarBorder: 'rgba(255,255,255,0.08)',
};

export const lightTheme: ThemeColors = {
  bg: '#F4F6F9',
  surface: '#FFFFFF',
  surfaceElevated: '#F9FAFB',
  border: 'rgba(15,23,42,0.09)',
  text: '#111827',
  muted: '#64748B',
  accent: '#3E7A12',
  accentText: '#3E7A12',
  accentSoft: 'rgba(62,122,18,0.10)',
  lavenderText: '#6D4AFF',
  dangerText: '#DC2626',
  heroColors: ['#F1F8E4', '#FFFFFF', '#F3EFFE'],
  heroBorder: 'rgba(62,122,18,0.18)',
  heroText: '#111827',
  heroMuted: '#64748B',
  heroBoxBg: 'rgba(15,23,42,0.04)',
  heroBoxBorder: 'rgba(15,23,42,0.08)',
  tabBarBg: '#FFFFFF',
  tabBarBorder: 'rgba(15,23,42,0.08)',
};