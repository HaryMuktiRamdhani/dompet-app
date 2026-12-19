import React, { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, TextInput, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { ChevronDown, FileSpreadsheet, FileText, Search, X } from 'lucide-react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ConfirmDialog from '@/components/ConfirmDialog';
import PickerModal, { type PickerOption } from '@/components/PickerModal';
import ScreenFooter from '@/components/ScreenFooter';
import TransactionItem from '@/components/TransactionItem';
import Txt from '@/components/Txt';
import { fonts, palette } from '@/constants/theme';
import { useFinance } from '@/context/FinanceContext';
import type { Transaction } from '@/types/finance';
import { MONTHS_LONG, lastMonths, monthKey } from '@/utils/date';
import { exportTransactionsExcel, exportTransactionsPDF } from '@/utils/exportReports';
import { formatCurrency } from '@/utils/formatCurrency';

type PickerKind = 'category' | 'wallet' | 'month';

export default function TransactionsScreen() {
  const {
    transactions,
    categories,
    wallets,
    profile,
    totalBalance,
    theme,
    getCategory,
    getWallet,
    deleteTransaction,
    openEditSheet,
  } = useFinance();
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<Transaction>>(null);

  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState('all');
  const [walletId, setWalletId] = useState('all');
  const [month, setMonth] = useState('all');
  const [picker, setPicker] = useState<PickerKind | null>(null);
  const [pendingEdit, setPendingEdit] = useState<Transaction | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Transaction | null>(null);
  const [exporting, setExporting] = useState<'pdf' | 'excel' | null>(null);

  const categoryOptions = useMemo<PickerOption[]>(
    () => [
      { value: 'all', label: 'Semua kategori' },
      ...categories.map((c) => ({
        value: c.id,
        label: `${c.name} · ${c.type === 'income' ? 'Masuk' : 'Keluar'}`,
      })),
    ],
    [categories],
  );
  const walletOptions = useMemo<PickerOption[]>(
    () => [
      { value: 'all', label: 'Semua dompet' },
      ...wallets.map((w) => ({ value: w.id, label: w.name })),
    ],
    [wallets],
  );
  const monthOptions = useMemo<PickerOption[]>(
    () => [
      { value: 'all', label: 'Semua bulan' },
      ...lastMonths(12)
        .reverse()
        .map((m) => ({ value: m.key, label: `${MONTHS_LONG[m.month]} ${m.year}` })),
    ],
    [],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transactions.filter((t) => {
      if (categoryId !== 'all' && t.categoryId !== categoryId) return false;
      if (walletId !== 'all' && t.walletId !== walletId && t.toWalletId !== walletId) return false;
      if (month !== 'all' && monthKey(new Date(t.date)) !== month) return false;
      if (q) {
        const cat = t.categoryId ? (getCategory(t.categoryId)?.name ?? '') : '';
        const wal = getWallet(t.walletId)?.name ?? '';
        const haystack = `${t.note} ${cat} ${wal} ${t.amount}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [transactions, query, categoryId, walletId, month, getCategory, getWallet]);

  const { totalIn, totalOut } = useMemo(() => {
    let inc = 0;
    let out = 0;
    for (const t of filtered) {
      if (t.type === 'income') inc += t.amount;
      if (t.type === 'expense') out += t.amount;
    }
    return { totalIn: inc, totalOut: out };
  }, [filtered]);

  const runExport = async (kind: 'pdf' | 'excel') => {
    if (exporting) return;
    Haptics.selectionAsync().catch(() => {});
    setExporting(kind);
    try {
      const payload = {
        userName: profile.name,
        wallets,
        transactions: filtered,
        categories,
        totalBalance,
      };
      if (kind === 'pdf') await exportTransactionsPDF(payload);
      else await exportTransactionsExcel(payload);
    } catch (err) {
      Alert.alert(
        `Gagal Export ${kind.toUpperCase()}`,
        err instanceof Error ? err.message : 'Terjadi kesalahan saat membuat laporan.',
      );
    } finally {
      setExporting(null);
    }
  };

  const labelOf = (options: PickerOption[], value: string) =>
    options.find((o) => o.value === value)?.label ?? '';

  const renderFilter = (kind: PickerKind, options: PickerOption[], value: string) => {
    const active = value !== 'all';
    return (
      <Pressable
        onPress={() => {
          Haptics.selectionAsync().catch(() => {});
          setPicker(kind);
        }}
        style={{
          height: 38,
          flexDirection: 'row',
          alignItems: 'center',
          borderRadius: 999,
          paddingHorizontal: 14,
          backgroundColor: active ? palette.lime : theme.surface,
          borderWidth: 1,
          borderColor: active ? palette.lime : theme.border,
          gap: 6,
        }}
      >
        <Txt w="semibold" tone={active ? 'onAccent' : 'primary'} style={{ fontSize: 12 }}>
          {labelOf(options, value)}
        </Txt>
        <ChevronDown size={14} color={active ? palette.onAccent : theme.muted} />
      </Pressable>
    );
  };

  const pickerConfig = {
    category: { title: 'Filter Kategori', options: categoryOptions, value: categoryId, set: setCategoryId },
    wallet: { title: 'Filter Dompet', options: walletOptions, value: walletId, set: setWalletId },
    month: { title: 'Filter Bulan', options: monthOptions, value: month, set: setMonth },
  } as const;
  const activePicker = picker ? pickerConfig[picker] : null;

  const header = (
    <Animated.View entering={FadeInDown.duration(350)}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flex: 1, marginRight: 10 }}>
          <Txt w="extrabold" style={{ fontSize: 24 }}>
            Riwayat Transaksi
          </Txt>
          <Txt tone="muted" style={{ fontSize: 13, marginTop: 2 }}>
            {filtered.length} transaksi ditemukan
          </Txt>
        </View>

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable
            onPress={() => runExport('pdf')}
            style={{
              height: 40,
              paddingHorizontal: 12,
              borderRadius: 14,
              backgroundColor: theme.surface,
              borderWidth: 1,
              borderColor: theme.border,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
            }}
          >
            {exporting === 'pdf' ? (
              <ActivityIndicator size="small" color={palette.lime} />
            ) : (
              <FileText size={16} color={palette.lime} />
            )}
            <Txt w="bold" style={{ fontSize: 12 }}>
              PDF
            </Txt>
          </Pressable>

          <Pressable
            onPress={() => runExport('excel')}
            style={{
              height: 40,
              paddingHorizontal: 12,
              borderRadius: 14,
              backgroundColor: theme.surface,
              borderWidth: 1,
              borderColor: theme.border,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
            }}
          >
            {exporting === 'excel' ? (
              <ActivityIndicator size="small" color={palette.lavender} />
            ) : (
              <FileSpreadsheet size={16} color={palette.lavender} />
            )}
            <Txt w="bold" style={{ fontSize: 12 }}>
              Excel
            </Txt>
          </Pressable>
        </View>
      </View>

      {/* Ringkasan Filter */}
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
        <View
          style={{
            flex: 1,
            backgroundColor: theme.surface,
            borderRadius: 20,
            padding: 14,
            borderWidth: 1,
            borderColor: theme.border,
          }}
        >
          <Txt tone="muted" style={{ fontSize: 11 }}>
            Total Masuk
          </Txt>
          <Txt w="extrabold" tone="lime" style={{ fontSize: 15, marginTop: 4 }} numberOfLines={1}>
            +{formatCurrency(totalIn)}
          </Txt>
        </View>
        <View
          style={{
            flex: 1,
            backgroundColor: theme.surface,
            borderRadius: 20,
            padding: 14,
            borderWidth: 1,
            borderColor: theme.border,
          }}
        >
          <Txt tone="muted" style={{ fontSize: 11 }}>
            Total Keluar
          </Txt>
          <Txt w="extrabold" tone="lavender" style={{ fontSize: 15, marginTop: 4 }} numberOfLines={1}>
            -{formatCurrency(totalOut)}
          </Txt>
        </View>
      </View>

      {/* Search */}
      <View
        style={{
          marginTop: 14,
          height: 48,
          flexDirection: 'row',
          alignItems: 'center',
          borderRadius: 999,
          paddingHorizontal: 16,
          backgroundColor: theme.surface,
          borderWidth: 1,
          borderColor: theme.border,
        }}
      >
        <Search size={18} color={theme.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Cari catatan, kategori, dompet…"
          placeholderTextColor={theme.muted}
          style={{
            flex: 1,
            marginLeft: 10,
            fontFamily: fonts.medium,
            fontSize: 14,
            color: theme.text,
            paddingVertical: 0,
          }}
        />
        {query ? (
          <Pressable onPress={() => setQuery('')} hitSlop={10}>
            <X size={16} color={theme.muted} />
          </Pressable>
        ) : null}
      </View>

      {/* Filter Chips */}
      <View style={{ marginTop: 12, marginBottom: 16, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {renderFilter('category', categoryOptions, categoryId)}
        {renderFilter('wallet', walletOptions, walletId)}
        {renderFilter('month', monthOptions, month)}
      </View>
    </Animated.View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <FlatList
        ref={listRef}
        data={filtered}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={header}
        ListFooterComponent={
          <ScreenFooter
            onScrollTop={() => listRef.current?.scrollToOffset({ offset: 0, animated: true })}
          />
        }
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: insets.top + 14 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View
            style={{
              backgroundColor: theme.surface,
              borderRadius: 24,
              padding: 32,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: theme.border,
            }}
          >
            <Txt tone="muted" style={{ fontSize: 14 }}>
              Tidak ada transaksi yang cocok.
            </Txt>
          </View>
        }
        renderItem={({ item, index }) => (
          <Animated.View
            entering={FadeInDown.delay(Math.min(index * 25, 250)).duration(300)}
            style={{
              marginBottom: 10,
              borderRadius: 22,
              paddingHorizontal: 14,
              backgroundColor: theme.surface,
              borderWidth: 1,
              borderColor: theme.border,
            }}
          >
            <TransactionItem
              tx={item}
              tone="theme"
              onEdit={() => {
                Haptics.selectionAsync().catch(() => {});
                setPendingEdit(item);
              }}
              onDelete={() => {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
                setPendingDelete(item);
              }}
            />
          </Animated.View>
        )}
      />

      {activePicker && (
        <PickerModal
          visible
          title={activePicker.title}
          options={activePicker.options}
          selected={activePicker.value}
          onSelect={activePicker.set}
          onClose={() => setPicker(null)}
        />
      )}

      <ConfirmDialog
        visible={pendingEdit !== null}
        title="Edit transaksi?"
        message="Kamu akan mengubah data transaksi ini. Saldo dompet akan dihitung ulang setelah disimpan."
        confirmLabel="Lanjut Edit"
        onCancel={() => setPendingEdit(null)}
        onConfirm={() => {
          if (pendingEdit) openEditSheet(pendingEdit);
          setPendingEdit(null);
        }}
      />

      <ConfirmDialog
        visible={pendingDelete !== null}
        title="Hapus transaksi?"
        message="Transaksi ini akan dihapus permanen dan saldo dompet akan disesuaikan kembali."
        confirmLabel="Hapus"
        destructive
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) deleteTransaction(pendingDelete.id);
          setPendingDelete(null);
        }}
      />
    </View>
  );
}