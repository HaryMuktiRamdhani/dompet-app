import React from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { palette } from '@/constants/theme';
import { useFinance } from '@/context/FinanceContext';
import Txt from './Txt';

export interface PickerOption {
  value: string;
  label: string;
}

interface Props {
  visible: boolean;
  title: string;
  options: PickerOption[];
  selected: string;
  onSelect: (value: string) => void;
  onClose: () => void;
}

export default function PickerModal({
  visible,
  title,
  options,
  selected,
  onSelect,
  onClose,
}: Props) {
  const { theme } = useFinance();
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable
        style={{
          flex: 1,
          justifyContent: 'flex-end',
          backgroundColor: 'rgba(0,0,0,0.6)',
        }}
        onPress={onClose}
      >
        <Pressable
          onPress={() => {}}
          style={{
            backgroundColor: theme.surface,
            borderTopLeftRadius: 32,
            borderTopRightRadius: 32,
            paddingBottom: insets.bottom + 16,
            maxHeight: '70%',
          }}
        >
          <View style={{ alignItems: 'center', paddingTop: 12 }}>
            <View
              style={{
                height: 4,
                width: 40,
                borderRadius: 999,
                backgroundColor: theme.border,
              }}
            />
          </View>
          <Txt
            w="bold"
            style={{
              paddingHorizontal: 24,
              paddingBottom: 8,
              paddingTop: 16,
              fontSize: 18,
              lineHeight: 26,
            }}
          >
            {title}
          </Txt>
          <ScrollView>
            {options.map((opt) => {
              const active = opt.value === selected;
              return (
                <Pressable
                  key={opt.value}
                  onPress={() => {
                    onSelect(opt.value);
                    onClose();
                  }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingHorizontal: 24,
                    paddingVertical: 14,
                  }}
                >
                  <Txt w={active ? 'bold' : 'medium'} tone={active ? 'lime' : 'primary'}>
                    {opt.label}
                  </Txt>
                  {active && <Check size={18} color={palette.lime} />}
                </Pressable>
              );
            })}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
