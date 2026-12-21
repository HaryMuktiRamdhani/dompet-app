import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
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
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpDown,
  ArrowUpRight,
  CalendarDays,
  ChevronUp,
  FileSpreadsheet,
  FileText,
  Pencil,
  Plus,
  Receipt,
  RotateCcw,
  Search,
  SearchX,
  SlidersHorizontal,
  Tag,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet as WalletIcon,
  X,
} from 'lucide-react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  ZoomIn,
  ZoomOut,
  interpolate,
  interpolateColor,
  runOnJS,
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AnimatedNumber from '@/components/AnimatedNumber';
import ConfirmDialog from '@/components/ConfirmDialog';
import PickerModal, { type PickerOption } from '@/components/PickerModal';
import ScreenFooter from '@/components/ScreenFooter';
import Txt from '@/components/Txt';
import { ICONS } from '@/constants/icons';
import { fonts, palette } from '@/constants/theme';
import { useFinance } from '@/context/FinanceContext';
import type { IconKey, Transaction, TransactionType } from '@/types/finance';
import { MONTHS_LONG, lastMonths, monthKey } from '@/utils/date';
import { exportTransactionsExcel, exportTransactionsPDF } from '@/utils/exportReports';

/* ================================================================== */
/*  Types & constants                                                  */
/* ================================================================== */

type PickerKind = 'category' | 'wallet' | 'month' | 'sort';
type TypeFilter = 'all' | TransactionType;
type SortMode = 'newest' | 'oldest' | 'high' | 'low';
type AppTheme = ReturnType<typeof useFinance>['theme'];
type Fmt = (n: number) => string;

interface Row {
  tx: Transaction;
  t: number;
  dayStart: number;
  mKey: string;
  catName: string;
  catIcon?: IconKey;
  walName: string;
  toWalName: string;
  hay: string;
}

type ListItem =
  | { kind: 'header'; key: string; label: string; sub: string; inc: number; out: number }
  | { kind: 'tx'; key: string; row: Row; index: number };

const DAYS_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MON_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const MON_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const ROW_H = 64;
const SWIPE_THRESH = 76;
const FAB_BOTTOM_OFFSET = 92; // sesuaikan dengan tinggi tab bar kamu

const haptic = () => Haptics.selectionAsync().catch(() => {});
const APressable = Animated.createAnimatedComponent(Pressable);

/* ================================================================== */
/*  Reusable UI                                                        */
/* ================================================================== */

type PressableScaleProps = Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
  scaleTo?: number;
  silent?: boolean;
};

