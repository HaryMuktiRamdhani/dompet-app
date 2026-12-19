import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { Banknote, Landmark, Smartphone, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ICONS } from '@/constants/icons';
import { fonts, palette } from '@/constants/theme';
import { useFinance } from '@/context/FinanceContext';
import type { TransactionInput, TransactionType, Wallet } from '@/types/finance';
import { formatNumber } from '@/utils/formatCurrency';
import Txt from './Txt';

const QUICK_AMOUNTS = [
  { label: '5rb', value: 5_000 },
  { label: '10rb', value: 10_000 },
  { label: '20rb', value: 20_000 },
  { label: '50rb', value: 50_000 },
];

const TYPES: { key: TransactionType; label: string }[] = [
  { key: 'expense', label: 'Keluar' },
  { key: 'income', label: 'Masuk' },
  { key: 'transfer', label: 'Transfer' },
];

const WALLET_ICON = { cash: Banknote, ewallet: Smartphone, bank: Landmark };

export default function AddTransactionSheet() {
  const {
    sheet,
    closeSheet,
    wallets,
    categories,
    addTransaction,
    updateTransaction,
    theme,
  } = useFinance();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();

  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState('');
  const [walletId, setWalletId] = useState('');
  const [toWalletId, setToWalletId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const editing = sheet.editing;

  // Isi form setiap kali sheet dibuka (mode tambah atau edit).
  useEffect(() => {
    if (!sheet.visible) return;
    setError('');
    if (editing) {
      setType(editing.type);
      setAmount(String(editing.amount));
      setWalletId(editing.walletId);
      setToWalletId(
        editing.toWalletId ?? wallets.find((w) => w.id !== editing.walletId)?.id ?? '',
      );
      setCategoryId(
        editing.categoryId ??
          categories.find((c) => c.type === (editing.type === 'income' ? 'income' : 'expense'))
            ?.id ??
          '',
      );
      setNote(editing.note);
    } else {
      const t = sheet.initialType;
      const first = wallets[0]?.id ?? '';
      setType(t);
      setAmount('');
      setWalletId(first);
      setToWalletId(wallets.find((w) => w.id !== first)?.id ?? '');
      setCategoryId(categories.find((c) => c.type === (t === 'income' ? 'income' : 'expense'))?.id ?? '');
      setNote('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheet.visible, sheet.editing, sheet.initialType]);

  const amountNumber = amount ? parseInt(amount, 10) : 0;
  const categoryType = type === 'income' ? 'income' : 'expense';
  const visibleCategories = categories.filter((c) => c.type === categoryType);
  const accent = type === 'income' ? palette.lime : palette.lavender;

  const changeType = (next: TransactionType) => {
    setType(next);
    setError('');
    if (next !== 'transfer') {
      const current = categories.find((c) => c.id === categoryId);
      if (!current || current.type !== next) {
        setCategoryId(categories.find((c) => c.type === next)?.id ?? '');
      }
    } else if (toWalletId === walletId) {
      setToWalletId(wallets.find((w) => w.id !== walletId)?.id ?? '');
    }
  };

  const changeFromWallet = (id: string) => {
    setWalletId(id);
    if (toWalletId === id) {
      setToWalletId(wallets.find((w) => w.id !== id)?.id ?? '');
    }
  };

  const addQuick = (value: number) => {
    setAmount(String(amountNumber + value));
    setError('');
  };

  const save = () => {
    if (!amountNumber || amountNumber <= 0) {
      setError('Masukkan nominal lebih dari 0.');
      return;
    }
    if (!walletId) {
      setError('Pilih dompet terlebih dahulu.');
      return;
    }
    if (type === 'transfer') {
      if (!toWalletId || toWalletId === walletId) {
        setError('Pilih dompet tujuan yang berbeda.');
        return;
      }
    } else if (!categoryId) {
      setError('Pilih kategori.');
      return;
    }

    const payload: TransactionInput = {
      type,
      amount: amountNumber,
      walletId,
      toWalletId: type === 'transfer' ? toWalletId : undefined,
      categoryId: type === 'transfer' ? undefined : categoryId,
      note: note.trim(),
      date: editing?.date ?? new Date().toISOString(),
    };

    if (editing) updateTransaction(editing.id, payload);
    else addTransaction(payload);
    closeSheet();
  };

  const renderWalletChip = (
    w: Wallet,
    selected: boolean,
    onPress: () => void,
    disabled = false,
  ) => {
    const Icon = WALLET_ICON[w.kind];
    return (
      <Pressable
        key={w.id}
        onPress={onPress}
        disabled={disabled}
        className="flex-row items-center rounded-full px-4 py-2.5"
        style={{
          backgroundColor: selected ? palette.lime : theme.bg,
          borderWidth: 1,
          borderColor: selected ? palette.lime : theme.border,
          opacity: disabled ? 0.35 : 1,
        }}
      >
        <Icon size={15} color={selected ? palette.onAccent : theme.muted} />
        <Txt w="semibold" tone={selected ? 'onAccent' : 'primary'} className="ml-2 text-[13px]">
          {w.name}
        </Txt>
      </Pressable>
    );
  };

  return (
    <Modal
      visible={sheet.visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={closeSheet}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Pressable
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' }}
          onPress={closeSheet}
        />
        <View
          style={{
            backgroundColor: theme.surface,
            borderTopLeftRadius: 32,
            borderTopRightRadius: 32,
            maxHeight: height * 0.92,
            paddingBottom: insets.bottom + 12,
          }}
        >
          <ScrollView
            style={{ flexGrow: 0 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 }}
          >
            <View className="items-center">
              <View className="h-1 w-10 rounded-full" style={{ backgroundColor: theme.border }} />
            </View>

            <View className="mt-3 flex-row items-center justify-between">
              <Txt w="bold" className="text-lg">
                {editing ? 'Edit Transaksi' : 'Tambah Transaksi'}
              </Txt>
              <Pressable
                onPress={closeSheet}
                hitSlop={10}
                className="h-9 w-9 items-center justify-center rounded-full"
                style={{ backgroundColor: theme.bg }}
              >
                <X size={18} color={theme.text} />
              </Pressable>
            </View>

            {/* Tab jenis transaksi */}
            <View
              className="mt-4 flex-row rounded-full p-1"
              style={{ backgroundColor: theme.bg }}
            >
              {TYPES.map((t) => {
                const active = t.key === type;
                return (
                  <Pressable
                    key={t.key}
                    onPress={() => changeType(t.key)}
                    className="h-10 flex-1 items-center justify-center rounded-full"
                    style={{ backgroundColor: active ? palette.lime : 'transparent' }}
                  >
                    <Txt w="bold" tone={active ? 'onAccent' : 'muted'} className="text-sm">
                      {t.label}
                    </Txt>
                  </Pressable>
                );
              })}
            </View>

            {/* Nominal */}
            <View className="mt-5 flex-row items-end">
              <Txt w="bold" tone="muted" className="mb-2 mr-2 text-2xl">
                Rp
              </Txt>
              <TextInput
                value={amountNumber ? formatNumber(amountNumber) : ''}
                onChangeText={(text) => {
                  setAmount(text.replace(/\D/g, '').replace(/^0+/, '').slice(0, 12));
                  setError('');
                }}
                placeholder="0"
                placeholderTextColor={theme.muted}
                keyboardType="number-pad"
                style={{
                  flex: 1,
                  fontFamily: fonts.extrabold,
                  fontSize: 38,
                  color: theme.text,
                  paddingVertical: 0,
                }}
              />
            </View>

            <View className="mt-3 flex-row gap-2">
              {QUICK_AMOUNTS.map((q) => (
                <Pressable
                  key={q.label}
                  onPress={() => addQuick(q.value)}
                  className="flex-1 items-center rounded-full py-2"
                  style={{ backgroundColor: theme.bg, borderWidth: 1, borderColor: theme.border }}
                >
                  <Txt w="semibold" className="text-[13px]">
                    +{q.label}
                  </Txt>
                </Pressable>
              ))}
            </View>

            {/* Dompet */}
            <Txt w="semibold" tone="muted" className="mb-2 mt-5 text-xs">
              {type === 'transfer' ? 'Dari dompet' : 'Dompet'}
            </Txt>
            <View className="flex-row flex-wrap gap-2">
              {wallets.map((w) => renderWalletChip(w, w.id === walletId, () => changeFromWallet(w.id)))}
            </View>

            {type === 'transfer' ? (
              <>
                <Txt w="semibold" tone="muted" className="mb-2 mt-4 text-xs">
                  Ke dompet
                </Txt>
                <View className="flex-row flex-wrap gap-2">
                  {wallets.map((w) =>
                    renderWalletChip(
                      w,
                      w.id === toWalletId,
                      () => setToWalletId(w.id),
                      w.id === walletId,
                    ),
                  )}
                </View>
              </>
            ) : (
              <>
                <Txt w="semibold" tone="muted" className="mb-2 mt-5 text-xs">
                  Kategori
                </Txt>
                <View className="flex-row flex-wrap">
                  {visibleCategories.map((c) => {
                    const Icon = ICONS[c.icon];
                    const active = c.id === categoryId;
                    return (
                      <Pressable
                        key={c.id}
                        onPress={() => setCategoryId(c.id)}
                        className="items-center pb-3"
                        style={{ width: '25%' }}
                      >
                        <View
                          className="h-12 w-12 items-center justify-center rounded-full"
                          style={{
                            backgroundColor: active ? accent : theme.bg,
                            borderWidth: 1,
                            borderColor: active ? accent : theme.border,
                          }}
                        >
                          <Icon size={20} color={active ? palette.onAccent : theme.muted} />
                        </View>
                        <Txt
                          w={active ? 'bold' : 'medium'}
                          tone={active ? 'primary' : 'muted'}
                          className="mt-1.5 text-[11px]"
                          numberOfLines={1}
                        >
                          {c.name}
                        </Txt>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            )}

            {/* Catatan */}
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="Catatan (opsional)"
              placeholderTextColor={theme.muted}
              maxLength={60}
              style={{
                marginTop: 8,
                height: 48,
                borderRadius: 24,
                paddingHorizontal: 18,
                backgroundColor: theme.bg,
                borderWidth: 1,
                borderColor: theme.border,
                fontFamily: fonts.medium,
                fontSize: 14,
                color: theme.text,
              }}
            />

            {error ? (
              <Txt w="semibold" tone="danger" className="mt-3 text-center text-[13px]">
                {error}
              </Txt>
            ) : null}
          </ScrollView>

          <View className="px-5 pt-2">
            <Pressable
              onPress={save}
              className="h-14 items-center justify-center rounded-full"
              style={{ backgroundColor: palette.lime }}
            >
              <Txt w="extrabold" tone="onAccent" className="text-base">
                {editing ? 'Simpan Perubahan' : 'Simpan Transaksi'}
              </Txt>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
