import React, { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronDown,
  FileSpreadsheet,
  FileText,
  RotateCcw,
  Search,
  X,
} from 'lucide-react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AnimatedNumber from '@/components/AnimatedNumber';
import ConfirmDialog from '@/components/ConfirmDialog';
import GlassCard from '@/components/GlassCard';
import PickerModal, { type PickerOption } from '@/components/PickerModal';
import ScreenFooter from '@/components/ScreenFooter';
import TransactionItem from '@/components/TransactionItem';
import Txt from '@/components/Txt';
import { fonts, palette } from '@/constants/theme';
import { useFinance } from '@/context/FinanceContext';
import type { Transaction, TransactionType } from '@/types/finance';
import { MONTHS_LONG, lastMonths, monthKey } from '@/utils/date';
import { exportTransactionsExcel, exportTransactionsPDF } from '@/utils/exportReports';

type PickerKind = 'category' | 'wallet' | 'month';
type TypeFilter = 'all' | TransactionType;

export default function TransactionsScreen() {
  const {
    transactions,
    categories,
    wallets,
    profile,
    totalBalance,
    theme,
    isDark,
    formatMoney,
    getCategory,
    getWallet,
    deleteTransaction,
    openEditSheet,
  } = useFinance();
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<Transaction>>(null);

  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [categoryId, setCategoryId] = useState('all');
  const [walletId, setWalletId] = useState('all');
  const [month, setMonth] = useState('all');
  const [picker, setPicker] = useState<PickerKind | null>(null);
  const [pendingEdit, setPendingEdit] = useState<Transaction | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Transaction | null>(null);
  const [pendingExport, setPendingExport] = useState<'pdf' | 'excel' | null>(null);
  const [exporting, setExporting] = useState<'pdf' | 'excel' | null>(null);

  const hasFilter =
    query.trim().length > 0 ||
    typeFilter !== 'all' ||
    categoryId !== 'all' ||
    walletId !== 'all' ||
    month !== 'all';

  const resetFilters = () => {
    Haptics.selectionAsync().catch(() => {});
    setQuery('');
    setTypeFilter('all');
    setCategoryId('all');
    setWalletId('all');
    setMonth('all');
  };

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
      if (typeFilter !== 'all' && t.type !== typeFilter) return false;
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
  }, [transactions, query, typeFilter, categoryId, walletId, month, getCategory, getWallet]);

  const { totalIn, totalOut } = useMemo(() => {
    let inc = 0;
    let out = 0;
    for (const t of filtered) {
      if (t.type === 'income') inc += t.amount;
      if (t.type === 'expense') out += t.amount;
    }
    return { totalIn: inc, totalOut: out };
  }, [filtered]);

  const requestExport = (kind: 'pdf' | 'excel') => {
    if (exporting) return;
    Haptics.selectionAsync().catch(() => {});
    if (filtered.length === 0) {
      Alert.alert(
        'Tidak ada data',
        'Tidak ada transaksi untuk diexport. Ubah filter atau tambahkan transaksi terlebih dahulu.',
      );
      return;
    }
    setPendingExport(kind);
  };

  const confirmExport = async () => {
    if (!pendingExport) return;
    const kind = pendingExport;
    setPendingExport(null);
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
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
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
          height: 36,
          flexDirection: 'row',
          alignItems: 'center',
          borderRadius: 999,
          paddingHorizontal: 13,
          backgroundColor: active ? theme.accent : theme.glassBg,
          borderWidth: 1,
          borderColor: active ? theme.accent : theme.glassBorder,
          gap: 5,
        }}
      >
        <Txt w="semibold" style={{ fontSize: 12, color: active ? '#FFFFFF' : theme.text }}>
          {labelOf(options, value)}
        </Txt>
        <ChevronDown size={14} color={active ? '#FFFFFF' : theme.muted} />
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
    <Animated.View entering={FadeInDown.duration(320)}>
      {/* Top Bar + Export Buttons (PDF Merah, Excel Hijau) */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flex: 1, marginRight: 10 }}>
          <Txt w="extrabold" style={{ fontSize: 25, color: theme.text, letterSpacing: -0.4 }}>
            Transaksi
          </Txt>
          <Txt style={{ fontSize: 12.5, color: theme.muted, marginTop: 2 }}>
            {filtered.length} catatan ditampilkan
          </Txt>
        </View>

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable
            onPress={() => requestExport('pdf')}
            style={({ pressed }) => ({
              height: 40,
              paddingHorizontal: 12,
              borderRadius: 13,
              backgroundColor: isDark ? 'rgba(239,68,68,0.16)' : 'rgba(220,38,38,0.10)',
              borderWidth: 1,
              borderColor: isDark ? 'rgba(239,68,68,0.36)' : 'rgba(220,38,38,0.28)',
              flexDirection: 'row',
              alignItems: 'center',
              gap: 5,
              opacity: pressed ? 0.72 : 1,
            })}
          >
            {exporting === 'pdf' ? (
              <ActivityIndicator size="small" color={palette.pdf} />
            ) : (
              <FileText size={15} color={palette.pdf} />
            )}
            <Txt w="bold" style={{ fontSize: 12, color: palette.pdf }}>
              PDF
            </Txt>
          </Pressable>

          <Pressable
            onPress={() => requestExport('excel')}
            style={({ pressed }) => ({
              height: 40,
              paddingHorizontal: 12,
              borderRadius: 13,
              backgroundColor: isDark ? 'rgba(22,163,74,0.16)' : 'rgba(22,163,74,0.10)',
              borderWidth: 1,
              borderColor: isDark ? 'rgba(22,163,74,0.36)' : 'rgba(22,163,74,0.28)',
              flexDirection: 'row',
              alignItems: 'center',
              gap: 5,
              opacity: pressed ? 0.72 : 1,
            })}
          >
            {exporting === 'excel' ? (
              <ActivityIndicator size="small" color={palette.excel} />
            ) : (
              <FileSpreadsheet size={15} color={palette.excel} />
            )}
            <Txt w="bold" style={{ fontSize: 12, color: palette.excel }}>
              Excel
            </Txt>
          </Pressable>
        </View>
      </View>

      {/* Summary Glass Strip (Animated Count-Up) */}
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
        <GlassCard radius={20} style={{ flex: 1 }} contentStyle={{ padding: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <ArrowDownLeft size={14} color={theme.accentText} />
            <Txt style={{ fontSize: 11, color: theme.muted }}>Total Masuk</Txt>
          </View>
          <AnimatedNumber
            value={totalIn}
            formatter={formatMoney}
            prefix="+"
            style={{ fontSize: 15.5, color: theme.accentText, marginTop: 6 }}
            numberOfLines={1}
          />
        </GlassCard>

        <GlassCard radius={20} style={{ flex: 1 }} contentStyle={{ padding: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <ArrowUpRight size={14} color={theme.dangerText} />
            <Txt style={{ fontSize: 11, color: theme.muted }}>Total Keluar</Txt>
          </View>
          <AnimatedNumber
            value={totalOut}
            formatter={formatMoney}
            prefix="-"
            style={{ fontSize: 15.5, color: theme.dangerText, marginTop: 6 }}
            numberOfLines={1}
          />
        </GlassCard>
      </View>

      {/* Search Glass Input */}
      <GlassCard
        radius={16}
        style={{ marginTop: 14 }}
        contentStyle={{
          height: 48,
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 14,
        }}
      >
        <Search size={17} color={theme.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Cari catatan, kategori, dompet…"
          placeholderTextColor={theme.muted}
          style={{
            flex: 1,
            marginLeft: 10,
            fontFamily: fonts.medium,
            fontSize: 13.5,
            color: theme.text,
            paddingVertical: 0,
          }}
        />
        {query ? (
          <Pressable onPress={() => setQuery('')} hitSlop={10}>
            <X size={16} color={theme.muted} />
          </Pressable>
        ) : null}
      </GlassCard>

      {/* Type Tabs */}
      <View style={{ flexDirection: 'row', gap: 7, marginTop: 12 }}>
        {(
          [
            { key: 'all', label: 'Semua' },
            { key: 'income', label: 'Masuk' },
            { key: 'expense', label: 'Keluar' },
            { key: 'transfer', label: 'Transfer' },
          ] as const
        ).map((tab) => {
          const active = typeFilter === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setTypeFilter(tab.key);
              }}
              style={{
                flex: 1,
                height: 35,
                borderRadius: 11,
                backgroundColor: active ? theme.accent : theme.glassBg,
                borderWidth: 1,
                borderColor: active ? theme.accent : theme.glassBorder,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Txt w="bold" style={{ fontSize: 11.5, color: active ? '#FFFFFF' : theme.muted }}>
                {tab.label}
              </Txt>
            </Pressable>
          );
        })}
      </View>

      {/* Filter Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingVertical: 12 }}
      >
        {renderFilter('category', categoryOptions, categoryId)}
        {renderFilter('wallet', walletOptions, walletId)}
        {renderFilter('month', monthOptions, month)}
        {hasFilter && (
          <Pressable
            onPress={resetFilters}
            style={{
              height: 36,
              flexDirection: 'row',
              alignItems: 'center',
              borderRadius: 999,
              paddingHorizontal: 13,
              backgroundColor: 'rgba(239,68,68,0.12)',
              borderWidth: 1,
              borderColor: 'rgba(239,68,68,0.28)',
              gap: 5,
            }}
          >
            <RotateCcw size={13} color={palette.danger} />
            <Txt w="bold" style={{ fontSize: 12, color: palette.danger }}>
              Reset
            </Txt>
          </Pressable>
        )}
      </ScrollView>
    </Animated.View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <LinearGradient
        colors={[theme.orbSecondary, 'transparent']}
        style={{ position: 'absolute', top: -70, left: -70, width: 260, height: 260, borderRadius: 130 }}
      />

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
          <GlassCard radius={24} contentStyle={{ padding: 34, alignItems: 'center' }}>
            <Txt w="bold" style={{ fontSize: 14, color: theme.text }}>
              Tidak ada transaksi yang cocok
            </Txt>
            <Txt style={{ fontSize: 12, color: theme.muted, marginTop: 4, textAlign: 'center' }}>
              Coba ubah filter atau kata kunci pencarian kamu.
            </Txt>
          </GlassCard>
        }
        renderItem={({ item, index }) => (
          <Animated.View
            entering={FadeInDown.delay(Math.min(index * 22, 220)).duration(280)}
            style={{ marginBottom: 10 }}
          >
            <GlassCard radius={20} contentStyle={{ paddingHorizontal: 14 }}>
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
            </GlassCard>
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

      {/* Validasi Export PDF / Excel */}
      <ConfirmDialog
        visible={pendingExport !== null}
        title={pendingExport === 'pdf' ? 'Export Laporan PDF?' : 'Export Laporan Excel?'}
        message={`Sebanyak ${filtered.length} transaksi (Masuk ${formatMoney(totalIn)} / Keluar ${formatMoney(totalOut)}) akan dibuat menjadi file ${pendingExport?.toUpperCase()}. Lanjutkan?`}
        confirmLabel={pendingExport === 'pdf' ? 'Buat PDF' : 'Buat Excel'}
        accentColor={pendingExport === 'pdf' ? palette.pdf : palette.excel}
        icon="info"
        onCancel={() => setPendingExport(null)}
        onConfirm={confirmExport}
      />

      {/* Validasi Edit */}
      <ConfirmDialog
        visible={pendingEdit !== null}
        title="Edit transaksi?"
        message="Saldo dompet akan otomatis dihitung ulang setelah perubahan disimpan."
        confirmLabel="Lanjut Edit"
        icon="info"
        onCancel={() => setPendingEdit(null)}
        onConfirm={() => {
          if (pendingEdit) openEditSheet(pendingEdit);
          setPendingEdit(null);
        }}
      />

      {/* Validasi Hapus */}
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