function PressableScale({ children, onPress, style, scaleTo = 0.96, silent, ...rest }: PressableScaleProps) {
  const scale = useSharedValue(1);
  const aStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <APressable
      {...rest}
      onPress={(e) => {
        if (!silent) haptic();
        onPress?.(e);
      }}
      onPressIn={() => {
        scale.value = withSpring(scaleTo, { damping: 15, stiffness: 340 });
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

function Segmented<T extends string>({
  options,
  value,
  onChange,
  theme,
  isDark,
}: {
  options: { key: T; label: string; count?: number }[];
  value: T;
  onChange: (k: T) => void;
  theme: AppTheme;
  isDark: boolean;
}) {
  const PAD = 4;
  const [width, setWidth] = useState(0);
  const x = useSharedValue(0);
  const segW = width > 0 ? (width - PAD * 2) / options.length : 0;
  const idx = Math.max(0, options.findIndex((o) => o.key === value));

  useEffect(() => {
    if (segW <= 0) return;
    x.value = withTiming(idx * segW, {
      duration: 220,
      easing: Easing.out(Easing.cubic),
    });
  }, [idx, segW, x]);

  const indicator = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{
        flexDirection: 'row',
        padding: PAD,
        borderRadius: 16,
        overflow: 'hidden',
        backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.05)',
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
              borderRadius: 12,
              backgroundColor: theme.accent,
            },
            indicator,
          ]}
        />
      )}
      {options.map((o) => {
        const active = o.key === value;
        return (
          <Pressable
            key={o.key}
            onPress={() => {
              if (o.key === value) return;
              haptic();
              onChange(o.key);
            }}
            style={{
              flex: 1,
              height: 34,
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'row',
              gap: 4,
            }}
          >
            <Txt w="extrabold" style={{ fontSize: 11.5, color: active ? palette.onAccent : theme.muted }}>
              {o.label}
            </Txt>
            {o.count !== undefined && (
              <Txt
                w="bold"
                style={{ fontSize: 10, color: active ? palette.onAccent : theme.muted, opacity: active ? 0.85 : 0.7 }}
              >
                {o.count > 99 ? '99+' : o.count}
              </Txt>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Search terisolasi + debounce: mengetik tidak me-render ulang halaman. */
const SearchBar = memo(function SearchBar({
  onChange,
  placeholder,
  theme,
  isDark,
  badge,
  onBadgePress,
}: {
  onChange: (v: string) => void;
  placeholder: string;
  theme: AppTheme;
  isDark: boolean;
  badge: number;
  onBadgePress: () => void;
}) {
  const [text, setText] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const focus = useSharedValue(0);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const handleChange = (v: string) => {
    setText(v);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => onChange(v), 140);
  };

  const clear = () => {
    if (timer.current) clearTimeout(timer.current);
    setText('');
    onChange('');
  };

  const boxStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(focus.value, [0, 1], [theme.glassBorder, theme.accent]),
  }));

  return (
    <Animated.View
      style={[
        {
          height: 48,
          borderRadius: 18,
          borderWidth: 1.2,
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 14,
          backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(15,23,42,0.04)',
        },
        boxStyle,
      ]}
    >
      <Search size={17} color={theme.muted} />
      <TextInput
        value={text}
        onChangeText={handleChange}
        onFocus={() => {
          focus.value = withTiming(1, { duration: 180 });
        }}
        onBlur={() => {
          focus.value = withTiming(0, { duration: 180 });
        }}
        placeholder={placeholder}
        placeholderTextColor={theme.muted}
        returnKeyType="search"
        autoCorrect={false}
        style={{
          flex: 1,
          marginLeft: 10,
          fontFamily: fonts.medium,
          fontSize: 13.5,
          color: theme.text,
          paddingVertical: 0,
        }}
      />
      {text.length > 0 && (
        <Pressable onPress={clear} hitSlop={10} style={{ marginLeft: 6 }}>
          <View
            style={{
              width: 20,
              height: 20,
              borderRadius: 10,
              backgroundColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.1)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={12} color={theme.text} />
          </View>
        </Pressable>
      )}
      {badge > 0 && (
        <PressableScale
          onPress={onBadgePress}
          scaleTo={0.9}
          style={{
            marginLeft: 8,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            paddingHorizontal: 9,
            height: 26,
            borderRadius: 999,
            backgroundColor: theme.accentSoft,
          }}
        >
          <SlidersHorizontal size={12} color={theme.accentText} />
          <Txt w="extrabold" style={{ fontSize: 11, color: theme.accentText }}>
            {badge}
          </Txt>
        </PressableScale>
      )}
    </Animated.View>
  );
});

function ExportButton({
  kind,
  loading,
  disabled,
  onPress,
  isDark,
}: {
  kind: 'pdf' | 'excel';
  loading: boolean;
  disabled: boolean;
  onPress: () => void;
  isDark: boolean;
}) {
  const color = kind === 'pdf' ? palette.pdf : palette.excel;
  const rgb = kind === 'pdf' ? '239,68,68' : '22,163,74';
  const Icon = kind === 'pdf' ? FileText : FileSpreadsheet;
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      scaleTo={0.9}
      style={{
        width: 42,
        height: 42,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: `rgba(${rgb},${isDark ? 0.16 : 0.1})`,
        borderWidth: 1,
        borderColor: `rgba(${rgb},${isDark ? 0.36 : 0.28})`,
        opacity: disabled && !loading ? 0.5 : 1,
      }}
    >
      {loading ? <ActivityIndicator size="small" color={color} /> : <Icon size={18} color={color} />}
    </PressableScale>
  );
}

/* ================================================================== */
/*  Baris transaksi (swipe: kanan = edit, kiri = hapus)                */
/* ================================================================== */

const TxRow = memo(function TxRow({
  row,
  index,
  theme,
  isDark,
  isEn,
  fmt,
  onEdit,
  onDelete,
}: {
  row: Row;
  index: number;
  theme: AppTheme;
  isDark: boolean;
  isEn: boolean;
  fmt: Fmt;
  onEdit: (tx: Transaction) => void;
  onDelete: (tx: Transaction) => void;
  ver: string;
}) {
  const { tx } = row;
  const isIn = tx.type === 'income';
  const isTr = tx.type === 'transfer';

  const tint = isIn ? theme.accentText : isTr ? theme.lavenderText : theme.dangerText;
  const amountColor = isIn ? theme.accentText : isTr ? theme.lavenderText : theme.text;
  const prefix = isIn ? '+' : isTr ? '' : '-';
  const typeLabel = isIn ? (isEn ? 'Income' : 'Masuk') : isTr ? 'Transfer' : isEn ? 'Expense' : 'Keluar';

  const CatIcon = isTr ? ArrowLeftRight : ((row.catIcon ? ICONS[row.catIcon] : undefined) ?? (isIn ? ArrowDownLeft : ArrowUpRight));

  const title = tx.note || row.catName || (isTr ? 'Transfer' : typeLabel);
  const subtitle = isTr
    ? `${row.walName} → ${row.toWalName || '-'}`
    : tx.note && row.catName
      ? `${row.catName} · ${row.walName}`
      : row.walName;

  const x = useSharedValue(0);
  const armed = useSharedValue(0);

  const triggerEdit = useCallback(() => onEdit(tx), [onEdit, tx]);
  const triggerDelete = useCallback(() => onDelete(tx), [onDelete, tx]);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-14, 14])
        .failOffsetY([-10, 10])
        .onUpdate((e) => {
          const raw = e.translationX;
          const abs = Math.abs(raw);
          const v = abs > 120 ? (raw < 0 ? -1 : 1) * (120 + (abs - 120) * 0.25) : raw;
          x.value = v;
          const a = Math.abs(v) >= SWIPE_THRESH ? 1 : 0;
          if (a !== armed.value) {
            armed.value = a;
            if (a === 1) runOnJS(haptic)();
          }
        })
        .onEnd(() => {
          const v = x.value;
          if (v <= -SWIPE_THRESH) runOnJS(triggerDelete)();
          else if (v >= SWIPE_THRESH) runOnJS(triggerEdit)();
          armed.value = 0;
          x.value = withSpring(0, { damping: 20, stiffness: 260 });
        }),
    [triggerEdit, triggerDelete, x, armed],
  );

  const contentStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const editLayer = useAnimatedStyle(() => ({
    opacity: interpolate(x.value, [0, 30, SWIPE_THRESH], [0, 0.7, 1], 'clamp'),
  }));
  const editIcon = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(x.value, [0, SWIPE_THRESH, SWIPE_THRESH + 30], [0.6, 1, 1.25], 'clamp') }],
  }));
  const delLayer = useAnimatedStyle(() => ({
    opacity: interpolate(-x.value, [0, 30, SWIPE_THRESH], [0, 0.7, 1], 'clamp'),
  }));
  const delIcon = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(-x.value, [0, SWIPE_THRESH, SWIPE_THRESH + 30], [0.6, 1, 1.25], 'clamp') }],
  }));

  const rowBg = isDark ? '#171B23' : '#FFFFFF';

  return (
    <Animated.View
      entering={index < 8 ? FadeInDown.delay(index * 35).duration(260) : undefined}
      style={{ height: ROW_H + 8, paddingBottom: 8 }}
    >
      <View style={{ height: ROW_H, borderRadius: 20, overflow: 'hidden' }}>
        {/* aksi edit (kiri) */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: palette.info, justifyContent: 'center', paddingLeft: 22 },
            editLayer,
          ]}
        >
          <Animated.View style={[{ flexDirection: 'row', alignItems: 'center', gap: 6 }, editIcon]}>
            <Pencil size={18} color="#FFFFFF" />
            <Txt w="extrabold" style={{ fontSize: 12, color: '#FFFFFF' }}>
              {isEn ? 'Edit' : 'Edit'}
            </Txt>
          </Animated.View>
        </Animated.View>

        {/* aksi hapus (kanan) */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: palette.danger, justifyContent: 'center', alignItems: 'flex-end', paddingRight: 22 },
            delLayer,
          ]}
        >
          <Animated.View style={[{ flexDirection: 'row', alignItems: 'center', gap: 6 }, delIcon]}>
            <Txt w="extrabold" style={{ fontSize: 12, color: '#FFFFFF' }}>
              {isEn ? 'Delete' : 'Hapus'}
            </Txt>
            <Trash2 size={18} color="#FFFFFF" />
          </Animated.View>
        </Animated.View>

        <GestureDetector gesture={pan}>
          <Animated.View style={[{ height: ROW_H }, contentStyle]}>
            <PressableScale
              onPress={() => onEdit(tx)}
              scaleTo={0.975}
              silent
              style={{
                height: ROW_H,
                borderRadius: 20,
                backgroundColor: rowBg,
                borderWidth: 1,
                borderColor: theme.glassBorder,
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: 12,
              }}
            >
              <View
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 15,
                  backgroundColor: `${tint}18`,
                  borderWidth: 1,
                  borderColor: `${tint}28`,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <CatIcon size={19} color={tint} />
              </View>

              <View style={{ flex: 1, marginLeft: 12, paddingRight: 8 }}>
                <Txt w="bold" style={{ fontSize: 14, color: theme.text }} numberOfLines={1}>
                  {title}
                </Txt>
                <Txt style={{ fontSize: 11.5, color: theme.muted, marginTop: 2 }} numberOfLines={1}>
                  {subtitle}
                </Txt>
              </View>

              <View style={{ alignItems: 'flex-end' }}>
                <Txt w="extrabold" style={{ fontSize: 14, color: amountColor }} numberOfLines={1}>
                  {prefix}
                  {fmt(tx.amount)}
                </Txt>
                <View
                  style={{
                    marginTop: 3,
                    paddingHorizontal: 7,
                    paddingVertical: 1.5,
                    borderRadius: 999,
                    backgroundColor: `${tint}15`,
                  }}
                >
                  <Txt w="bold" style={{ fontSize: 9.5, color: tint }}>
                    {typeLabel}
                  </Txt>
                </View>
              </View>
            </PressableScale>
          </Animated.View>
        </GestureDetector>
      </View>
    </Animated.View>
  );
});

