import React from 'react';
import { Pressable, View } from 'react-native';
import { Pencil, Trash2 } from 'lucide-react-native';
import { ICONS } from '@/constants/icons';
import { palette } from '@/constants/theme';
import { useFinance } from '@/context/FinanceContext';
import type { Transaction } from '@/types/finance';
import { formatDateShort } from '@/utils/date';
import { formatCurrency } from '@/utils/formatCurrency';
import Txt from './Txt';

interface Props {
  tx: Transaction;
  tone?: 'sheet' | 'theme';
  onEdit?: () => void;
  onDelete?: () => void;
}

export default function TransactionItem({ tx, tone = 'theme', onEdit, onDelete }: Props) {
  const { getCategory, getWallet, theme, isDark, language, hideBalances } = useFinance();
  const onSheet = tone === 'sheet';

  const category = tx.categoryId ? getCategory(tx.categoryId) : undefined;
  const wallet = getWallet(tx.walletId);
  const toWallet = tx.toWalletId ? getWallet(tx.toWalletId) : undefined;

  const Icon = tx.type === 'transfer' ? ICONS.transfer : ICONS[category?.icon ?? 'other'];

  const iconTint =
    tx.type === 'income'
      ? theme.accentText
      : tx.type === 'expense'
        ? theme.dangerText
        : theme.lavenderText;

  const iconBg =
    tx.type === 'income'
      ? theme.accentSoft
      : tx.type === 'expense'
        ? isDark
          ? 'rgba(239,68,68,0.14)'
          : 'rgba(220,38,38,0.09)'
        : isDark
          ? 'rgba(99,102,241,0.16)'
          : 'rgba(79,70,229,0.10)';

  const title =
    tx.note.trim() || (tx.type === 'transfer' ? 'Transfer' : (category?.name ?? 'Transaksi'));
  const date = formatDateShort(tx.date);
  const subtitle =
    tx.type === 'transfer'
      ? `${wallet?.name ?? '-'} → ${toWallet?.name ?? '-'} • ${date}`
      : onSheet
        ? `${category?.name ?? 'Tanpa kategori'} • ${date}`
        : `${category?.name ?? 'Tanpa kategori'} • ${wallet?.name ?? '-'} • ${date}`;

  const rawMoney = hideBalances ? '••••••' : formatCurrency(tx.amount, language);
  const amountText =
    tx.type === 'income' ? `+${rawMoney}` : tx.type === 'expense' ? `-${rawMoney}` : rawMoney;

  const amountColor =
    tx.type === 'income'
      ? theme.accentText
      : tx.type === 'expense'
        ? onSheet
          ? palette.ink
          : theme.text
        : theme.lavenderText;

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 13,
      }}
    >
      <View
        style={{
          height: 44,
          width: 44,
          borderRadius: 15,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: iconBg,
          borderWidth: 1,
          borderColor: `${iconTint}26`,
        }}
      >
        <Icon size={19} color={iconTint} strokeWidth={2.2} />
      </View>

      <View style={{ marginLeft: 12, flex: 1, paddingRight: 8 }}>
        <Txt
          w="bold"
          style={{
            fontSize: 14,
            lineHeight: 19,
            color: onSheet ? palette.ink : theme.text,
          }}
          numberOfLines={1}
        >
          {title}
        </Txt>
        <Txt
          style={{
            marginTop: 2,
            fontSize: 11.5,
            lineHeight: 16,
            color: onSheet ? palette.inkMuted : theme.muted,
          }}
          numberOfLines={1}
        >
          {subtitle}
        </Txt>
      </View>

      <View style={{ alignItems: 'flex-end' }}>
        <Txt w="extrabold" style={{ fontSize: 14, color: amountColor }}>
          {amountText}
        </Txt>
        {(onEdit || onDelete) && (
          <View style={{ marginTop: 7, flexDirection: 'row', gap: 8 }}>
            {onEdit && (
              <Pressable
                onPress={onEdit}
                hitSlop={8}
                accessibilityLabel="Edit transaksi"
                style={({ pressed }) => ({
                  width: 28,
                  height: 28,
                  borderRadius: 9,
                  backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9',
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: pressed ? 0.6 : 1,
                })}
              >
                <Pencil size={13} color={theme.muted} />
              </Pressable>
            )}
            {onDelete && (
              <Pressable
                onPress={onDelete}
                hitSlop={8}
                accessibilityLabel="Hapus transaksi"
                style={({ pressed }) => ({
                  width: 28,
                  height: 28,
                  borderRadius: 9,
                  backgroundColor: isDark ? 'rgba(239,68,68,0.14)' : 'rgba(220,38,38,0.08)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: pressed ? 0.6 : 1,
                })}
              >
                <Trash2 size={13} color={palette.danger} />
              </Pressable>
            )}
          </View>
        )}
      </View>
    </View>
  );
}