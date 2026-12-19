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
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View
        className="flex-1 items-center justify-center px-8"
        style={{ backgroundColor: 'rgba(0,0,0,0.65)' }}
      >
        <View
          className="w-full rounded-3xl p-6"
          style={{ backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border }}
        >
          <Txt w="bold" className="text-lg">
            {title}
          </Txt>
          <Txt tone="muted" className="mt-2 text-sm leading-5">
            {message}
          </Txt>
          <View className="mt-6 flex-row gap-3">
            <Pressable
              onPress={onCancel}
              className="h-12 flex-1 items-center justify-center rounded-full"
              style={{ backgroundColor: theme.bg, borderWidth: 1, borderColor: theme.border }}
            >
              <Txt w="bold">Batal</Txt>
            </Pressable>
            <Pressable
              onPress={onConfirm}
              className="h-12 flex-1 items-center justify-center rounded-full"
              style={{ backgroundColor: destructive ? '#EF4444' : palette.lime }}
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
