import React from 'react';
import { Pressable, View } from 'react-native';
import Constants from 'expo-constants';
import { ArrowUp, Lock } from 'lucide-react-native';
import { useFinance } from '@/context/FinanceContext';
import Txt from './Txt';

interface Props {
  onScrollTop?: () => void;
}

export default function ScreenFooter({ onScrollTop }: Props) {
  const { theme, isDark } = useFinance();
  const version = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <View
      style={{
        marginTop: 26,
        paddingTop: 20,
        paddingBottom: 122,
        paddingHorizontal: 20,
        borderTopWidth: 1,
        borderTopColor: theme.border,
        alignItems: 'center',
        gap: 10,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Lock size={12} color={theme.accentText} />
        <Txt w="semibold" style={{ fontSize: 11.5, color: theme.muted }}>
          Data terenkripsi & tersimpan lokal di perangkat
        </Txt>
      </View>

      <Txt style={{ fontSize: 11, color: theme.muted, opacity: 0.75 }}>
        Dompet • v{version}
      </Txt>

      {onScrollTop && (
        <Pressable
          onPress={onScrollTop}
          style={({ pressed }) => ({
            marginTop: 2,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 5,
            paddingHorizontal: 14,
            paddingVertical: 7,
            borderRadius: 999,
            backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.05)',
            borderWidth: 1,
            borderColor: theme.border,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <ArrowUp size={12} color={theme.accentText} />
          <Txt w="bold" style={{ fontSize: 11.5, color: theme.accentText }}>
            Ke atas
          </Txt>
        </Pressable>
      )}
    </View>
  );
}