import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  type PressableProps,
  ScrollView,
  type StyleProp,
  StyleSheet,
  TextInput,
  View,
  type ViewStyle,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Check,
  FileText,
  Pencil,
  Plus,
  SlidersHorizontal,
  Tag,
  Trash2,
  Wallet,
  X,
} from 'lucide-react-native';
import Animated, {
  Easing,
  FadeInDown,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AddWalletModal from '@/components/AddWalletModal';
import GlassCard from '@/components/GlassCard';
import StackedWalletDeck from '@/components/StackedWalletDeck';
import Txt from '@/components/Txt';
import WalletBadge from '@/components/WalletBadge';
import { fonts, palette } from '@/constants/theme';
import { useFinance, type ManagedWallet } from '@/context/FinanceContext';
import type { Category, TransactionType } from '@/types/finance';

/* ================================================================== */
/*  Types & helpers                                                    */
/* ================================================================== */

type AppTheme = ReturnType<typeof useFinance>['theme'];

interface ValidationState {
  message: string;
  actionLabel: string;
  onAction: () => void;
}

const haptic = () => Haptics.selectionAsync().catch(() => {});
const APressable = Animated.createAnimatedComponent(Pressable);

const QUICK_AMOUNTS = [10_000, 20_000, 50_000, 100_000];

function formatThousands(raw: string): string {
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) return '';
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/* ================================================================== */
/*  Reusable UI                                                        */
/* ================================================================== */

type PressableScaleProps = Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
  scaleTo?: number;
};

function PressableScale({ children, onPress, style, scaleTo = 0.95, ...rest }: PressableScaleProps) {
  const scale = useSharedValue(1);
  const aStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <APressable
      {...rest}
      onPress={(e) => {
        haptic();
        onPress?.(e);
      }}
      onPressIn={() => {
        scale.value = withSpring(scaleTo, { damping: 15, stiffness: 320 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 12, stiffness: 260 });
      }}
      style={[style, aStyle]}
    >
      {children}
    </APressable>
  );
}

function ValidationBanner({
  state,
  onDismiss,
  theme,
}: {
  state: ValidationState;
  onDismiss: () => void;
  theme: AppTheme;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        padding: 12,
        borderRadius: 16,
        backgroundColor: `${palette.danger}16`,
        borderWidth: 1,
        borderColor: `${palette.danger}45`,
      }}
    >
      <View
        style={{
          width: 32,
          height: 32,
          borderRadius: 10,
          backgroundColor: `${palette.danger}22`,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <AlertCircle size={16} color={palette.danger} />
      </View>
      <View style={{ flex: 1, gap: 6 }}>
        <Txt w="bold" style={{ fontSize: 12.5, color: theme.text, lineHeight: 17 }}>
          {state.message}
        </Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <PressableScale
            onPress={() => {
              state.onAction();
              onDismiss();
            }}
            scaleTo={0.93}
          >
            <View
              style={{
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 10,
                backgroundColor: palette.danger,
              }}
            >
              <Txt w="extrabold" style={{ fontSize: 11.5, color: '#FFFFFF' }}>
                {state.actionLabel}
              </Txt>
            </View>
          </PressableScale>
          <PressableScale onPress={onDismiss} scaleTo={0.93}>
            <View
              style={{
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 10,
                backgroundColor: 'rgba(127,127,127,0.14)',
              }}
            >
              <Txt w="bold" style={{ fontSize: 11.5, color: theme.muted }}>
                Tutup
              </Txt>
            </View>
          </PressableScale>
        </View>
      </View>
    </View>
  );
}

