import React, { type ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useFinance } from '@/context/FinanceContext';

interface Props {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  radius?: number;
  borderColor?: string;
}

export default function GlassCard({
  children,
  style,
  contentStyle,
  radius = 24,
  borderColor,
}: Props) {
  const { isDark, theme } = useFinance();

  const colors: [string, string] = isDark
    ? ['rgba(29, 35, 47, 0.94)', 'rgba(16, 20, 27, 0.98)']
    : ['rgba(255, 255, 255, 0.99)', 'rgba(243, 246, 251, 0.96)'];

  return (
    <View
      style={[
        {
          borderRadius: radius,
          borderWidth: 1,
          borderColor: borderColor ?? (isDark ? 'rgba(255,255,255,0.10)' : 'rgba(15,23,42,0.08)'),
          overflow: 'hidden',
          shadowColor: '#000',
          shadowOpacity: isDark ? 0.34 : 0.06,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 6 },
          elevation: isDark ? 6 : 3,
        },
        style,
      ]}
    >
      <LinearGradient
        colors={colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          {
            borderTopWidth: 1,
            borderTopColor: theme.glassHighlight,
          },
          contentStyle,
        ]}
      >
        {children}
      </LinearGradient>
    </View>
  );
}