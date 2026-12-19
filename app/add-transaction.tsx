import React, { useMemo, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Banknote,
  Building2,
  Check,
  Pencil,
  Plus,
  Trash2,
  Wallet as WalletIcon,
  X,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Txt from '@/components/Txt';
import { ICONS, PICKABLE_ICONS } from '@/constants/icons';
import { fonts, palette } from '@/constants/theme';
import { WALLET_LOGOS, type WalletGroup } from '@/constants/walletLogos';
import { useFinance, type ManagedWallet } from '@/context/FinanceContext';
import type { IconKey, TransactionType } from '@/types/finance';

function WalletAvatar({ wallet, size = 34 }: { wallet: ManagedWallet; size?: number }) {
  const logo = WALLET_LOGOS[wallet.logoKey];
  if (logo) {
    return (
      <Image
        source={logo}
        resizeMode="cover"
        style={{
          width: size,
          height: size,
          borderRadius: size * 0.3,
          backgroundColor: '#FFFFFF',
        }}
      />
    );
  }
  const Icon =
    wallet.group === 'cash' ? Banknote : wallet.group === 'bank' ? Building2 : WalletIcon;
  const bg =
    wallet.group === 'cash'
      ? palette.lime
      : wallet.group === 'bank'
        ? palette.lavender
        : '#3B82F6';
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.3,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon size={size * 0.55} color={palette.onAccent} />
    </View>
  );
}