const DateHeader = memo(function DateHeader({
  label,
  sub,
  inc,
  out,
  theme,
  fmt,
}: {
  label: string;
  sub: string;
  inc: number;
  out: number;
  theme: AppTheme;
  fmt: Fmt;
  ver: string;
}) {
  const net = inc - out;
  const color = net > 0 ? theme.accentText : net < 0 ? theme.dangerText : theme.muted;
  return (
    <View
      style={{
        height: 42,
        backgroundColor: theme.bg,
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        paddingBottom: 8,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, flex: 1 }}>
        <Txt w="extrabold" style={{ fontSize: 13.5, color: theme.text }}>
          {label}
        </Txt>
        <Txt style={{ fontSize: 11, color: theme.muted }} numberOfLines={1}>
          {sub}
        </Txt>
      </View>
      <Txt w="bold" style={{ fontSize: 11.5, color }}>
        {net === 0 ? '—' : `${net > 0 ? '+' : '-'}${fmt(Math.abs(net))}`}
      </Txt>
    </View>
  );
});

/* ================================================================== */
/*  Header list: hero ringkasan + chip filter                          */
/* ================================================================== */

interface ChipCfg {
  key: string;
  Icon: React.ComponentType<{ size?: number; color?: string }>;
  label: string;
  active: boolean;
  onPress: () => void;
  onClear?: () => void;
}