function InlineConfirmBox({
  title,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  theme,
}: {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  theme: AppTheme;
}) {
  return (
    <View
      style={{
        marginTop: 12,
        padding: 14,
        borderRadius: 20,
        backgroundColor: `${palette.danger}14`,
        borderWidth: 1,
        borderColor: `${palette.danger}48`,
        gap: 10,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
        <View
          style={{
            width: 34,
            height: 34,
            borderRadius: 11,
            backgroundColor: `${palette.danger}24`,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Trash2 size={16} color={palette.danger} />
        </View>
        <View style={{ flex: 1 }}>
          <Txt w="extrabold" style={{ fontSize: 14, color: theme.text }}>
            {title}
          </Txt>
          <Txt style={{ fontSize: 12, color: theme.muted, marginTop: 2, lineHeight: 17 }}>
            {message}
          </Txt>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <PressableScale onPress={onCancel} scaleTo={0.95} style={{ flex: 1 }}>
          <View
            style={{
              height: 42,
              borderRadius: 12,
              backgroundColor: 'rgba(127,127,127,0.16)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Txt w="bold" style={{ fontSize: 13, color: theme.text }}>
              {cancelLabel}
            </Txt>
          </View>
        </PressableScale>
        <PressableScale onPress={onConfirm} scaleTo={0.95} style={{ flex: 1 }}>
          <View
            style={{
              height: 42,
              borderRadius: 12,
              backgroundColor: palette.danger,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Txt w="extrabold" style={{ fontSize: 13, color: '#FFFFFF' }}>
              {confirmLabel}
            </Txt>
          </View>
        </PressableScale>
      </View>
    </View>
  );
}

function SectionLabel({
  theme,
  text,
  right,
}: {
  theme: AppTheme;
  text: string;
  right?: React.ReactNode;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 8,
        paddingHorizontal: 6,
      }}
    >
      <Txt
        w="extrabold"
        style={{
          fontSize: 11,
          color: theme.muted,
          letterSpacing: 1,
          textTransform: 'uppercase',
        }}
      >
        {text}
      </Txt>
      {right}
    </View>
  );
}

function TypeSegmentedSwitch({
  value,
  onChange,
  items,
  theme,
  isDark,
}: {
  value: TransactionType;
  onChange: (v: TransactionType) => void;
  items: { key: TransactionType; label: string; color: string; Icon: typeof ArrowUpRight }[];
  theme: AppTheme;
  isDark: boolean;
}) {
  const [width, setWidth] = useState(0);
  const PAD = 4;
  const BORDER = 1;
  const activeIndex = Math.max(
    0,
    items.findIndex((i) => i.key === value),
  );
  const segW = width > 0 ? (width - PAD * 2 - BORDER * 2) / items.length : 0;
  const x = useSharedValue(0);

  useEffect(() => {
    if (segW > 0) {
      x.value = withTiming(activeIndex * segW, {
        duration: 220,
        easing: Easing.out(Easing.cubic),
      });
    }
  }, [activeIndex, segW, x]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }],
  }));

  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{
        flexDirection: 'row',
        padding: PAD,
        borderRadius: 18,
        overflow: 'hidden',
        backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.05)',
        borderWidth: BORDER,
        borderColor: theme.glassBorder,
      }}
    >
      {segW > 0 && (
        <Animated.View
          style={[
            {
              position: 'absolute',
              top: PAD,
              bottom: PAD,
              left: PAD,
              width: segW,
              borderRadius: 14,
              backgroundColor: theme.accent,
              shadowColor: theme.accent,
              shadowOpacity: 0.28,
              shadowRadius: 8,
              shadowOffset: { width: 0, height: 3 },
              elevation: 3,
            },
            indicatorStyle,
          ]}
        />
      )}
      {items.map((item) => {
        const active = value === item.key;
        const Icon = item.Icon;
        return (
          <Pressable
            key={item.key}
            onPress={() => {
              if (value === item.key) return;
              haptic();
              onChange(item.key);
            }}
            style={{
              flex: 1,
              height: 40,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 5,
            }}
          >
            <Icon
              size={14}
              color={active ? palette.onAccent : theme.muted}
              strokeWidth={active ? 2.6 : 2.1}
            />
            <Txt
              w={active ? 'extrabold' : 'bold'}
              style={{
                fontSize: 12,
                color: active ? palette.onAccent : theme.muted,
              }}
              numberOfLines={1}
            >
              {item.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

function ManagerRow({
  wallet,
  selected,
  onEdit,
  onDelete,
  divider,
  theme,
  formatMoney,
  tr,
}: {
  wallet: ManagedWallet;
  selected: boolean;
  onEdit: () => void;
  onDelete: () => void;
  divider: boolean;
  theme: AppTheme;
  formatMoney: (n: number) => string;
  tr: (id: string, en: string) => string;
}) {
  const p = useSharedValue(0);
  const bg = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      p.value,
      [0, 1],
      ['rgba(127,127,127,0)', 'rgba(127,127,127,0.12)'],
    ),
  }));

  return (
    <>
      <APressable
        onPress={() => {
          haptic();
          onEdit();
        }}
        onPressIn={() => {
          p.value = withTiming(1, { duration: 90 });
        }}
        onPressOut={() => {
          p.value = withTiming(0, { duration: 220 });
        }}
        style={[
          {
            flexDirection: 'row',
            alignItems: 'center',
            paddingVertical: 11,
            paddingHorizontal: 10,
            borderRadius: 18,
          },
          bg,
        ]}
      >
        <WalletBadge
          logoKey={wallet.logoKey}
          name={wallet.name}
          group={wallet.group}
          size={40}
        />
        <View style={{ flex: 1, marginLeft: 12, paddingRight: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Txt w="bold" style={{ fontSize: 14, color: theme.text }} numberOfLines={1}>
              {wallet.name}
            </Txt>
            {selected && (
              <View
                style={{
                  paddingHorizontal: 7,
                  paddingVertical: 2,
                  borderRadius: 999,
                  backgroundColor: theme.accentSoft,
                }}
              >
                <Txt w="bold" style={{ fontSize: 9.5, color: theme.accentText }}>
                  {tr('Dipilih', 'Selected')}
                </Txt>
              </View>
            )}
          </View>
          <Txt style={{ fontSize: 11.5, color: theme.muted, marginTop: 2 }} numberOfLines={1}>
            {formatMoney(wallet.balance)} · {wallet.subtitle}
          </Txt>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Pressable
            onPress={() => {
              haptic();
              onEdit();
            }}
            hitSlop={6}
            style={{
              width: 34,
              height: 34,
              borderRadius: 12,
              backgroundColor: theme.accentSoft,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Pencil size={14} color={theme.accentText} />
          </Pressable>
          <Pressable
            onPress={() => {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
              onDelete();
            }}
            hitSlop={6}
            style={{
              width: 34,
              height: 34,
              borderRadius: 12,
              backgroundColor: `${palette.danger}18`,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Trash2 size={15} color={palette.danger} />
          </Pressable>
        </View>
      </APressable>
      {divider && (
        <View
          style={{
            height: StyleSheet.hairlineWidth,
            backgroundColor: theme.border,
            marginLeft: 62,
            marginRight: 10,
          }}
        />
      )}
    </>
  );
}

/* ================================================================== */
/*  Screen                                                             */
/* ================================================================== */

export default function AddTransactionScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ type?: TransactionType }>();
  const insets = useSafeAreaInsets();
  const amountInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const catInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const {
    theme,
    isDark,
    wallets,
    categories,
    sheet,
    addTransaction,
    updateTransaction,
    deleteWallet,
    addCategory,
    updateCategory,
    removeCategory,
    closeSheet,
    formatMoney,
    language,
  } = useFinance();

  const isEn = language === 'en';
  const tr = (id: string, en: string) => (isEn ? en : id);
  const enter = (d: number) => FadeInDown.delay(d).springify().damping(18).stiffness(140);

  const editing = sheet.editing;

  const [type, setType] = useState<TransactionType>(
    editing?.type ??
      (params.type === 'income' || params.type === 'transfer' || params.type === 'expense'
        ? params.type
        : sheet.initialType ?? 'expense'),
  );
  const [amountText, setAmountText] = useState(
    editing ? formatThousands(String(editing.amount)) : '',
  );
  const [walletId, setWalletId] = useState(editing?.walletId ?? '');
  const [toWalletId, setToWalletId] = useState(editing?.toWalletId ?? '');
  const [categoryId, setCategoryId] = useState(editing?.categoryId ?? '');
  const [note, setNote] = useState(editing?.note ?? '');
  const [validation, setValidation] = useState<ValidationState | null>(null);

  // Modal state: CRUD Dompet (konfirmasi hapus inline di dalam modal yang sama)
  const [manageOpen, setManageOpen] = useState(false);
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState<ManagedWallet | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ManagedWallet | null>(null);

  // Modal state: CRUD Kategori (konfirmasi hapus inline di dalam modal yang sama)
  const [catManageOpen, setCatManageOpen] = useState(false);
  const [catFormName, setCatFormName] = useState('');
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [catValidation, setCatValidation] = useState<ValidationState | null>(null);
  const [deleteCatTarget, setDeleteCatTarget] = useState<Category | null>(null);

  const resetForm = useCallback(
    (initialType: TransactionType = 'expense') => {
      setType(initialType);
      setAmountText('');
      setNote('');
      setValidation(null);
      setWalletId(wallets[0]?.id ?? '');
      setToWalletId('');
      setCategoryId('');
    },
    [wallets],
  );

  // Selalu reset form ke 0 setiap kali layar dibuka untuk transaksi baru
  useFocusEffect(
    useCallback(() => {
      if (editing) {
        setType(editing.type);
        setAmountText(formatThousands(String(editing.amount)));
        setWalletId(editing.walletId);
        setToWalletId(editing.toWalletId ?? '');
        setCategoryId(editing.categoryId ?? '');
        setNote(editing.note ?? '');
        setValidation(null);
      } else {
        const initial =
          params.type === 'income' || params.type === 'transfer' || params.type === 'expense'
            ? params.type
            : sheet.initialType ?? 'expense';
        resetForm(initial);
      }
    }, [editing, params.type, sheet.initialType, resetForm]),
  );

  const txTypes = useMemo(
    () => [
      {
        key: 'expense' as TransactionType,
        label: tr('Keluar', 'Expense'),
        color: theme.dangerText,
        Icon: ArrowUpRight,
      },
      {
        key: 'income' as TransactionType,
        label: tr('Masuk', 'Income'),
        color: theme.accentText,
        Icon: ArrowDownLeft,
      },
      {
        key: 'transfer' as TransactionType,
        label: tr('Transfer', 'Transfer'),
        color: theme.lavenderText,
        Icon: ArrowLeftRight,
      },
    ],
    [theme.dangerText, theme.accentText, theme.lavenderText, isEn],
  );

  const activeMeta = txTypes.find((item) => item.key === type)!;

  const filteredCategories = useMemo(
    () => categories.filter((c) => c.type === (type === 'income' ? 'income' : 'expense')),
    [categories, type],
  );

  useEffect(() => {
    if (wallets.length > 0 && !wallets.some((w) => w.id === walletId)) {
      setWalletId(wallets[0].id);
    }
    if (wallets.length === 0 && walletId) {
      setWalletId('');
    }
    if (type === 'transfer' && wallets.length > 1) {
      if (!toWalletId || toWalletId === walletId || !wallets.some((w) => w.id === toWalletId)) {
        const other = wallets.find((w) => w.id !== walletId);
        if (other) setToWalletId(other.id);
      }
    }
  }, [wallets, walletId, toWalletId, type]);

  useEffect(() => {
    if (type === 'transfer') return;
    if (!filteredCategories.some((c) => c.id === categoryId)) {
      setCategoryId(filteredCategories[0]?.id ?? '');
    }
  }, [filteredCategories, categoryId, type]);

  const selectedWallet = useMemo(
    () => wallets.find((w) => w.id === walletId),
    [wallets, walletId],
  );

  const handleClose = () => {
    setAmountText('');
    setNote('');
    setValidation(null);
    closeSheet();
    router.back();
  };

  /* ---------- Wallet CRUD handlers ---------- */
  const openCreateWallet = () => {
    setDeleteTarget(null);
    setManageOpen(false);
    setEditingWallet(null);
    setWalletModalOpen(true);
  };

  const openEditWallet = (wallet: ManagedWallet) => {
    setDeleteTarget(null);
    setManageOpen(false);
    setEditingWallet(wallet);
    setWalletModalOpen(true);
  };

  /* ---------- Category CRUD handlers ---------- */
  const resetCatForm = () => {
    setEditingCat(null);
    setCatFormName('');
    setCatValidation(null);
    setDeleteCatTarget(null);
  };

  const startEditCategory = (cat: Category) => {
    if (!cat.custom) return;
    setDeleteCatTarget(null);
    setEditingCat(cat);
    setCatFormName(cat.name);
    setCatValidation(null);
    setTimeout(() => catInputRef.current?.focus(), 60);
  };

  const handleSaveCategory = () => {
    const trimmed = catFormName.trim();
    if (!trimmed) {
      setCatValidation({
        message: tr('Nama kategori wajib diisi.', 'Category name is required.'),
        actionLabel: tr('Isi Nama', 'Fill Name'),
        onAction: () => catInputRef.current?.focus(),
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      return;
    }

    const catType: 'expense' | 'income' = type === 'income' ? 'income' : 'expense';
    const isDuplicate = filteredCategories.some(
      (c) =>
        c.id !== editingCat?.id &&
        c.name.trim().toLowerCase() === trimmed.toLowerCase(),
    );
    if (isDuplicate) {
      setCatValidation({
        message: tr(
          `Kategori "${trimmed}" sudah ada.`,
          `Category "${trimmed}" already exists.`,
        ),
        actionLabel: tr('Ubah Nama', 'Rename'),
        onAction: () => catInputRef.current?.focus(),
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      return;
    }

    const fallbackIcon = (filteredCategories[0]?.icon ?? categories[0]?.icon) as Category['icon'];

    if (editingCat) {
      updateCategory(editingCat.id, {
        name: trimmed,
        icon: editingCat.icon,
        type: editingCat.type,
      });
      setCategoryId(editingCat.id);
    } else {
      const created = addCategory({
        name: trimmed,
        icon: fallbackIcon,
        type: catType,
      });
      setCategoryId(created.id);
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    resetCatForm();
  };

  const handleQuickAmount = (value: number) => {
    const current = Number(amountText.replace(/[^\d]/g, '')) || 0;
    setAmountText(formatThousands(String(current + value)));
    setValidation(null);
  };

  const handleSave = () => {
    setValidation(null);
    const amount = Number(amountText.replace(/[^\d]/g, ''));

    if (!amount || amount <= 0) {
      setValidation({
        message: tr(
          'Masukkan nominal transaksi lebih dari Rp 0.',
          'Enter an amount greater than Rp 0.',
        ),
        actionLabel: tr('Isi Nominal', 'Enter Amount'),
        onAction: () => amountInputRef.current?.focus(),
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      return;
    }

    if (!walletId) {
      setValidation({
        message: tr(
          'Pilih atau tambahkan dompet terlebih dahulu.',
          'Select or add a wallet first.',
        ),
        actionLabel: tr('Tambah Dompet', 'Add Wallet'),
        onAction: openCreateWallet,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      return;
    }

    if (type === 'transfer') {
      if (wallets.length < 2) {
        setValidation({
          message: tr(
            'Tambahkan minimal 2 dompet untuk melakukan transfer.',
            'Add at least 2 wallets to transfer.',
          ),
          actionLabel: tr('Tambah Dompet', 'Add Wallet'),
          onAction: openCreateWallet,
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
        return;
      }
      if (!toWalletId || toWalletId === walletId) {
        setValidation({
          message: tr(
            'Dompet tujuan harus berbeda dengan dompet asal.',
            'Destination wallet must differ from source.',
          ),
          actionLabel: tr('Pilih Otomatis', 'Auto Pick'),
          onAction: () => {
            const other = wallets.find((w) => w.id !== walletId);
            if (other) setToWalletId(other.id);
          },
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
        return;
      }
    }

    const payload = {
      type,
      amount,
      note: note.trim(),
      date: editing?.date ?? new Date().toISOString(),
      walletId,
      toWalletId: type === 'transfer' ? toWalletId : undefined,
      categoryId: type === 'transfer' ? '' : categoryId,
    };

    if (editing) {
      updateTransaction(editing.id, payload);
    } else {
      addTransaction(payload);
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    handleClose();
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      {/* Ambient Orbs */}
      <LinearGradient
        pointerEvents="none"
        colors={[theme.orbSecondary, 'transparent']}
        style={{
          position: 'absolute',
          top: -80,
          right: -80,
          width: 280,
          height: 280,
          borderRadius: 140,
        }}
      />
      <LinearGradient
        pointerEvents="none"
        colors={[theme.orbPrimary, 'transparent']}
        style={{
          position: 'absolute',
          top: 460,
          left: -110,
          width: 280,
          height: 280,
          borderRadius: 140,
        }}
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            paddingTop: insets.top + 14,
            paddingHorizontal: 20,
            paddingBottom: 28,
            gap: 20,
          }}
        >
          {/* HEADER */}
          <Animated.View
            entering={enter(0)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <View>
              <Txt w="extrabold" style={{ fontSize: 26, color: theme.text, letterSpacing: -0.5 }}>
                {editing ? tr('Edit Transaksi', 'Edit Transaction') : tr('Catat Keuangan', 'Log Finance')}
              </Txt>
              <Txt style={{ fontSize: 12.5, color: theme.muted, marginTop: 2 }}>
                {tr('Catat arus kas cepat & teratur', 'Track cashflow quickly & cleanly')}
              </Txt>
            </View>

            <PressableScale
              onPress={handleClose}
              scaleTo={0.88}
              style={{
                height: 42,
                width: 42,
                borderRadius: 15,
                backgroundColor: theme.glassBg,
                borderWidth: 1,
                borderColor: theme.glassBorder,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <X size={19} color={theme.text} />
            </PressableScale>
          </Animated.View>

          {/* SEGMENTED TYPE SWITCH */}
          <Animated.View entering={enter(50)}>
            <TypeSegmentedSwitch
              value={type}
              onChange={(next) => {
                setType(next);
                setValidation(null);
              }}
              items={txTypes}
              theme={theme}
              isDark={isDark}
            />
          </Animated.View>

          {/* HERO NOMINAL CARD */}
          <Animated.View entering={enter(100)}>
            <LinearGradient
              colors={theme.heroColors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                borderRadius: 30,
                padding: 20,
                borderWidth: 1,
                borderColor: theme.heroBorder,
                overflow: 'hidden',
                shadowColor: '#000',
                shadowOpacity: isDark ? 0.34 : 0.07,
                shadowRadius: 20,
                shadowOffset: { width: 0, height: 10 },
                elevation: 7,
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <Txt w="bold" style={{ fontSize: 12, color: theme.heroMuted }}>
                  {tr(`Nominal ${activeMeta.label}`, `${activeMeta.label} Amount`)}
                </Txt>
                {selectedWallet && (
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 5,
                      paddingHorizontal: 9,
                      paddingVertical: 3,
                      borderRadius: 999,
                      backgroundColor: theme.heroBoxBg,
                      borderWidth: 1,
                      borderColor: theme.heroBoxBorder,
                    }}
                  >
                    <Wallet size={11} color={theme.accentText} />
                    <Txt w="bold" style={{ fontSize: 10.5, color: theme.heroText }}>
                      {selectedWallet.name}
                    </Txt>
                  </View>
                )}
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 }}>
                <Txt w="extrabold" style={{ fontSize: 22, color: activeMeta.color }}>
                  Rp
                </Txt>
                <TextInput
                  ref={amountInputRef}
                  value={amountText}
                  onChangeText={(val) => {
                    setAmountText(formatThousands(val));
                    setValidation(null);
                  }}
                  placeholder="0"
                  placeholderTextColor={theme.heroMuted}
                  keyboardType="numeric"
                  style={{
                    flex: 1,
                    fontFamily: fonts.extrabold,
                    fontSize: 36,
                    color: theme.heroText,
                    paddingVertical: 2,
                    letterSpacing: -0.5,
                  }}
                />
                {amountText.length > 0 && (
                  <PressableScale onPress={() => setAmountText('')} scaleTo={0.85} hitSlop={8}>
                    <View
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 14,
                        backgroundColor: theme.heroBoxBg,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <X size={14} color={theme.heroMuted} />
                    </View>
                  </PressableScale>
                )}
              </View>

              <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
                {QUICK_AMOUNTS.map((val) => (
                  <PressableScale
                    key={val}
                    onPress={() => handleQuickAmount(val)}
                    scaleTo={0.92}
                    style={{ flex: 1 }}
                  >
                    <View
                      style={{
                        paddingVertical: 8,
                        borderRadius: 12,
                        backgroundColor: theme.heroBoxBg,
                        borderWidth: 1,
                        borderColor: theme.heroBoxBorder,
                        alignItems: 'center',
                      }}
                    >
                      <Txt w="bold" style={{ fontSize: 11.5, color: theme.heroText }}>
                        +{val / 1000}rb
                      </Txt>
                    </View>
                  </PressableScale>
                ))}
              </View>
            </LinearGradient>
          </Animated.View>

          {/* STACKED WALLET DECK */}
          <Animated.View entering={enter(150)}>
            <SectionLabel
              theme={theme}
              text={type === 'transfer' ? tr('Dari Dompet', 'From Wallet') : tr('Dompet', 'Wallet')}
              right={
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  {wallets.length > 0 && (
                    <PressableScale
                      onPress={() => {
                        setDeleteTarget(null);
                        setManageOpen(true);
                      }}
                      scaleTo={0.92}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 4,
                        paddingHorizontal: 10,
                        paddingVertical: 4,
                        borderRadius: 999,
                        backgroundColor: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.06)',
                        borderWidth: 1,
                        borderColor: theme.glassBorder,
                      }}
                    >
                      <SlidersHorizontal size={11} color={theme.muted} />
                      <Txt w="bold" style={{ fontSize: 10.5, color: theme.muted }}>
                        {tr('Kelola', 'Manage')}
                      </Txt>
                    </PressableScale>
                  )}
                  <PressableScale
                    onPress={openCreateWallet}
                    scaleTo={0.92}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 3,
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                      borderRadius: 999,
                      backgroundColor: theme.accentSoft,
                    }}
                  >
                    <Plus size={12} color={theme.accentText} strokeWidth={2.8} />
                    <Txt w="bold" style={{ fontSize: 10.5, color: theme.accentText }}>
                      {tr('Tambah', 'Add')}
                    </Txt>
                  </PressableScale>
                </View>
              }
            />

            {wallets.length === 0 ? (
              <PressableScale onPress={openCreateWallet} scaleTo={0.98}>
                <GlassCard radius={26} contentStyle={{ padding: 24, alignItems: 'center', gap: 8 }}>
                  <View
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 16,
                      backgroundColor: theme.accentSoft,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Plus size={22} color={theme.accentText} strokeWidth={2.6} />
                  </View>
                  <Txt w="extrabold" style={{ fontSize: 15, color: theme.text }}>
                    {tr('Belum ada dompet', 'No wallets yet')}
                  </Txt>
                  <Txt style={{ fontSize: 12, color: theme.muted, textAlign: 'center' }}>
                    {tr(
                      'Ketuk untuk memilih Tunai, E-Wallet, atau Bank.',
                      'Tap to add Cash, E-Wallet, or Bank.',
                    )}
                  </Txt>
                </GlassCard>
              </PressableScale>
            ) : (
              <StackedWalletDeck
                wallets={wallets}
                selectedId={walletId}
                onSelect={(id: string) => {
                  haptic();
                  setWalletId(id);
                  setValidation(null);
                }}
                onLongPress={() => {
                  setDeleteTarget(null);
                  setManageOpen(true);
                }}
              />
            )}
          </Animated.View>

          {/* DOMPET TUJUAN (Khusus Transfer) */}
          {type === 'transfer' && wallets.length > 0 && (
            <Animated.View entering={enter(180)}>
              <SectionLabel theme={theme} text={tr('Ke Dompet', 'To Wallet')} />
              <GlassCard radius={24} contentStyle={{ padding: 10 }}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 10 }}
                >
                  {wallets
                    .filter((w) => w.id !== walletId)
                    .map((w) => {
                      const active = toWalletId === w.id;
                      return (
                        <PressableScale
                          key={w.id}
                          onPress={() => {
                            setToWalletId(w.id);
                            setValidation(null);
                          }}
                          scaleTo={0.94}
                        >
                          <View
                            style={{
                              width: 150,
                              borderRadius: 18,
                              padding: 12,
                              backgroundColor: active
                                ? theme.accentSoft
                                : isDark
                                  ? 'rgba(255,255,255,0.05)'
                                  : 'rgba(15,23,42,0.04)',
                              borderWidth: 1.5,
                              borderColor: active ? theme.accent : theme.border,
                            }}
                          >
                            <View
                              style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                marginBottom: 8,
                              }}
                            >
                              <WalletBadge
                                logoKey={w.logoKey}
                                name={w.name}
                                group={w.group}
                                size={32}
                              />
                              {active && (
                                <View
                                  style={{
                                    width: 22,
                                    height: 22,
                                    borderRadius: 11,
                                    backgroundColor: theme.accent,
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                  }}
                                >
                                  <Check size={12} color={palette.onAccent} strokeWidth={3} />
                                </View>
                              )}
                            </View>
                            <Txt
                              w="bold"
                              numberOfLines={1}
                              style={{ fontSize: 13.5, color: theme.text }}
                            >
                              {w.name}
                            </Txt>
                            <Txt
                              numberOfLines={1}
                              style={{ fontSize: 11, color: theme.muted, marginTop: 2 }}
                            >
                              {formatMoney(w.balance)}
                            </Txt>
                          </View>
                        </PressableScale>
                      );
                    })}
                </ScrollView>
              </GlassCard>
            </Animated.View>
          )}

          {/* KATEGORI */}
          {type !== 'transfer' && (
            <Animated.View entering={enter(210)}>
              <SectionLabel
                theme={theme}
                text={tr('Kategori', 'Category')}
                right={
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    {filteredCategories.length > 0 && (
                      <PressableScale
                        onPress={() => {
                          resetCatForm();
                          setCatManageOpen(true);
                        }}
                        scaleTo={0.92}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 4,
                          paddingHorizontal: 10,
                          paddingVertical: 4,
                          borderRadius: 999,
                          backgroundColor: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.06)',
                          borderWidth: 1,
                          borderColor: theme.glassBorder,
                        }}
                      >
                        <SlidersHorizontal size={11} color={theme.muted} />
                        <Txt w="bold" style={{ fontSize: 10.5, color: theme.muted }}>
                          {tr('Kelola', 'Manage')}
                        </Txt>
                      </PressableScale>
                    )}
                    <PressableScale
                      onPress={() => {
                        resetCatForm();
                        setCatManageOpen(true);
                        setTimeout(() => catInputRef.current?.focus(), 180);
                      }}
                      scaleTo={0.92}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 3,
                        paddingHorizontal: 10,
                        paddingVertical: 4,
                        borderRadius: 999,
                        backgroundColor: theme.accentSoft,
                      }}
                    >
                      <Plus size={12} color={theme.accentText} strokeWidth={2.8} />
                      <Txt w="bold" style={{ fontSize: 10.5, color: theme.accentText }}>
                        {tr('Tambah', 'Add')}
                      </Txt>
                    </PressableScale>
                  </View>
                }
              />

              <GlassCard radius={26} contentStyle={{ padding: 14 }}>
                {filteredCategories.length === 0 ? (
                  <PressableScale
                    onPress={() => {
                      resetCatForm();
                      setCatManageOpen(true);
                    }}
                    scaleTo={0.97}
                    style={{ alignItems: 'center', paddingVertical: 14, gap: 6 }}
                  >
                    <Txt w="bold" style={{ fontSize: 13, color: theme.text }}>
                      {tr('Belum ada kategori', 'No categories yet')}
                    </Txt>
                    <Txt style={{ fontSize: 11.5, color: theme.muted }}>
                      {tr('Ketuk untuk menambahkan kategori baru.', 'Tap to add a new category.')}
                    </Txt>
                  </PressableScale>
                ) : (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {filteredCategories.map((cat) => {
                      const active = categoryId === cat.id;
                      return (
                        <PressableScale
                          key={cat.id}
                          onPress={() => setCategoryId(cat.id)}
                          onLongPress={() => {
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
                            resetCatForm();
                            if (cat.custom) startEditCategory(cat);
                            setCatManageOpen(true);
                          }}
                          delayLongPress={400}
                          scaleTo={0.93}
                        >
                          <View
                            style={{
                              paddingHorizontal: 14,
                              paddingVertical: 9,
                              borderRadius: 999,
                              backgroundColor: active
                                ? theme.accent
                                : isDark
                                  ? 'rgba(255,255,255,0.06)'
                                  : 'rgba(15,23,42,0.05)',
                              borderWidth: 1,
                              borderColor: active ? theme.accent : theme.border,
                            }}
                          >
                            <Txt
                              w={active ? 'extrabold' : 'bold'}
                              style={{
                                fontSize: 12,
                                color: active ? palette.onAccent : theme.text,
                              }}
                            >
                              {cat.name}
                            </Txt>
                          </View>
                        </PressableScale>
                      );
                    })}
                  </View>
                )}
              </GlassCard>
            </Animated.View>
          )}

          {/* CATATAN */}
          <Animated.View entering={enter(260)}>
            <SectionLabel theme={theme} text={tr('Catatan (Opsional)', 'Note (Optional)')} />
            <GlassCard radius={22} contentStyle={{ paddingHorizontal: 14, paddingVertical: 4 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 50 }}>
                <View
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 12,
                    backgroundColor: `${theme.lavenderText}1A`,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <FileText size={16} color={theme.lavenderText} />
                </View>
                <TextInput
                  value={note}
                  onChangeText={setNote}
                  placeholder={tr('Contoh: Makan siang, gaji bulanan', 'e.g. Lunch, monthly salary')}
                  placeholderTextColor={theme.muted}
                  style={{
                    flex: 1,
                    fontFamily: fonts.medium,
                    fontSize: 14,
                    color: theme.text,
                  }}
                />
              </View>
            </GlassCard>
          </Animated.View>

          {validation && (
            <ValidationBanner
              state={validation}
              onDismiss={() => setValidation(null)}
              theme={theme}
            />
          )}
        </ScrollView>

        {/* STICKY SAVE BAR */}
        <View
          style={{
            paddingHorizontal: 20,
            paddingTop: 12,
            paddingBottom: insets.bottom + 14,
            backgroundColor: theme.bg,
            borderTopWidth: StyleSheet.hairlineWidth,
            borderTopColor: theme.border,
          }}
        >
          <PressableScale onPress={handleSave} scaleTo={0.97}>
            <View
              style={{
                height: 54,
                borderRadius: 18,
                backgroundColor: theme.accent,
                alignItems: 'center',
                justifyContent: 'center',
                shadowColor: theme.accent,
                shadowOpacity: 0.32,
                shadowRadius: 12,
                shadowOffset: { width: 0, height: 5 },
                elevation: 5,
              }}
            >
              <Txt w="extrabold" style={{ fontSize: 15, color: palette.onAccent }}>
                {editing
                  ? tr('Simpan Perubahan', 'Save Changes')
                  : tr('Simpan Transaksi', 'Save Transaction')}
              </Txt>
            </View>
          </PressableScale>
        </View>
      </KeyboardAvoidingView>

      {/* BOTTOM SHEET: KELOLA DOMPET (konfirmasi hapus inline, tanpa stacked Modal) */}
      <Modal
        visible={manageOpen}
        transparent
        animationType="slide"
        onRequestClose={() => {
          setDeleteTarget(null);
          setManageOpen(false);
        }}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'flex-end' }}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => {
              setDeleteTarget(null);
              setManageOpen(false);
            }}
          />
          <View
            style={{
              backgroundColor: theme.bg,
              borderTopLeftRadius: 30,
              borderTopRightRadius: 30,
              borderTopWidth: 1,
              borderColor: theme.glassBorder,
              paddingHorizontal: 20,
              paddingTop: 12,
              paddingBottom: insets.bottom + 24,
              maxHeight: '82%',
            }}
          >
            <View
              style={{
                alignSelf: 'center',
                width: 42,
                height: 4,
                borderRadius: 2,
                backgroundColor: theme.border,
                marginBottom: 14,
              }}
            />
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 14,
              }}
            >
              <View>
                <Txt w="extrabold" style={{ fontSize: 18, color: theme.text }}>
                  {tr('Kelola Dompet', 'Manage Wallets')}
                </Txt>
                <Txt style={{ fontSize: 11.5, color: theme.muted, marginTop: 2 }}>
                  {tr('Tekan ikon pensil untuk edit, tong sampah untuk hapus', 'Tap pencil to edit, trash to delete')}
                </Txt>
              </View>
              <PressableScale
                onPress={() => {
                  setDeleteTarget(null);
                  setManageOpen(false);
                }}
                scaleTo={0.88}
                hitSlop={8}
              >
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 13,
                    backgroundColor: theme.glassBg,
                    borderWidth: 1,
                    borderColor: theme.glassBorder,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <X size={17} color={theme.text} />
                </View>
              </PressableScale>
            </View>

            {deleteTarget && (
              <InlineConfirmBox
                title={tr(`Hapus "${deleteTarget.name}"?`, `Delete "${deleteTarget.name}"?`)}
                message={tr(
                  'Dompet ini dan semua transaksi terkait akan dihapus permanen.',
                  'This wallet and all related transactions will be permanently deleted.',
                )}
                confirmLabel={tr('Ya, Hapus', 'Yes, Delete')}
                cancelLabel={tr('Batal', 'Cancel')}
                theme={theme}
                onCancel={() => setDeleteTarget(null)}
                onConfirm={() => {
                  const id = deleteTarget.id;
                  deleteWallet(id);
                  if (walletId === id) setWalletId('');
                  if (toWalletId === id) setToWalletId('');
                  setDeleteTarget(null);
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
                }}
              />
            )}

            <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: deleteTarget ? 12 : 0 }}>
              <GlassCard radius={26} contentStyle={{ padding: 6 }}>
                {wallets.map((w, idx) => (
                  <ManagerRow
                    key={w.id}
                    wallet={w}
                    selected={w.id === walletId}
                    onEdit={() => openEditWallet(w)}
                    onDelete={() => setDeleteTarget(w)}
                    divider={idx < wallets.length - 1}
                    theme={theme}
                    formatMoney={formatMoney}
                    tr={tr}
                  />
                ))}
              </GlassCard>
            </ScrollView>

            <PressableScale onPress={openCreateWallet} scaleTo={0.97} style={{ marginTop: 14 }}>
              <View
                style={{
                  height: 50,
                  borderRadius: 16,
                  backgroundColor: theme.accent,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                }}
              >
                <Plus size={17} color={palette.onAccent} strokeWidth={2.8} />
                <Txt w="extrabold" style={{ fontSize: 14, color: palette.onAccent }}>
                  {tr('Tambah Dompet Baru', 'Add New Wallet')}
                </Txt>
              </View>
            </PressableScale>
          </View>
        </View>
      </Modal>

      {/* BOTTOM SHEET: KELOLA KATEGORI (konfirmasi hapus inline, tanpa stacked Modal) */}
      <Modal
        visible={catManageOpen}
        transparent
        animationType="slide"
        onRequestClose={() => {
          setCatManageOpen(false);
          resetCatForm();
        }}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'flex-end' }}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => {
              setCatManageOpen(false);
              resetCatForm();
            }}
          />
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <View
              style={{
                backgroundColor: theme.bg,
                borderTopLeftRadius: 30,
                borderTopRightRadius: 30,
                borderTopWidth: 1,
                borderColor: theme.glassBorder,
                paddingHorizontal: 20,
                paddingTop: 12,
                paddingBottom: insets.bottom + 24,
                maxHeight: '84%',
              }}
            >
              <View
                style={{
                  alignSelf: 'center',
                  width: 42,
                  height: 4,
                  borderRadius: 2,
                  backgroundColor: theme.border,
                  marginBottom: 14,
                }}
              />
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 14,
                }}
              >
                <View>
                  <Txt w="extrabold" style={{ fontSize: 18, color: theme.text }}>
                    {tr(
                      `Kelola Kategori ${type === 'income' ? 'Masuk' : 'Keluar'}`,
                      `Manage ${type === 'income' ? 'Income' : 'Expense'} Categories`,
                    )}
                  </Txt>
                  <Txt style={{ fontSize: 11.5, color: theme.muted, marginTop: 2 }}>
                    {tr(
                      'Tambah, ubah nama, atau hapus kategori kustom',
                      'Add, rename, or delete custom categories',
                    )}
                  </Txt>
                </View>
                <PressableScale
                  onPress={() => {
                    setCatManageOpen(false);
                    resetCatForm();
                  }}
                  scaleTo={0.88}
                  hitSlop={8}
                >
                  <View
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 13,
                      backgroundColor: theme.glassBg,
                      borderWidth: 1,
                      borderColor: theme.glassBorder,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <X size={17} color={theme.text} />
                  </View>
                </PressableScale>
              </View>

              {/* Form Inline Tambah / Edit */}
              <View
                style={{
                  padding: 10,
                  borderRadius: 20,
                  backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(15,23,42,0.04)',
                  borderWidth: 1.5,
                  borderColor: editingCat ? theme.accent : theme.glassBorder,
                }}
              >
                {editingCat && (
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 8,
                      paddingHorizontal: 4,
                    }}
                  >
                    <Txt w="bold" style={{ fontSize: 11, color: theme.accentText }}>
                      {tr(`Sedang mengedit: ${editingCat.name}`, `Editing: ${editingCat.name}`)}
                    </Txt>
                    <PressableScale onPress={resetCatForm} scaleTo={0.9}>
                      <Txt w="bold" style={{ fontSize: 11, color: theme.muted }}>
                        {tr('Batal Edit', 'Cancel')}
                      </Txt>
                    </PressableScale>
                  </View>
                )}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 13,
                      backgroundColor: theme.accentSoft,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Tag size={16} color={theme.accentText} />
                  </View>
                  <TextInput
                    ref={catInputRef}
                    value={catFormName}
                    onChangeText={(val) => {
                      setCatFormName(val);
                      if (catValidation) setCatValidation(null);
                    }}
                    onSubmitEditing={handleSaveCategory}
                    returnKeyType="done"
                    placeholder={
                      editingCat
                        ? tr('Nama kategori baru...', 'New category name...')
                        : tr('Tambah kategori baru...', 'Add new category...')
                    }
                    placeholderTextColor={theme.muted}
                    style={{
                      flex: 1,
                      fontFamily: fonts.bold,
                      fontSize: 14,
                      color: theme.text,
                      paddingVertical: 6,
                    }}
                  />
                  <PressableScale onPress={handleSaveCategory} scaleTo={0.9}>
                    <View
                      style={{
                        height: 38,
                        paddingHorizontal: 14,
                        borderRadius: 12,
                        backgroundColor: theme.accent,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Txt w="extrabold" style={{ fontSize: 12.5, color: palette.onAccent }}>
                        {editingCat ? tr('Simpan', 'Save') : tr('Tambah', 'Add')}
                      </Txt>
                    </View>
                  </PressableScale>
                </View>
              </View>

              {catValidation && (
                <View style={{ marginTop: 10 }}>
                  <ValidationBanner
                    state={catValidation}
                    onDismiss={() => setCatValidation(null)}
                    theme={theme}
                  />
                </View>
              )}

              {deleteCatTarget && (
                <InlineConfirmBox
                  title={tr(`Hapus "${deleteCatTarget.name}"?`, `Delete "${deleteCatTarget.name}"?`)}
                  message={tr(
                    'Kategori ini akan dihapus dari daftar pilihan.',
                    'This category will be removed from the list.',
                  )}
                  confirmLabel={tr('Ya, Hapus', 'Yes, Delete')}
                  cancelLabel={tr('Batal', 'Cancel')}
                  theme={theme}
                  onCancel={() => setDeleteCatTarget(null)}
                  onConfirm={() => {
                    const id = deleteCatTarget.id;
                    removeCategory(id);
                    if (categoryId === id) setCategoryId('');
                    if (editingCat?.id === id) setEditingCat(null);
                    setDeleteCatTarget(null);
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
                  }}
                />
              )}

              {/* Daftar Kategori */}
              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                style={{ marginTop: 14 }}
              >
                <GlassCard radius={24} contentStyle={{ padding: 6 }}>
                  {filteredCategories.map((cat, idx) => {
                    const isEditingRow = editingCat?.id === cat.id;
                    const isCustom = Boolean(cat.custom);
                    return (
                      <React.Fragment key={cat.id}>
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            paddingVertical: 10,
                            paddingHorizontal: 10,
                            borderRadius: 16,
                            backgroundColor: isEditingRow ? theme.accentSoft : 'transparent',
                          }}
                        >
                          <View
                            style={{
                              width: 36,
                              height: 36,
                              borderRadius: 12,
                              backgroundColor: isEditingRow
                                ? theme.accent
                                : isDark
                                  ? 'rgba(255,255,255,0.07)'
                                  : 'rgba(15,23,42,0.06)',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <Tag
                              size={16}
                              color={isEditingRow ? palette.onAccent : theme.muted}
                            />
                          </View>
                          <View style={{ flex: 1, marginLeft: 12 }}>
                            <Txt
                              w="bold"
                              style={{ fontSize: 14, color: theme.text }}
                              numberOfLines={1}
                            >
                              {cat.name}
                            </Txt>
                            <Txt style={{ fontSize: 10.5, color: theme.muted, marginTop: 1 }}>
                              {isCustom ? tr('Kustom', 'Custom') : tr('Bawaan', 'Default')}
                            </Txt>
                          </View>

                          {isCustom ? (
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                              <Pressable
                                onPress={() => {
                                  haptic();
                                  startEditCategory(cat);
                                }}
                                hitSlop={6}
                                style={{
                                  width: 34,
                                  height: 34,
                                  borderRadius: 12,
                                  backgroundColor: theme.accentSoft,
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                <Pencil size={14} color={theme.accentText} />
                              </Pressable>
                              <Pressable
                                onPress={() => {
                                  Haptics.notificationAsync(
                                    Haptics.NotificationFeedbackType.Warning,
                                  ).catch(() => {});
                                  setDeleteCatTarget(cat);
                                }}
                                hitSlop={6}
                                style={{
                                  width: 34,
                                  height: 34,
                                  borderRadius: 12,
                                  backgroundColor: `${palette.danger}18`,
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                <Trash2 size={15} color={palette.danger} />
                              </Pressable>
                            </View>
                          ) : (
                            <View
                              style={{
                                paddingHorizontal: 9,
                                paddingVertical: 4,
                                borderRadius: 999,
                                backgroundColor: isDark
                                  ? 'rgba(255,255,255,0.06)'
                                  : 'rgba(15,23,42,0.05)',
                              }}
                            >
                              <Txt w="bold" style={{ fontSize: 10, color: theme.muted }}>
                                {tr('Bawaan', 'Default')}
                              </Txt>
                            </View>
                          )}
                        </View>
                        {idx < filteredCategories.length - 1 && (
                          <View
                            style={{
                              height: StyleSheet.hairlineWidth,
                              backgroundColor: theme.border,
                              marginLeft: 58,
                              marginRight: 10,
                            }}
                          />
                        )}
                      </React.Fragment>
                    );
                  })}
                </GlassCard>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* MODAL TAMBAH / EDIT DOMPET */}
      <AddWalletModal
        visible={walletModalOpen}
        editingWallet={editingWallet}
        onClose={() => {
          setWalletModalOpen(false);
          setEditingWallet(null);
        }}
        onAdded={(newWallet) => {
          setWalletId(newWallet.id);
          setValidation(null);
        }}
        onDeleted={(deletedId) => {
          if (walletId === deletedId) setWalletId('');
          if (toWalletId === deletedId) setToWalletId('');
        }}
      />
    </View>
  );
}