export default function AddTransactionScreen() {
  const params = useLocalSearchParams<{ type?: string }>();
  const initialType: TransactionType =
    params.type === 'income' || params.type === 'transfer' ? params.type : 'expense';

  const {
    wallets,
    addWallet,
    updateWallet,
    deleteWallet,
    categories,
    addCategory,
    updateCategory,
    removeCategory,
    addTransaction,
    theme,
    language,
    formatMoney,
  } = useFinance();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [type, setType] = useState<TransactionType>(initialType);
  const [amountText, setAmountText] = useState('');
  const [note, setNote] = useState('');
  const [walletId, setWalletId] = useState(wallets[0]?.id ?? '');
  const [toWalletId, setToWalletId] = useState(wallets[1]?.id ?? wallets[0]?.id ?? '');
  const [categoryId, setCategoryId] = useState('');

  // Modal CRUD Dompet
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [editingWalletId, setEditingWalletId] = useState<string | null>(null);
  const [wName, setWName] = useState('');
  const [wGroup, setWGroup] = useState<WalletGroup>('ewallet');
  const [wOpening, setWOpening] = useState('');

  // Modal CRUD Kategori
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [cName, setCName] = useState('');
  const [cIcon, setCIcon] = useState<IconKey>('coffee');

  const groupedWallets = useMemo(
    () => ({
      cash: wallets.filter((w) => w.group === 'cash'),
      ewallet: wallets.filter((w) => w.group === 'ewallet'),
      bank: wallets.filter((w) => w.group === 'bank'),
    }),
    [wallets],
  );

  const filteredCategories = useMemo(
    () => categories.filter((c) => c.type === (type === 'income' ? 'income' : 'expense')),
    [categories, type],
  );

  const selectedCategoryId = filteredCategories.some((c) => c.id === categoryId)
    ? categoryId
    : (filteredCategories[0]?.id ?? '');

  const numericAmount = Number(amountText.replace(/\D/g, '')) || 0;

  const openNewWallet = () => {
    setEditingWalletId(null);
    setWName('');
    setWGroup('ewallet');
    setWOpening('');
    setWalletModalOpen(true);
  };

  const openEditWallet = (w: ManagedWallet) => {
    setEditingWalletId(w.id);
    setWName(w.name);
    setWGroup(w.group);
    setWOpening(String(w.openingBalance ?? 0));
    setWalletModalOpen(true);
  };

  const submitWallet = () => {
    if (!wName.trim()) {
      Alert.alert(t('walletName'), t('catEmptyError'));
      return;
    }
    const opening = Number(wOpening.replace(/\D/g, '')) || 0;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    if (editingWalletId) {
      updateWallet(editingWalletId, { name: wName, group: wGroup, openingBalance: opening });
    } else {
      addWallet({ name: wName, group: wGroup, openingBalance: opening });
    }
    setWalletModalOpen(false);
  };

  const openNewCategory = () => {
    setEditingCatId(null);
    setCName('');
    setCIcon('coffee');
    setCatModalOpen(true);
  };

  const openEditCategory = (id: string, name: string, icon: IconKey) => {
    setEditingCatId(id);
    setCName(name);
    setCIcon(icon);
    setCatModalOpen(true);
  };

  const submitCategory = () => {
    const clean = cName.trim();
    if (!clean) {
      Alert.alert(t('categories'), t('catEmptyError'));
      return;
    }
    const catType: 'expense' | 'income' = type === 'income' ? 'income' : 'expense';
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    if (editingCatId) {
      updateCategory(editingCatId, { name: clean, icon: cIcon, type: catType });
    } else {
      addCategory({ name: clean, icon: cIcon, type: catType });
    }
    setCatModalOpen(false);
  };

  const handleSave = () => {
    if (numericAmount <= 0) {
      Alert.alert(t('invalidAmountTitle'), t('invalidAmountMsg'));
      return;
    }
    if (!walletId) {
      Alert.alert(t('invalidWalletTitle'), t('invalidWalletMsg'));
      return;
    }
    if (type === 'transfer' && (!toWalletId || toWalletId === walletId)) {
      Alert.alert(t('invalidTransferTitle'), t('invalidTransferMsg'));
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    addTransaction({
      type,
      amount: numericAmount,
      note: note.trim() || (type === 'transfer' ? t('transfer') : ''),
      date: new Date().toISOString(),
      walletId,
      toWalletId: type === 'transfer' ? toWalletId : undefined,
      categoryId: type === 'transfer' ? undefined : selectedCategoryId,
    });
    router.back();
  };

  const renderWalletGroup = (
    title: string,
    items: ManagedWallet[],
    selectedId: string,
    onSelect: (id: string) => void,
    disabledId?: string,
  ) => {
    if (items.length === 0) return null;
    return (
      <View style={{ marginBottom: 12 }}>
        <Txt w="bold" tone="muted" style={{ fontSize: 11, letterSpacing: 0.8, marginBottom: 8 }}>
          {title.toUpperCase()}
        </Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {items.map((w) => {
            const disabled = w.id === disabledId;
            const active = w.id === selectedId && !disabled;
            return (
              <Pressable
                key={w.id}
                disabled={disabled}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  onSelect(w.id);
                }}
                onLongPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  openEditWallet(w);
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  borderRadius: 18,
                  minWidth: '47%',
                  flex: 1,
                  opacity: disabled ? 0.35 : 1,
                  backgroundColor: active
                    ? selectedId === toWalletId && disabledId
                      ? palette.lavender
                      : palette.lime
                    : theme.surface,
                  borderWidth: 1,
                  borderColor: active
                    ? selectedId === toWalletId && disabledId
                      ? palette.lavender
                      : palette.lime
                    : theme.border,
                }}
              >
                <WalletAvatar wallet={w} size={34} />
                <View style={{ flex: 1 }}>
                  <Txt w="bold" tone={active ? 'onAccent' : 'primary'} style={{ fontSize: 13 }} numberOfLines={1}>
                    {w.name}
                  </Txt>
                  <Txt tone={active ? 'onAccentMuted' : 'muted'} style={{ fontSize: 11 }} numberOfLines={1}>
                    {formatMoney(w.balance)}
                  </Txt>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Header */}
      <View
        style={{
          paddingTop: insets.top + 10,
          paddingBottom: 12,
          paddingHorizontal: 20,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottomWidth: 1,
          borderBottomColor: theme.border,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Pressable
            onPress={() => router.back()}
            style={{
              height: 40,
              width: 40,
              borderRadius: 20,
              backgroundColor: theme.surface,
              borderWidth: 1,
              borderColor: theme.border,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ArrowLeft size={20} color={theme.text} />
          </Pressable>
          <View>
            <Txt w="extrabold" style={{ fontSize: 20 }}>
              {type === 'income'
                ? t('addTxIncomeTitle')
                : type === 'transfer'
                  ? t('addTxTransferTitle')
                  : t('addTxExpenseTitle')}
            </Txt>
            <Txt tone="muted" style={{ fontSize: 12 }}>
              {t('addTxSub')}
            </Txt>
          </View>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 20, paddingBottom: 42, gap: 18 }}
      >
        {/* Segmented Tabs */}
        <Animated.View
          entering={FadeInDown.duration(260)}
          style={{
            flexDirection: 'row',
            backgroundColor: theme.surface,
            borderRadius: 999,
            padding: 4,
            borderWidth: 1,
            borderColor: theme.border,
          }}
        >
          {(['expense', 'income', 'transfer'] as const).map((k) => {
            const active = type === k;
            return (
              <Pressable
                key={k}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setType(k);
                }}
                style={{
                  flex: 1,
                  height: 40,
                  borderRadius: 999,
                  backgroundColor: active
                    ? k === 'transfer'
                      ? palette.lavender
                      : palette.lime
                    : 'transparent',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Txt w="bold" tone={active ? 'onAccent' : 'muted'} style={{ fontSize: 12 }}>
                  {k === 'expense' ? t('expense') : k === 'income' ? t('income') : t('transfer')}
                </Txt>
              </Pressable>
            );
          })}
        </Animated.View>

        {/* Input Nominal */}
        <Animated.View
          entering={FadeInDown.delay(40).duration(260)}
          style={{
            backgroundColor: theme.surface,
            borderRadius: 24,
            padding: 20,
            borderWidth: 1,
            borderColor: theme.border,
          }}
        >
          <Txt tone="muted" w="semibold" style={{ fontSize: 12 }}>
            {t('amountLabel')} ({language === 'en' ? 'IDR Base → USD' : 'Rp'})
          </Txt>
          <TextInput
            value={amountText}
            onChangeText={(v) => setAmountText(v.replace(/\D/g, ''))}
            keyboardType="numeric"
            placeholder="0"
            placeholderTextColor={theme.muted}
            style={{
              marginTop: 8,
              fontFamily: fonts.extrabold,
              fontSize: 32,
              color: type === 'income' ? palette.lime : theme.text,
              paddingVertical: 0,
            }}
          />
          {numericAmount > 0 && (
            <Txt tone="muted" style={{ fontSize: 12, marginTop: 6 }}>
              {formatMoney(numericAmount)}
            </Txt>
          )}
        </Animated.View>

        {/* Pilih Dompet + Tombol Tambah/CRUD Dompet */}
        <Animated.View entering={FadeInDown.delay(80).duration(260)}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <Txt w="bold" style={{ fontSize: 15 }}>
              {type === 'transfer' ? t('fromWallet') : t('selectWallet')}
            </Txt>
            <Pressable
              onPress={openNewWallet}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: theme.surface,
                borderWidth: 1,
                borderColor: theme.border,
              }}
            >
              <Plus size={14} color={palette.lime} />
              <Txt w="bold" tone="lime" style={{ fontSize: 11 }}>
                {t('addWallet')}
              </Txt>
            </Pressable>
          </View>

          {renderWalletGroup(t('groupCash'), groupedWallets.cash, walletId, setWalletId)}
          {renderWalletGroup(t('groupEwallet'), groupedWallets.ewallet, walletId, setWalletId)}
          {renderWalletGroup(t('groupBank'), groupedWallets.bank, walletId, setWalletId)}
        </Animated.View>

        {/* Dompet Tujuan Khusus Transfer */}
        {type === 'transfer' && (
          <Animated.View entering={FadeInDown.delay(110).duration(260)}>
            <Txt w="bold" style={{ fontSize: 15, marginBottom: 10 }}>
              {t('toWallet')}
            </Txt>
            {renderWalletGroup(t('groupCash'), groupedWallets.cash, toWalletId, setToWalletId, walletId)}
            {renderWalletGroup(t('groupEwallet'), groupedWallets.ewallet, toWalletId, setToWalletId, walletId)}
            {renderWalletGroup(t('groupBank'), groupedWallets.bank, toWalletId, setToWalletId, walletId)}
          </Animated.View>
        )}

        {/* Kategori + CRUD Kategori Langsung */}
        {type !== 'transfer' && (
          <Animated.View entering={FadeInDown.delay(120).duration(260)}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <Txt w="bold" style={{ fontSize: 15 }}>
                {t('selectCategory')}
              </Txt>
              <Pressable
                onPress={openNewCategory}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 999,
                  backgroundColor: theme.surface,
                  borderWidth: 1,
                  borderColor: theme.border,
                }}
              >
                <Plus size={14} color={palette.lavender} />
                <Txt w="bold" tone="lavender" style={{ fontSize: 11 }}>
                  {t('add')}
                </Txt>
              </Pressable>
            </View>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {filteredCategories.map((c) => {
                const Icon = ICONS[c.icon];
                const active = c.id === selectedCategoryId;
                return (
                  <Pressable
                    key={c.id}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      setCategoryId(c.id);
                    }}
                    onLongPress={() => {
                      if (!c.custom) return;
                      openEditCategory(c.id, c.name, c.icon);
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 7,
                      paddingHorizontal: 13,
                      paddingVertical: 9,
                      borderRadius: 999,
                      backgroundColor: active ? palette.lavender : theme.surface,
                      borderWidth: 1,
                      borderColor: active ? palette.lavender : theme.border,
                    }}
                  >
                    <Icon size={15} color={active ? palette.onAccent : theme.muted} />
                    <Txt w="semibold" tone={active ? 'onAccent' : 'primary'} style={{ fontSize: 13 }}>
                      {c.name}
                    </Txt>
                  </Pressable>
                );
              })}
            </View>
          </Animated.View>
        )}

        {/* Catatan */}
        <Animated.View entering={FadeInDown.delay(150).duration(260)}>
          <Txt w="bold" style={{ fontSize: 15, marginBottom: 8 }}>
            {t('noteLabel')}
          </Txt>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder={t('notePlaceholder')}
            placeholderTextColor={theme.muted}
            style={{
              height: 50,
              borderRadius: 18,
              paddingHorizontal: 16,
              backgroundColor: theme.surface,
              borderWidth: 1,
              borderColor: theme.border,
              color: theme.text,
              fontFamily: fonts.medium,
            }}
          />
        </Animated.View>

        {/* Tombol Simpan */}
        <Pressable
          onPress={handleSave}
          style={{
            marginTop: 6,
            height: 54,
            borderRadius: 999,
            backgroundColor: palette.lime,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
          }}
        >
          {type === 'income' ? (
            <ArrowDownLeft size={20} color={palette.onAccent} strokeWidth={2.6} />
          ) : type === 'transfer' ? (
            <ArrowLeftRight size={19} color={palette.onAccent} strokeWidth={2.5} />
          ) : (
            <ArrowUpRight size={20} color={palette.onAccent} strokeWidth={2.6} />
          )}
          <Txt w="extrabold" tone="onAccent" style={{ fontSize: 15 }}>
            {t('saveTransaction')}
          </Txt>
          <Check size={18} color={palette.onAccent} strokeWidth={2.6} />
        </Pressable>
      </ScrollView>

      {/* MODAL CRUD DOMPET */}
      <Modal
        visible={walletModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setWalletModalOpen(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.6)',
            justifyContent: 'center',
            paddingHorizontal: 20,
          }}
        >
          <View
            style={{
              backgroundColor: theme.surface,
              borderRadius: 26,
              padding: 20,
              borderWidth: 1,
              borderColor: theme.border,
            }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <Txt w="extrabold" style={{ fontSize: 18 }}>
                {editingWalletId ? t('editWallet') : t('addWallet')}
              </Txt>
              <Pressable onPress={() => setWalletModalOpen(false)}>
                <X size={20} color={theme.muted} />
              </Pressable>
            </View>

            <TextInput
              value={wName}
              onChangeText={setWName}
              placeholder={t('walletNamePlaceholder')}
              placeholderTextColor={theme.muted}
              style={{
                height: 46,
                borderRadius: 14,
                paddingHorizontal: 14,
                backgroundColor: theme.bg,
                borderWidth: 1,
                borderColor: theme.border,
                color: theme.text,
                fontFamily: fonts.medium,
                marginBottom: 12,
              }}
            />

            <TextInput
              value={wOpening}
              onChangeText={(v) => setWOpening(v.replace(/\D/g, ''))}
              keyboardType="numeric"
              placeholder={t('openingBalance')}
              placeholderTextColor={theme.muted}
              style={{
                height: 46,
                borderRadius: 14,
                paddingHorizontal: 14,
                backgroundColor: theme.bg,
                borderWidth: 1,
                borderColor: theme.border,
                color: theme.text,
                fontFamily: fonts.bold,
                marginBottom: 12,
              }}
            />

            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
              {(['cash', 'ewallet', 'bank'] as const).map((g) => {
                const active = wGroup === g;
                return (
                  <Pressable
                    key={g}
                    onPress={() => setWGroup(g)}
                    style={{
                      flex: 1,
                      paddingVertical: 9,
                      borderRadius: 999,
                      alignItems: 'center',
                      backgroundColor: active ? palette.lime : theme.bg,
                      borderWidth: 1,
                      borderColor: active ? palette.lime : theme.border,
                    }}
                  >
                    <Txt w="bold" tone={active ? 'onAccent' : 'muted'} style={{ fontSize: 11 }}>
                      {g === 'cash' ? t('groupCash') : g === 'ewallet' ? t('groupEwallet') : 'Bank'}
                    </Txt>
                  </Pressable>
                );
              })}
            </View>

            <View style={{ flexDirection: 'row', gap: 10 }}>
              {editingWalletId && wallets.find((w) => w.id === editingWalletId)?.custom && (
                <Pressable
                  onPress={() => {
                    deleteWallet(editingWalletId);
                    setWalletModalOpen(false);
                  }}
                  style={{
                    height: 46,
                    width: 46,
                    borderRadius: 23,
                    backgroundColor: 'rgba(239,68,68,0.16)',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Trash2 size={18} color={palette.danger} />
                </Pressable>
              )}
              <Pressable
                onPress={submitWallet}
                style={{
                  flex: 1,
                  height: 46,
                  borderRadius: 999,
                  backgroundColor: palette.lime,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Txt w="extrabold" tone="onAccent">
                  {t('save')}
                </Txt>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL CRUD KATEGORI */}
      <Modal
        visible={catModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setCatModalOpen(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.6)',
            justifyContent: 'center',
            paddingHorizontal: 20,
          }}
        >
          <View
            style={{
              backgroundColor: theme.surface,
              borderRadius: 26,
              padding: 20,
              borderWidth: 1,
              borderColor: theme.border,
            }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <Txt w="extrabold" style={{ fontSize: 18 }}>
                {editingCatId ? t('editCategory') : t('addCategory')}
              </Txt>
              <Pressable onPress={() => setCatModalOpen(false)}>
                <X size={20} color={theme.muted} />
              </Pressable>
            </View>

            <TextInput
              value={cName}
              onChangeText={setCName}
              placeholder={t('categoryPlaceholder')}
              placeholderTextColor={theme.muted}
              style={{
                height: 46,
                borderRadius: 14,
                paddingHorizontal: 14,
                backgroundColor: theme.bg,
                borderWidth: 1,
                borderColor: theme.border,
                color: theme.text,
                fontFamily: fonts.medium,
                marginBottom: 12,
              }}
            />

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
              {PICKABLE_ICONS.map((k) => {
                const Icon = ICONS[k];
                const active = cIcon === k;
                return (
                  <Pressable
                    key={k}
                    onPress={() => setCIcon(k)}
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      backgroundColor: active ? palette.lavender : theme.bg,
                      borderWidth: 1,
                      borderColor: active ? palette.lavender : theme.border,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Icon size={18} color={active ? palette.onAccent : theme.muted} />
                  </Pressable>
                );
              })}
            </View>

            <View style={{ flexDirection: 'row', gap: 10 }}>
              {editingCatId && (
                <Pressable
                  onPress={() => {
                    removeCategory(editingCatId);
                    setCatModalOpen(false);
                  }}
                  style={{
                    height: 46,
                    width: 46,
                    borderRadius: 23,
                    backgroundColor: 'rgba(239,68,68,0.16)',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Trash2 size={18} color={palette.danger} />
                </Pressable>
              )}
              <Pressable
                onPress={submitCategory}
                style={{
                  flex: 1,
                  height: 46,
                  borderRadius: 999,
                  backgroundColor: palette.lime,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Txt w="extrabold" tone="onAccent">
                  {editingCatId ? t('saveChanges') : t('add')}
                </Txt>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}