import React, { type ReactNode } from 'react';
import { Platform, View, type StyleProp, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { useFinance } from '@/context/FinanceContext';

interface Props {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  radius?: number;
  intensity?: number;
  borderColor?: string;
}

export default function GlassCard({
  children,
  style,
  contentStyle,
  radius = 24,
  intensity,
  borderColor,
}: Props) {
  const { isDark, theme } = useFinance();

  return (
    <View
      style={[
        {
          borderRadius: radius,
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: borderColor ?? theme.glassBorder,
          shadowColor: '#000',
          shadowOpacity: isDark ? 0.34 : 0.07,
          shadowRadius: 18,
          shadowOffset: { width: 0, height: 8 },
          elevation: 6,
        },
        style,
      ]}
    >
      <BlurView
        intensity={intensity ?? (Platform.OS === 'ios' ? 48 : 68)}
        tint={isDark ? 'dark' : 'light'}
        style={[
          {
            backgroundColor: theme.glassBg,
          },
          contentStyle,
        ]}
      >
        {children}
      </BlurView>
    </View>
  );
}