import React from 'react';
import { Text, type TextProps } from 'react-native';
import { fonts, palette } from '@/constants/theme';
import { useFinance } from '@/context/FinanceContext';

export type Weight = keyof typeof fonts;
export type Tone =
  | 'primary'
  | 'muted'
  | 'ink'
  | 'inkMuted'
  | 'lime'
  | 'lavender'
  | 'onAccent'
  | 'onAccentMuted'
  | 'white'
  | 'success'
  | 'danger';

interface TxtProps extends TextProps {
  w?: Weight;
  tone?: Tone;
}

/** Text dengan font Plus Jakarta Sans + warna mengikuti tema. */
export default function Txt({ w = 'medium', tone = 'primary', style, ...rest }: TxtProps) {
  const { theme } = useFinance();
  const colors: Record<Tone, string> = {
    primary: theme.text,
    muted: theme.muted,
    ink: palette.ink,
    inkMuted: palette.inkMuted,
    lime: palette.lime,
    lavender: palette.lavender,
    onAccent: palette.onAccent,
    onAccentMuted: 'rgba(11,11,13,0.6)',
    white: '#FFFFFF',
    success: palette.success,
    danger: palette.danger,
  };
  return <Text {...rest} style={[{ fontFamily: fonts[w], color: colors[tone] }, style]} />;
}
