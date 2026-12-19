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
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        className="flex-1 justify-end"
        style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}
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
          <View className="items-center pt-3">
            <View className="h-1 w-10 rounded-full" style={{ backgroundColor: theme.border }} />
          </View>
          <Txt w="bold" className="px-6 pb-2 pt-4 text-lg">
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
                  className="flex-row items-center justify-between px-6 py-3.5"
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