const SplitBar = memo(function SplitBar({
  income,
  expense,
  track,
  incColor,
  expColor,
}: {
  income: number;
  expense: number;
  track: string;
  incColor: string;
  expColor: string;
}) {
  const total = income + expense;
  const w = useSharedValue(0);
  useEffect(() => {
    w.value = withTiming(total > 0 ? (income / total) * 100 : 0, { duration: 700, easing: Easing.out(Easing.cubic) });
  }, [income, total, w]);
  const aStyle = useAnimatedStyle(() => ({ width: `${w.value}%` }));
  return (
    <View
      style={{
        height: 8,
        borderRadius: 4,
        overflow: 'hidden',
        backgroundColor: total > 0 ? expColor : track,
      }}
    >
      <Animated.View style={[{ height: '100%', borderRadius: 4, backgroundColor: incColor }, aStyle]} />
    </View>
  );
});

const ListHeader = memo(function ListHeader({
  theme,
  isDark,
  isEn,
  fmt,
  count,
  totalIn,
  totalOut,
  chips,
  onReset,
  hasFilter,
}: {
  theme: AppTheme;
  isDark: boolean;
  isEn: boolean;
  fmt: Fmt;
  count: number;
  totalIn: number;
  totalOut: number;
  chips: ChipCfg[];
  onReset: () => void;
  hasFilter: boolean;
  ver: string;
}) {
  const net = totalIn - totalOut;
  const netColor = net > 0 ? theme.accentText : net < 0 ? theme.dangerText : theme.heroText;
  const netPrefix = net > 0 ? '+' : net < 0 ? '-' : '';

  return (
    <View style={{ paddingBottom: 6 }}>
      <LinearGradient
        pointerEvents="none"
        colors={[theme.orbSecondary, 'transparent']}
        style={{ position: 'absolute', top: -60, left: -90, width: 260, height: 260, borderRadius: 130 }}
      />

      <Animated.View entering={FadeInDown.duration(320)}>
        <LinearGradient
          colors={theme.heroColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            borderRadius: 28,
            padding: 18,
            borderWidth: 1,
            borderColor: theme.heroBorder,
            overflow: 'hidden',
            shadowColor: '#000',
            shadowOpacity: isDark ? 0.34 : 0.07,
            shadowRadius: 18,
            shadowOffset: { width: 0, height: 10 },
            elevation: 6,
          }}
        >
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: -46,
              right: -36,
              width: 140,
              height: 140,
              borderRadius: 70,
              backgroundColor: 'rgba(255,255,255,0.06)',
            }}
          />

          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              {net >= 0 ? (
                <TrendingUp size={15} color={theme.accentText} />
              ) : (
                <TrendingDown size={15} color={theme.dangerText} />
              )}
              <Txt style={{ fontSize: 12.5, color: theme.heroMuted }}>
                {isEn ? 'Net cash flow' : 'Arus kas bersih'}
              </Txt>
            </View>
            <View
              style={{
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: 999,
                backgroundColor: theme.heroBoxBg,
              }}
            >
              <Txt w="bold" style={{ fontSize: 11, color: theme.heroMuted }}>
                {count} {isEn ? 'records' : 'catatan'}
              </Txt>
            </View>
          </View>

          <AnimatedNumber
            value={Math.abs(net)}
            formatter={fmt}
            prefix={netPrefix}
            style={{ fontSize: 31, color: netColor, marginTop: 10, letterSpacing: -0.5 }}
            numberOfLines={1}
          />

          <View style={{ marginTop: 14 }}>
            <SplitBar
              income={totalIn}
              expense={totalOut}
              track={theme.heroBoxBorder}
              incColor={theme.accentText}
              expColor={theme.dangerText}
            />
          </View>

          <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
            {[
              { key: 'in', label: isEn ? 'Income' : 'Total Masuk', value: totalIn, prefix: '+', Icon: ArrowDownLeft, color: theme.accentText },
              { key: 'out', label: isEn ? 'Expense' : 'Total Keluar', value: totalOut, prefix: '-', Icon: ArrowUpRight, color: theme.dangerText },
            ].map((b) => (
              <View
                key={b.key}
                style={{
                  flex: 1,
                  padding: 12,
                  borderRadius: 18,
                  backgroundColor: theme.heroBoxBg,
                  borderWidth: 1,
                  borderColor: theme.heroBoxBorder,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                  <View
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 8,
                      backgroundColor: `${b.color}20`,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <b.Icon size={13} color={b.color} strokeWidth={2.6} />
                  </View>
                  <Txt style={{ fontSize: 11, color: theme.heroMuted }}>{b.label}</Txt>
                </View>
                <AnimatedNumber
                  value={b.value}
                  formatter={fmt}
                  prefix={b.value > 0 ? b.prefix : ''}
                  style={{ fontSize: 14.5, color: theme.heroText, marginTop: 8 }}
                  numberOfLines={1}
                />
              </View>
            ))}
          </View>
        </LinearGradient>
      </Animated.View>

      <Txt style={{ fontSize: 11, color: theme.muted, marginTop: 12, textAlign: 'center' }}>
        {isEn ? 'Swipe right to edit · swipe left to delete' : 'Geser kanan untuk edit · geser kiri untuk hapus'}
      </Txt>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingTop: 12, paddingBottom: 2 }}
      >
        {chips.map((c) => (
          <PressableScale
            key={c.key}
            onPress={c.onPress}
            scaleTo={0.93}
            style={{
              height: 38,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              borderRadius: 999,
              paddingLeft: 12,
              paddingRight: c.active && c.onClear ? 8 : 13,
              backgroundColor: c.active ? theme.accent : isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.05)',
              borderWidth: 1,
              borderColor: c.active ? theme.accent : theme.glassBorder,
            }}
          >
            <c.Icon size={14} color={c.active ? palette.onAccent : theme.muted} />
            <Txt
              w="semibold"
              style={{ fontSize: 12, color: c.active ? palette.onAccent : theme.text, maxWidth: 130 }}
              numberOfLines={1}
            >
              {c.label}
            </Txt>
            {c.active && c.onClear ? (
              <Pressable
                onPress={() => {
                  haptic();
                  c.onClear?.();
                }}
                hitSlop={8}
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: 9,
                  backgroundColor: 'rgba(255,255,255,0.28)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <X size={11} color={palette.onAccent} />
              </Pressable>
            ) : null}
          </PressableScale>
        ))}

        {hasFilter && (
          <PressableScale
            onPress={onReset}
            scaleTo={0.93}
            style={{
              height: 38,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              borderRadius: 999,
              paddingHorizontal: 13,
              backgroundColor: 'rgba(239,68,68,0.12)',
              borderWidth: 1,
              borderColor: 'rgba(239,68,68,0.28)',
            }}
          >
            <RotateCcw size={13} color={palette.danger} />
            <Txt w="bold" style={{ fontSize: 12, color: palette.danger }}>
              Reset
            </Txt>
          </PressableScale>
        )}
      </ScrollView>
    </View>
  );
});

