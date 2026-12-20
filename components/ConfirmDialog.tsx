import React from 'react';
import { Modal, Pressable, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { AlertTriangle, CheckCircle2, Info, Trash2 } from 'lucide-react-native';
import { palette } from '@/constants/theme';
import { useFinance } from '@/context/FinanceContext';
import Txt from './Txt';

interface Props {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  accentColor?: string;
  icon?: 'warning' | 'danger' | 'info' | 'success';
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Batal',
  destructive = false,
  accentColor,
  icon,
  onConfirm,
  onCancel,
}: Props) {
  const { theme, isDark } = useFinance();

  const finalColor = destructive ? palette.danger : (accentColor ?? theme.accent);
  const resolvedIcon = icon ?? (destructive ? 'danger' : 'info');
  const IconComp =
    resolvedIcon === 'danger'
      ? Trash2
      : resolvedIcon === 'warning'
        ? AlertTriangle
        : resolvedIcon === 'success'
          ? CheckCircle2
          : Info;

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
          paddingHorizontal: 26,
          backgroundColor: 'rgba(0,0,0,0.68)',
        }}
      >
        <View
          style={{
            width: '100%',
            maxWidth: 380,
            borderRadius: 28,
            padding: 24,
            backgroundColor: isDark ? '#151922' : '#FFFFFF',
            borderWidth: 1,
            borderColor: theme.glassBorder,
            shadowColor: '#000',
            shadowOpacity: 0.35,
            shadowRadius: 24,
            shadowOffset: { width: 0, height: 12 },
            elevation: 20,
          }}
        >
          <View
            style={{
              width: 48,
              height: 48,
              borderRadius: 16,
              backgroundColor: `${finalColor}20`,
              borderWidth: 1,
              borderColor: `${finalColor}40`,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 14,
            }}
          >
            <IconComp size={22} color={finalColor} />
          </View>

          <Txt w="extrabold" style={{ fontSize: 19, lineHeight: 25, color: theme.text }}>
            {title}
          </Txt>
          <Txt style={{ marginTop: 8, fontSize: 13.5, lineHeight: 20, color: theme.muted }}>
            {message}
          </Txt>

          <View style={{ marginTop: 22, flexDirection: 'row', gap: 10 }}>
            <Pressable
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                onCancel();
              }}
              style={({ pressed }) => ({
                height: 48,
                flex: 1,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 14,
                backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9',
                borderWidth: 1,
                borderColor: theme.border,
                opacity: pressed ? 0.8 : 1,
              })}
            >
              <Txt w="bold" style={{ fontSize: 14, color: theme.text }}>
                {cancelLabel}
              </Txt>
            </Pressable>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(
                  destructive
                    ? Haptics.ImpactFeedbackStyle.Medium
                    : Haptics.ImpactFeedbackStyle.Light,
                ).catch(() => {});
                onConfirm();
              }}
              style={({ pressed }) => ({
                height: 48,
                flex: 1,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 14,
                backgroundColor: finalColor,
                opacity: pressed ? 0.85 : 1,
              })}
            >
              <Txt w="extrabold" style={{ fontSize: 14, color: '#FFFFFF' }}>
                {confirmLabel}
              </Txt>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}