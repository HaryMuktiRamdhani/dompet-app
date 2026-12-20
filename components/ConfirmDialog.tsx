import React from 'react';
import { Modal, Pressable, View } from 'react-native';
import { palette } from '@/constants/theme';
import { useFinance } from '@/context/FinanceContext';
import Txt from './Txt';

interface Props {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  destructive = false,
  onConfirm,
  onCancel,
}: Props) {
  const { theme } = useFinance();
  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 32,
          backgroundColor: 'rgba(0,0,0,0.65)',
        }}
      >
        <View
          style={{
            width: '100%',
            borderRadius: 24,
            padding: 24,
            backgroundColor: theme.surface,
            borderWidth: 1,
            borderColor: theme.border,
          }}
        >
          <Txt w="bold" style={{ fontSize: 18, lineHeight: 26 }}>
            {title}
          </Txt>
          <Txt tone="muted" style={{ marginTop: 8, fontSize: 14, lineHeight: 20 }}>
            {message}
          </Txt>
          <View style={{ marginTop: 24, flexDirection: 'row', gap: 12 }}>
            <Pressable
              onPress={onCancel}
              style={{
                height: 48,
                flex: 1,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 999,
                backgroundColor: theme.bg,
                borderWidth: 1,
                borderColor: theme.border,
              }}
            >
              <Txt w="bold">Batal</Txt>
            </Pressable>
            <Pressable
              onPress={onConfirm}
              style={{
                height: 48,
                flex: 1,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 999,
                backgroundColor: destructive ? '#EF4444' : palette.lime,
              }}
            >
              <Txt w="bold" tone={destructive ? 'white' : 'onAccent'}>
                {confirmLabel}
              </Txt>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