/* ================================================================== */
/*  Screen                                                             */
/* ================================================================== */

export default function TransactionsScreen() {
  const {
    transactions,
    categories,
    wallets,
    profile,
    totalBalance,
    theme,
    isDark,
    language,
    hideBalances,
    formatMoney,
    deleteTransaction,
    openEditSheet,
  } = useFinance();

  const insets = useSafeAreaInsets();
  const router = useRouter();
  const listRef = useRef<FlatList<ListItem>>(null);

  const isEn = language === 'en';
  const tr = useCallback((id: string, en: string) => (isEn ? en : id), [isEn]);
  const ver = `${hideBalances ? 1 : 0}${language}${isDark ? 1 : 0}`;

  // formatter & edit stabil agar baris tidak render ulang tanpa sebab
  const fmtRef = useRef(formatMoney);
  fmtRef.current = formatMoney;
  const fmt = useCallback<Fmt>((n) => fmtRef.current(n), []);

  const editRef = useRef(openEditSheet);
  editRef.current = openEditSheet;
  const onEdit = useCallback((tx: Transaction) => {
    editRef.current(tx);
  }, []);

  const [query, setQuery] = useState('');
  const [searchKey, setSearchKey] = useState(0);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [categoryId, setCategoryId] = useState('all');
  const [walletId, setWalletId] = useState('all');
  const [month, setMonth] = useState('all');
  const [sort, setSort] = useState<SortMode>('newest');
  const [picker, setPicker] = useState<PickerKind | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Transaction | null>(null);
  const [pendingExport, setPendingExport] = useState<'pdf' | 'excel' | null>(null);
  const [exporting, setExporting] = useState<'pdf' | 'excel' | null>(null);
  const [showTop, setShowTop] = useState(false);

  /* ---------- scroll ---------- */
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });
  useAnimatedReaction(
    () => scrollY.value > 520,
    (v, p) => {
      if (v !== p) runOnJS(setShowTop)(v);
    },
  );
  const lineStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [0, 60], [0, 1], 'clamp'),
  }));

  const scrollTop = useCallback(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  }, []);

  /* ---------- data: diproses sekali ---------- */
  const rows = useMemo<Row[]>(() => {
    const catMap = new Map(categories.map((c) => [c.id, c]));
    const walMap = new Map(wallets.map((w) => [w.id, w]));
    const out: Row[] = transactions.map((tx) => {
      const d = new Date(tx.date);
      const cat = tx.categoryId ? catMap.get(tx.categoryId) : undefined;
      const catName = cat?.name ?? '';
      const walName = walMap.get(tx.walletId)?.name ?? '-';
      const toWalName = tx.toWalletId ? (walMap.get(tx.toWalletId)?.name ?? '-') : '';
      return {
        tx,
        t: d.getTime(),
        dayStart: new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(),
        mKey: monthKey(d),
        catName,
        catIcon: cat?.icon as IconKey | undefined,
        walName,
        toWalName,
        hay: `${tx.note ?? ''} ${catName} ${walName} ${toWalName} ${tx.amount}`.toLowerCase(),
      };
    });
    out.sort((a, b) => b.t - a.t);
    return out;
  }, [transactions, categories, wallets]);

  const q = query.trim().toLowerCase();

  const base = useMemo(
    () =>
      rows.filter((r) => {
        if (categoryId !== 'all' && r.tx.categoryId !== categoryId) return false;
        if (walletId !== 'all' && r.tx.walletId !== walletId && r.tx.toWalletId !== walletId) return false;
        if (month !== 'all' && r.mKey !== month) return false;
        if (q && !r.hay.includes(q)) return false;
        return true;
      }),
    [rows, categoryId, walletId, month, q],
  );

  const typeCounts = useMemo(() => {
    let inc = 0;
    let exp = 0;
    let trf = 0;
    for (const r of base) {
      if (r.tx.type === 'income') inc++;
      else if (r.tx.type === 'expense') exp++;
      else trf++;
    }
    return { all: base.length, income: inc, expense: exp, transfer: trf };
  }, [base]);

  const filtered = useMemo(
    () => (typeFilter === 'all' ? base : base.filter((r) => r.tx.type === typeFilter)),
    [base, typeFilter],
  );

  const sorted = useMemo(() => {
    if (sort === 'newest') return filtered;
    const copy = filtered.slice();
    if (sort === 'oldest') copy.sort((a, b) => a.t - b.t);
    else if (sort === 'high') copy.sort((a, b) => b.tx.amount - a.tx.amount);
    else copy.sort((a, b) => a.tx.amount - b.tx.amount);
    return copy;
  }, [filtered, sort]);

  const { totalIn, totalOut } = useMemo(() => {
    let inc = 0;
    let out = 0;
    for (const r of filtered) {
      if (r.tx.type === 'income') inc += r.tx.amount;
      else if (r.tx.type === 'expense') out += r.tx.amount;
    }
    return { totalIn: inc, totalOut: out };
  }, [filtered]);

  /* ---------- flatten: grup tanggal + header sticky ---------- */
  const { listData, stickyIdx } = useMemo(() => {
    const items: ListItem[] = [];
    const sticky: number[] = [];
    const grouped = sort === 'newest' || sort === 'oldest';
    const days = isEn ? DAYS_EN : DAYS_ID;
    const mons = isEn ? MON_EN : MON_ID;

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const DAY = 86400000;

    let curDay = -1;
    let header: Extract<ListItem, { kind: 'header' }> | null = null;

    sorted.forEach((r, i) => {
      if (grouped && r.dayStart !== curDay) {
        curDay = r.dayStart;
        const d = new Date(r.dayStart);
        const diff = Math.round((today - r.dayStart) / DAY);
        const label = diff === 0 ? tr('Hari ini', 'Today') : diff === 1 ? tr('Kemarin', 'Yesterday') : days[d.getDay()];
        header = {
          kind: 'header',
          key: `h-${r.dayStart}`,
          label,
          sub: `${d.getDate()} ${mons[d.getMonth()]} ${d.getFullYear()}`,
          inc: 0,
          out: 0,
        };
        sticky.push(items.length + 1); // +1 karena ListHeaderComponent
        items.push(header);
      }
      if (header) {
        if (r.tx.type === 'income') header.inc += r.tx.amount;
        else if (r.tx.type === 'expense') header.out += r.tx.amount;
      }
      items.push({ kind: 'tx', key: r.tx.id, row: r, index: i });
    });

    return { listData: items, stickyIdx: sticky };
  }, [sorted, sort, isEn, tr]);

  /* ---------- filter helpers ---------- */
  const hasFilter = q.length > 0 || typeFilter !== 'all' || categoryId !== 'all' || walletId !== 'all' || month !== 'all' || sort !== 'newest';

  const activeFilterCount =
    (categoryId !== 'all' ? 1 : 0) + (walletId !== 'all' ? 1 : 0) + (month !== 'all' ? 1 : 0) + (sort !== 'newest' ? 1 : 0);

  const resetFilters = useCallback(() => {
    haptic();
    setQuery('');
    setSearchKey((k) => k + 1);
    setTypeFilter('all');
    setCategoryId('all');
    setWalletId('all');
    setMonth('all');
    setSort('newest');
  }, []);

  const categoryOptions = useMemo<PickerOption[]>(
    () => [
      { value: 'all', label: tr('Semua kategori', 'All categories') },
      ...categories.map((c) => ({
        value: c.id,
        label: `${c.name} · ${c.type === 'income' ? tr('Masuk', 'Income') : tr('Keluar', 'Expense')}`,
      })),
    ],
    [categories, tr],
  );
  const walletOptions = useMemo<PickerOption[]>(
    () => [{ value: 'all', label: tr('Semua dompet', 'All wallets') }, ...wallets.map((w) => ({ value: w.id, label: w.name }))],
    [wallets, tr],
  );
  const monthOptions = useMemo<PickerOption[]>(
    () => [
      { value: 'all', label: tr('Semua bulan', 'All months') },
      ...lastMonths(12)
        .reverse()
        .map((m) => ({ value: m.key, label: `${MONTHS_LONG[m.month]} ${m.year}` })),
    ],
    [tr],
  );
  const sortOptions = useMemo<PickerOption[]>(
    () => [
      { value: 'newest', label: tr('Terbaru', 'Newest') },
      { value: 'oldest', label: tr('Terlama', 'Oldest') },
      { value: 'high', label: tr('Nominal terbesar', 'Highest amount') },
      { value: 'low', label: tr('Nominal terkecil', 'Lowest amount') },
    ],
    [tr],
  );

  const labelOf = (options: PickerOption[], value: string) => options.find((o) => o.value === value)?.label ?? '';

  const chips: ChipCfg[] = [
    {
      key: 'category',
      Icon: Tag,
      label: categoryId === 'all' ? tr('Kategori', 'Category') : (categories.find((c) => c.id === categoryId)?.name ?? ''),
      active: categoryId !== 'all',
      onPress: () => setPicker('category'),
      onClear: () => setCategoryId('all'),
    },
    {
      key: 'wallet',
      Icon: WalletIcon,
      label: walletId === 'all' ? tr('Dompet', 'Wallet') : (wallets.find((w) => w.id === walletId)?.name ?? ''),
      active: walletId !== 'all',
      onPress: () => setPicker('wallet'),
      onClear: () => setWalletId('all'),
    },
    {
      key: 'month',
      Icon: CalendarDays,
      label: month === 'all' ? tr('Bulan', 'Month') : labelOf(monthOptions, month),
      active: month !== 'all',
      onPress: () => setPicker('month'),
      onClear: () => setMonth('all'),
    },
    {
      key: 'sort',
      Icon: ArrowUpDown,
      label: labelOf(sortOptions, sort),
      active: sort !== 'newest',
      onPress: () => setPicker('sort'),
      onClear: () => setSort('newest'),
    },
  ];

  const pickerConfig = {
    category: { title: tr('Filter Kategori', 'Filter Category'), options: categoryOptions, value: categoryId, set: (v: string) => setCategoryId(v) },
    wallet: { title: tr('Filter Dompet', 'Filter Wallet'), options: walletOptions, value: walletId, set: (v: string) => setWalletId(v) },
    month: { title: tr('Filter Bulan', 'Filter Month'), options: monthOptions, value: month, set: (v: string) => setMonth(v) },
    sort: { title: tr('Urutkan', 'Sort by'), options: sortOptions, value: sort, set: (v: string) => setSort(v as SortMode) },
  } as const;
  const activePicker = picker ? pickerConfig[picker] : null;

  const typeOptions: { key: TypeFilter; label: string; count: number }[] = [
    { key: 'all', label: tr('Semua', 'All'), count: typeCounts.all },
    { key: 'income', label: tr('Masuk', 'Income'), count: typeCounts.income },
    { key: 'expense', label: tr('Keluar', 'Expense'), count: typeCounts.expense },
    { key: 'transfer', label: 'Transfer', count: typeCounts.transfer },
  ];

  /* ---------- export ---------- */
  const requestExport = (kind: 'pdf' | 'excel') => {
    if (exporting) return;
    haptic();
    if (filtered.length === 0) {
      Alert.alert(
        tr('Tidak ada data', 'No data'),
        tr(
          'Tidak ada transaksi untuk diexport. Ubah filter atau tambahkan transaksi terlebih dahulu.',
          'There are no transactions to export. Change the filters or add a transaction first.',
        ),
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
        transactions: filtered.map((r) => r.tx),
        categories,
        totalBalance,
      };
      if (kind === 'pdf') await exportTransactionsPDF(payload);
      else await exportTransactionsExcel(payload);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch (err) {
      Alert.alert(
        `${tr('Gagal Export', 'Export failed')} ${kind.toUpperCase()}`,
        err instanceof Error ? err.message : tr('Terjadi kesalahan saat membuat laporan.', 'Something went wrong while creating the report.'),
      );
    } finally {
      setExporting(null);
    }
  };

  /* ---------- render ---------- */
  const requestDelete = useCallback((tx: Transaction) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    setPendingDelete(tx);
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: ListItem }) =>
      item.kind === 'header' ? (
        <DateHeader label={item.label} sub={item.sub} inc={item.inc} out={item.out} theme={theme} fmt={fmt} ver={ver} />
      ) : (
        <TxRow
          row={item.row}
          index={item.index}
          theme={theme}
          isDark={isDark}
          isEn={isEn}
          fmt={fmt}
          onEdit={onEdit}
          onDelete={requestDelete}
          ver={ver}
        />
      ),
    [theme, isDark, isEn, fmt, onEdit, requestDelete, ver],
  );

  const headerEl = (
    <ListHeader
      theme={theme}
      isDark={isDark}
      isEn={isEn}
      fmt={fmt}
      count={filtered.length}
      totalIn={totalIn}
      totalOut={totalOut}
      chips={chips}
      onReset={resetFilters}
      hasFilter={hasFilter}
      ver={ver}
    />
  );

  const emptyEl = (
    <Animated.View entering={FadeIn.duration(260)} style={{ alignItems: 'center', paddingVertical: 44, paddingHorizontal: 24 }}>
      <View
        style={{
          width: 74,
          height: 74,
          borderRadius: 26,
          backgroundColor: theme.accentSoft,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {hasFilter ? <SearchX size={32} color={theme.accentText} /> : <Receipt size={32} color={theme.accentText} />}
      </View>
      <Txt w="extrabold" style={{ fontSize: 16, color: theme.text, marginTop: 16 }}>
        {hasFilter ? tr('Tidak ada transaksi yang cocok', 'No matching transactions') : tr('Belum ada transaksi', 'No transactions yet')}
      </Txt>
      <Txt style={{ fontSize: 12.5, color: theme.muted, marginTop: 6, textAlign: 'center', lineHeight: 18 }}>
        {hasFilter
          ? tr('Coba ubah filter atau kata kunci pencarian kamu.', 'Try changing your filters or search keywords.')
          : tr('Catat pemasukan atau pengeluaran pertamamu untuk mulai melihat riwayat di sini.', 'Log your first income or expense to see your history here.')}
      </Txt>
      <PressableScale
        onPress={hasFilter ? resetFilters : () => router.push('/add-transaction')}
        style={{
          marginTop: 18,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 7,
          paddingHorizontal: 18,
          height: 42,
          borderRadius: 999,
          backgroundColor: theme.accent,
        }}
      >
        {hasFilter ? <RotateCcw size={15} color={palette.onAccent} /> : <Plus size={16} color={palette.onAccent} />}
        <Txt w="extrabold" style={{ fontSize: 12.5, color: palette.onAccent }}>
          {hasFilter ? tr('Reset filter', 'Reset filters') : tr('Tambah transaksi', 'Add transaction')}
        </Txt>
      </PressableScale>
    </Animated.View>
  );

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: theme.bg }}>
      {/* ===== Bagian atas yang menempel (pinned) ===== */}
      <View style={{ paddingTop: insets.top + 12, paddingHorizontal: 20, gap: 12 }}>
        <Animated.View
          entering={FadeInDown.duration(280)}
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
        >
          <View style={{ flex: 1, marginRight: 10 }}>
            <Txt w="extrabold" style={{ fontSize: 26, color: theme.text, letterSpacing: -0.5 }}>
              {tr('Transaksi', 'Transactions')}
            </Txt>
            <Txt style={{ fontSize: 12.5, color: theme.muted, marginTop: 2 }}>
              {filtered.length} {tr('catatan ditampilkan', 'records shown')}
            </Txt>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <ExportButton
              kind="pdf"
              loading={exporting === 'pdf'}
              disabled={exporting !== null}
              onPress={() => requestExport('pdf')}
              isDark={isDark}
            />
            <ExportButton
              kind="excel"
              loading={exporting === 'excel'}
              disabled={exporting !== null}
              onPress={() => requestExport('excel')}
              isDark={isDark}
            />
          </View>
        </Animated.View>

        <SearchBar
          key={searchKey}
          onChange={setQuery}
          placeholder={tr('Cari catatan, kategori, dompet…', 'Search notes, categories, wallets…')}
          theme={theme}
          isDark={isDark}
          badge={activeFilterCount}
          onBadgePress={scrollTop}
        />

        <Segmented options={typeOptions} value={typeFilter} onChange={setTypeFilter} theme={theme} isDark={isDark} />

        <Animated.View style={[{ height: StyleSheet.hairlineWidth, backgroundColor: theme.border, marginHorizontal: -20 }, lineStyle]} />
      </View>

      {/* ===== Daftar ===== */}
      <Animated.FlatList
        ref={listRef as never}
        data={listData}
        keyExtractor={(item: ListItem) => item.key}
        renderItem={renderItem as never}
        ListHeaderComponent={headerEl}
        ListEmptyComponent={emptyEl}
        ListFooterComponent={<ScreenFooter onScrollTop={scrollTop} />}
        stickyHeaderIndices={stickyIdx.length ? stickyIdx : undefined}
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        initialNumToRender={10}
        maxToRenderPerBatch={8}
        updateCellsBatchingPeriod={40}
        windowSize={9}
        removeClippedSubviews={Platform.OS === 'android'}
      />

      {/* ===== FAB ===== */}
      <View
        pointerEvents="box-none"
        style={{ position: 'absolute', right: 20, bottom: insets.bottom + FAB_BOTTOM_OFFSET, alignItems: 'center', gap: 12 }}
      >
        {showTop && (
          <Animated.View entering={ZoomIn.duration(180)} exiting={ZoomOut.duration(140)}>
            <PressableScale
              onPress={scrollTop}
              scaleTo={0.88}
              style={{
                width: 44,
                height: 44,
                borderRadius: 16,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: isDark ? '#1B2029' : '#FFFFFF',
                borderWidth: 1,
                borderColor: theme.glassBorder,
                shadowColor: '#000',
                shadowOpacity: isDark ? 0.4 : 0.12,
                shadowRadius: 10,
                shadowOffset: { width: 0, height: 4 },
                elevation: 6,
              }}
            >
              <ChevronUp size={20} color={theme.text} />
            </PressableScale>
          </Animated.View>
        )}

        <PressableScale
          onPress={() => router.push('/add-transaction')}
          scaleTo={0.9}
          style={{
            width: 56,
            height: 56,
            borderRadius: 20,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: theme.accent,
            shadowColor: theme.accent,
            shadowOpacity: 0.4,
            shadowRadius: 14,
            shadowOffset: { width: 0, height: 6 },
            elevation: 8,
          }}
        >
          <Plus size={26} color={palette.onAccent} strokeWidth={2.6} />
        </PressableScale>
      </View>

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

      {/* Konfirmasi Export */}
      <ConfirmDialog
        visible={pendingExport !== null}
        title={pendingExport === 'pdf' ? tr('Export Laporan PDF?', 'Export PDF report?') : tr('Export Laporan Excel?', 'Export Excel report?')}
        message={tr(
          `Sebanyak ${filtered.length} transaksi (Masuk ${formatMoney(totalIn)} / Keluar ${formatMoney(totalOut)}) akan dibuat menjadi file ${pendingExport?.toUpperCase()}. Lanjutkan?`,
          `${filtered.length} transactions (Income ${formatMoney(totalIn)} / Expense ${formatMoney(totalOut)}) will be exported as a ${pendingExport?.toUpperCase()} file. Continue?`,
        )}
        confirmLabel={pendingExport === 'pdf' ? tr('Buat PDF', 'Create PDF') : tr('Buat Excel', 'Create Excel')}
        accentColor={pendingExport === 'pdf' ? palette.pdf : palette.excel}
        icon="info"
        onCancel={() => setPendingExport(null)}
        onConfirm={confirmExport}
      />

      {/* Konfirmasi Hapus */}
      <ConfirmDialog
        visible={pendingDelete !== null}
        title={tr('Hapus transaksi?', 'Delete transaction?')}
        message={tr(
          'Transaksi ini akan dihapus permanen dan saldo dompet akan disesuaikan kembali.',
          'This transaction will be permanently deleted and your wallet balance will be adjusted.',
        )}
        confirmLabel={tr('Hapus', 'Delete')}
        destructive
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) deleteTransaction(pendingDelete.id);
          setPendingDelete(null);
        }}
      />
    </GestureHandlerRootView>
  );
}