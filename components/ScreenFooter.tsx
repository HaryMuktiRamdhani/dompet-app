import React from 'react';
import { Pressable, View } from 'react-native';
import Constants from 'expo-constants';
import { ShieldCheck, Sparkles } from 'lucide-react-native';
import { palette } from '@/constants/theme';
import { useFinance } from '@/context/FinanceContext';
import Txt from './Txt';

interface Props {
  onScrollTop?: () => void;
}

export default function ScreenFooter({ onScrollTop }: Props) {
  const { theme } = useFinance();
  const version = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <View
      style={{
        marginTop: 28,
        paddingTop: 22,
        paddingBottom: 120, // ruang aman untuk floating glass navbar
        paddingHorizontal: 20,
        borderTopWidth: 1,
        borderTopColor: theme.border,
        alignItems: 'center',
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          backgroundColor: theme.surface,
          borderWidth: 1,
          borderColor: theme.border,
          paddingHorizontal: 14,
          paddingVertical: 7,
          borderRadius: 999,
        }}
      >
        <ShieldCheck size={14} color={palette.lime} />
        <Txt w="semibold" tone="muted" style={{ fontSize: 12 }}>
          Data tersimpan aman di perangkat
        </Txt>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14 }}>
        <Sparkles size={14} color={palette.lavender} />
        <Txt w="bold" style={{ fontSize: 14 }}>
          Dompet App
        </Txt>
        <Txt tone="muted" style={{ fontSize: 12 }}>
          v{version}
        </Txt>
      </View>

      <Txt tone="muted" style={{ fontSize: 12, marginTop: 6, textAlign: 'center' }}>
        Pengelola Keuangan Pribadi • Desain Dark-First Fintech
      </Txt>

      {onScrollTop && (
        <Pressable
          onPress={onScrollTop}
          style={{
            marginTop: 14,
            paddingHorizontal: 16,
            paddingVertical: 8,
            borderRadius: 999,
            borderWidth: 1,
            borderColor: theme.border,
          }}
        >
          <Txt w="semibold" tone="lime" style={{ fontSize: 12 }}>
            Kembali ke atas ↑
          </Txt>
        </Pressable>
      )}
    </View>
  );
}