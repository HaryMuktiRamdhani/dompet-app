export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
} as const;

export const palette = {
  lime: '#3E7A12',
  limeDark: '#2C590C',
  emerald: '#16A34A',
  emeraldSoft: '#22C55E',
  lavender: '#6366F1',
  lavenderDark: '#4F46E5',
  pdf: '#EF4444',
  pdfDark: '#DC2626',
  excel: '#16A34A',
  danger: '#EF4444',
  warning: '#D97706',
  info: '#0EA5E9',
  success: '#16A34A',
  onAccent: '#FFFFFF',
  ink: '#0F172A',
  inkMuted: '#64748B',
  surface: '#FFFFFF',
} as const;

export interface ThemeColors {
  bg: string;
  surface: string;
  surfaceElevated: string;
  glassBg: string;
  glassBorder: string;
  glassHighlight: string;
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
  orbPrimary: string;
  orbSecondary: string;
}

export const darkTheme: ThemeColors = {
  bg: '#090B0E',
  surface: '#12151B',
  surfaceElevated: '#1A1E26',
  glassBg: 'rgba(19, 23, 30, 0.72)',
  glassBorder: 'rgba(255, 255, 255, 0.11)',
  glassHighlight: 'rgba(255, 255, 255, 0.06)',
  border: 'rgba(255, 255, 255, 0.08)',
  text: '#F8FAFC',
  muted: '#94A3B8',
  accent: '#3E7A12',
  accentText: '#4DA31E',
  accentSoft: 'rgba(62, 122, 18, 0.20)',
  lavenderText: '#818CF8',
  dangerText: '#F87171',
  heroColors: ['#131E12', '#101319', '#121622'],
  heroBorder: 'rgba(77, 163, 30, 0.28)',
  heroText: '#FFFFFF',
  heroMuted: '#94A3B8',
  heroBoxBg: 'rgba(255, 255, 255, 0.05)',
  heroBoxBorder: 'rgba(255, 255, 255, 0.09)',
  tabBarBg: 'rgba(14, 17, 23, 0.78)',
  tabBarBorder: 'rgba(255, 255, 255, 0.12)',
  orbPrimary: 'rgba(62, 122, 18, 0.22)',
  orbSecondary: 'rgba(99, 102, 241, 0.14)',
};

export const lightTheme: ThemeColors = {
  bg: '#F1F4F8',
  surface: '#FFFFFF',
  surfaceElevated: '#F8FAFC',
  glassBg: 'rgba(255, 255, 255, 0.78)',
  glassBorder: 'rgba(15, 23, 42, 0.08)',
  glassHighlight: 'rgba(255, 255, 255, 0.90)',
  border: 'rgba(15, 23, 42, 0.08)',
  text: '#0F172A',
  muted: '#64748B',
  accent: '#3E7A12',
  accentText: '#3E7A12',
  accentSoft: 'rgba(62, 122, 18, 0.10)',
  lavenderText: '#4F46E5',
  dangerText: '#DC2626',
  heroColors: ['#EEF6E8', '#FFFFFF', '#EEF2FF'],
  heroBorder: 'rgba(62, 122, 18, 0.20)',
  heroText: '#0F172A',
  heroMuted: '#64748B',
  heroBoxBg: 'rgba(15, 23, 42, 0.035)',
  heroBoxBorder: 'rgba(15, 23, 42, 0.07)',
  tabBarBg: 'rgba(255, 255, 255, 0.84)',
  tabBarBorder: 'rgba(15, 23, 42, 0.09)',
  orbPrimary: 'rgba(62, 122, 18, 0.12)',
  orbSecondary: 'rgba(99, 102, 241, 0.09)',
};