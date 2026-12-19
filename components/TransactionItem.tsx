import React from 'react';
import { Pressable, View } from 'react-native';
import { Pencil, Trash2 } from 'lucide-react-native';
import { ICONS } from '@/constants/icons';
import { palette } from '@/constants/theme';
import { useFinance } from '@/context/FinanceContext';
import type { Transaction } from '@/types/finance';
import { formatCurrency } from '@/utils/formatCurrency';
import { formatDateShort } from '@/utils/date';
import Txt, { type Tone } from './Txt';

interface Props {
  tx: Transaction;
  /** 'sheet' = di atas bottom sheet putih, 'theme' = mengikuti tema gelap/terang. */
  tone?: 'sheet' | 'theme';
  onEdit?: () => void;
  onDelete?: () => void;
}

export default function TransactionItem({ tx, tone = 'sheet', onEdit, onDelete }: Props) {
  const { getCategory, getWallet, theme, isDark } = useFinance();
  const onSheet = tone === 'sheet';

  const category = tx.categoryId ? getCategory(tx.categoryId) : undefined;
  const wallet = getWallet(tx.walletId);
  const toWallet = tx.toWalletId ? getWallet(tx.toWalletId) : undefined;

  const Icon = tx.type === 'transfer' ? ICONS.transfer : ICONS[category?.icon ?? 'other'];
  const circleBg =
    tx.type === 'income'
      ? palette.lime
      : tx.type === 'expense'
        ? palette.lavender
        : onSheet
          ? '#F3F4F6'
          : theme.border;
  const iconColor =
    tx.type === 'transfer' ? (onSheet ? palette.ink : theme.text) : palette.onAccent;

  const title =
    tx.note.trim() || (tx.type === 'transfer' ? 'Transfer' : (category?.name ?? 'Transaksi'));
  const date = formatDateShort(tx.date);
  const subtitle =
    tx.type === 'transfer'
      ? `${wallet?.name ?? '-'} → ${toWallet?.name ?? '-'} • ${date}`
      : onSheet
        ? `${category?.name ?? 'Tanpa kategori'} • ${date}`
        : `${category?.name ?? 'Tanpa kategori'} • ${wallet?.name ?? '-'} • ${date}`;

  const titleTone: Tone = onSheet ? 'ink' : 'primary';
  const subTone: Tone = onSheet ? 'inkMuted' : 'muted';
  let amountTone: Tone;
  let amountText: string;
  if (tx.type === 'income') {
    amountTone = onSheet ? 'success' : isDark ? 'lime' : 'success';
    amountText = `+${formatCurrency(tx.amount)}`;
  } else if (tx.type === 'expense') {
    amountTone = onSheet ? 'ink' : 'primary';
    amountText = `-${formatCurrency(tx.amount)}`;
  } else {
    amountTone = subTone;
    amountText = formatCurrency(tx.amount);
  }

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
          borderRadius: 22,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: circleBg,
        }}
      >
        <Icon size={19} color={iconColor} strokeWidth={2.2} />
      </View>

      <View style={{ marginLeft: 12, flex: 1 }}>
        <Txt w="semibold" tone={titleTone} style={{ fontSize: 14, lineHeight: 19 }} numberOfLines={1}>
          {title}
        </Txt>
        <Txt tone={subTone} style={{ marginTop: 2, fontSize: 12, lineHeight: 16 }} numberOfLines={1}>
          {subtitle}
        </Txt>
      </View>

      <View style={{ marginLeft: 8, alignItems: 'flex-end' }}>
        <Txt w="bold" tone={amountTone} style={{ fontSize: 14 }}>
          {amountText}
        </Txt>
        {(onEdit || onDelete) && (
          <View style={{ marginTop: 6, flexDirection: 'row', gap: 14 }}>
            {onEdit && (
              <Pressable onPress={onEdit} hitSlop={10} accessibilityLabel="Edit transaksi">
                <Pencil size={15} color={theme.muted} />
              </Pressable>
            )}
            {onDelete && (
              <Pressable onPress={onDelete} hitSlop={10} accessibilityLabel="Hapus transaksi">
                <Trash2 size={15} color={palette.danger} />
              </Pressable>
            )}
          </View>
        )}
      </View>
    </View>
  );
}