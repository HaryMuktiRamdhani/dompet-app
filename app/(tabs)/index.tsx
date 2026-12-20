import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  Pressable,
  type PressableProps,
  type StyleProp,
  View,
  type ViewStyle,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle } from 'react-native-svg';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Banknote,
  BarChart3,
  Bell,
  Building2,
  ChevronRight,
  Eye,
  EyeOff,
  Lightbulb,
  Moon,
  Plus,
  Settings,
  Sparkles,
  Sun,
  TrendingDown,
  TrendingUp,
  Wallet as WalletIcon,
} from 'lucide-react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  Extrapolation,
  LinearTransition,
  interpolate,
  useAnimatedProps,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AnimatedNumber from '@/components/AnimatedNumber';
import GlassCard from '@/components/GlassCard';
import ScreenFooter from '@/components/ScreenFooter';
import StackedWalletDeck from '@/components/StackedWalletDeck';
import Txt from '@/components/Txt';
import { ICONS } from '@/constants/icons';
import { palette } from '@/constants/theme';
import { useFinance } from '@/context/FinanceContext';
import type { IconKey, TransactionType } from '@/types/finance';

type TxFilter = 'all' | TransactionType;
type AppTheme = ReturnType<typeof useFinance>['theme'];

const APressable = Animated.createAnimatedComponent(Pressable);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const haptic = () => Haptics.selectionAsync().catch(() => {});

/* ------------------------------------------------------------------ */
/*  Reusable building blocks                                           */
/* ------------------------------------------------------------------ */

type PressableScaleProps = Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
  scaleTo?: number;
  withHaptic?: boolean;
};

function PressableScale({
  children,
  onPress,
  style,
  scaleTo = 0.95,
  withHaptic = true,
  ...rest
}: PressableScaleProps) {
  const scale = useSharedValue(1);
  const aStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <APressable
      {...rest}
      onPress={(e) => {
        if (withHaptic) haptic();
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

function IconButton({
  theme,
  onPress,
  children,
  label,
}: {
  theme: AppTheme;
  onPress: () => void;
  children: React.ReactNode;
  label?: string;
}) {
  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.88}
      accessibilityLabel={label}
      style={{
        width: 40,
        height: 40,
        borderRadius: 14,
        backgroundColor: theme.glassBg,
        borderWidth: 1,
        borderColor: theme.glassBorder,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {children}
    </PressableScale>
  );
}

function SectionHeader({
  theme,
  title,
  subtitle,
  actionLabel,
  onAction,
  size = 17,
}: {
  theme: AppTheme;
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  size?: number;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12,
      }}
    >
      <View style={{ flex: 1 }}>
        <Txt w="extrabold" style={{ fontSize: size, color: theme.text }}>
          {title}
        </Txt>
        {subtitle ? (
          <Txt style={{ fontSize: 11, color: theme.muted, marginTop: 2 }}>{subtitle}</Txt>
        ) : null}
      </View>
      {actionLabel && onAction ? (
        <PressableScale
          onPress={onAction}
          scaleTo={0.92}
          hitSlop={8}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}
        >
          <Txt w="bold" style={{ fontSize: 12, color: theme.accentText }}>
            {actionLabel}
          </Txt>
          <ChevronRight size={14} color={theme.accentText} />
        </PressableScale>
      ) : null}
    </View>
  );
}

/** Ring progress animasi (react-native-svg + reanimated) */
function BudgetRing({
  size = 96,
  stroke = 10,
  pct,
  color,
  trackColor,
  children,
}: {
  size?: number;
  stroke?: number;
  pct: number;
  color: string;
  trackColor: string;
  children?: React.ReactNode;
}) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      250,
      withTiming(Math.min(1, Math.max(0, pct / 100)), {
        duration: 1000,
        easing: Easing.out(Easing.cubic),
      }),
    );
  }, [pct, progress]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circ * (1 - progress.value),
  }));

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={trackColor}
          strokeWidth={stroke}
          fill="none"
        />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circ} ${circ}`}
          animatedProps={animatedProps}
          rotation={-90}
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      {children}
    </View>
  );
}

function DayBar({
  index,
  income,
  expense,
  maxVal,
  label,
  active,
  theme,
  onPress,
}: {
  index: number;
  income: number;
  expense: number;
  maxVal: number;
  label: string;
  active: boolean;
  theme: AppTheme;
  onPress: () => void;
}) {
  const incTarget = income > 0 ? Math.max(8, (income / maxVal) * 78) : 4;
  const expTarget = expense > 0 ? Math.max(8, (expense / maxVal) * 78) : 4;

  const incH = useSharedValue(4);
  const expH = useSharedValue(4);

  useEffect(() => {
    incH.value = withDelay(index * 55, withSpring(incTarget, { damping: 14, stiffness: 110 }));
    expH.value = withDelay(index * 55 + 40, withSpring(expTarget, { damping: 14, stiffness: 110 }));
  }, [incTarget, expTarget, index, incH, expH]);

  const incStyle = useAnimatedStyle(() => ({ height: incH.value }));
  const expStyle = useAnimatedStyle(() => ({ height: expH.value }));

  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.9}
      style={{
        flex: 1,
        alignItems: 'center',
        paddingVertical: 4,
        borderRadius: 12,
        backgroundColor: active ? theme.accentSoft : 'transparent',
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 82 }}>
        <Animated.View
          style={[
            {
              width: 7,
              borderRadius: 4,
              backgroundColor: income > 0 ? theme.accentText : theme.border,
            },
            incStyle,
          ]}
        />
        <Animated.View
          style={[
            {
              width: 7,
              borderRadius: 4,
              backgroundColor: expense > 0 ? theme.dangerText : theme.border,
            },
            expStyle,
          ]}
        />
      </View>
      <Txt
        w={active ? 'extrabold' : 'medium'}
        style={{
          fontSize: 10,
          marginTop: 6,
          color: active ? theme.accentText : theme.muted,
        }}
      >
        {label}
      </Txt>
    </PressableScale>
  );
}

function CategoryBar({ pct, color, delay, track }: { pct: number; color: string; delay: number; track: string }) {
  const w = useSharedValue(0);

  useEffect(() => {
    w.value = withDelay(delay, withTiming(Math.max(4, pct), { duration: 700, easing: Easing.out(Easing.cubic) }));
  }, [pct, delay, w]);

  const aStyle = useAnimatedStyle(() => ({ width: `${w.value}%` }));

  return (
    <View style={{ height: 6, borderRadius: 3, backgroundColor: track, overflow: 'hidden' }}>
      <Animated.View style={[{ height: '100%', borderRadius: 3, backgroundColor: color }, aStyle]} />
    </View>
  );
}

function SegmentedFilter({
  options,
  value,
  onChange,
  theme,
}: {
  options: { key: TxFilter; label: string }[];
  value: TxFilter;
  onChange: (k: TxFilter) => void;
  theme: AppTheme;
}) {
  const PAD = 4;
  const BORDER = 1;
  const [width, setWidth] = useState(0);
  const x = useSharedValue(0);
  const segW = width > 0 ? (width - PAD * 2 - BORDER * 2) / options.length : 0;
  const idx = Math.max(0, options.findIndex((o) => o.key === value));

  useEffect(() => {
    if (segW > 0) {
      x.value = withTiming(idx * segW, {
        duration: 220,
        easing: Easing.out(Easing.cubic),
      });
    }
  }, [idx, segW, x]);

  const indicatorStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{
        flexDirection: 'row',
        padding: PAD,
        borderRadius: 16,
        overflow: 'hidden',
        backgroundColor: theme.glassBg,
        borderWidth: BORDER,
        borderColor: theme.glassBorder,
        marginBottom: 12,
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
            indicatorStyle,
          ]}
        />
      )}
      {options.map((o) => {
        const active = o.key === value;
        return (
          <Pressable
            key={o.key}
            onPress={() => {
              haptic();
              onChange(o.key);
            }}
            style={{ flex: 1, paddingVertical: 8, alignItems: 'center' }}
          >
            <Txt
              w="bold"
              style={{ fontSize: 11, color: active ? palette.onAccent : theme.muted }}
              numberOfLines={1}
            >
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/*  Screen                                                             */
/* ------------------------------------------------------------------ */

export default function HomeScreen() {
  const {
    profile,
    wallets,
    transactions,
    totalBalance,
    getWallet,
    getCategory,
    theme,
    isDark,
    toggleTheme,
    language,
    t,
    formatMoney,
    hideBalances,
    setHideBalances,
    readNotifIds,
    openEditSheet,
  } = useFinance();

  const insets = useSafeAreaInsets();
  const router = useRouter();
  const scrollRef = useRef<Animated.ScrollView>(null);
  const scrollY = useSharedValue(0);

  const isEn = language === 'en';
  const [txFilter, setTxFilter] = useState<TxFilter>('all');
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(6);

  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });

  /* ---------- animated compact header ---------- */
  const compactStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [70, 130], [0, 1], Extrapolation.CLAMP),
    transform: [
      {
        translateY: interpolate(scrollY.value, [70, 130], [-12, 0], Extrapolation.CLAMP),
      },
    ],
  }));

  const orbStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(scrollY.value, [0, 400], [0, -60], Extrapolation.CLAMP) },
    ],
  }));

  /* ---------- pulse untuk insight ---------- */
  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.12, { duration: 900, easing: Easing.inOut(Easing.quad) }),
        withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
  }, [pulse]);
  const pulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  /* ---------- data ---------- */
  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 11) return t.greetingMorning;
    if (h < 15) return t.greetingAfternoon;
    if (h < 18) return t.greetingEvening;
    return t.greetingNight;
  }, [t]);

  const monthStats = useMemo(() => {
    const now = new Date();
    const m = now.getMonth();
    const y = now.getFullYear();

    let income = 0;
    let expense = 0;
    let txCount = 0;

    for (const tx of transactions) {
      const d = new Date(tx.date);
      if (d.getMonth() === m && d.getFullYear() === y) {
        txCount += 1;
        if (tx.type === 'income') income += tx.amount;
        if (tx.type === 'expense') expense += tx.amount;
      }
    }

    const net = income - expense;
    const savingsRate = income > 0 ? Math.max(0, Math.round((net / income) * 100)) : 0;
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const daysLeft = Math.max(1, daysInMonth - now.getDate() + 1);

    return { income, expense, net, savingsRate, txCount, daysLeft };
  }, [transactions]);

  const budgetLimit = profile.budgetLimit > 0 ? profile.budgetLimit : 3_000_000;
  const budgetPct = Math.min(100, Math.round((monthStats.expense / budgetLimit) * 100));
  const rawBudgetPct = Math.round((monthStats.expense / budgetLimit) * 100);
  const remainingBudget = Math.max(0, budgetLimit - monthStats.expense);
  const dailySafeAllowance = Math.round(remainingBudget / monthStats.daysLeft);

  const budgetColor =
    rawBudgetPct >= 100
      ? theme.dangerText
      : rawBudgetPct >= 80
        ? palette.warning
        : theme.accentText;
  const budgetStatusLabel =
    rawBudgetPct >= 100 ? t.overBudget : rawBudgetPct >= 80 ? t.nearBudget : t.safeBudget;

  const trackColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)';

  const groupTotals = useMemo(() => {
    const sum = (g: string) =>
      wallets.filter((w) => w.group === g).reduce((s, w) => s + w.balance, 0);
    return { cash: sum('cash'), ewallet: sum('ewallet'), bank: sum('bank') };
  }, [wallets]);

  const last7Days = useMemo(() => {
    const dayNamesId = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    const dayNamesEn = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const names = isEn ? dayNamesEn : dayNamesId;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today);
      d.setDate(today.getDate() - (6 - i));
      return {
        key: `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`,
        label: names[d.getDay()],
        dateNum: d.getDate(),
        income: 0,
        expense: 0,
      };
    });

    const map = new Map(days.map((d) => [d.key, d]));

    for (const tx of transactions) {
      const td = new Date(tx.date);
      const bucket = map.get(`${td.getFullYear()}-${td.getMonth()}-${td.getDate()}`);
      if (!bucket) continue;
      if (tx.type === 'income') bucket.income += tx.amount;
      if (tx.type === 'expense') bucket.expense += tx.amount;
    }

    const maxVal = Math.max(1, ...days.map((d) => Math.max(d.income, d.expense)));
    return { days, maxVal };
  }, [transactions, isEn]);

  const activeDay = last7Days.days[selectedDayIdx] ?? last7Days.days[6];

  const topCategories = useMemo(() => {
    const now = new Date();
    const m = now.getMonth();
    const y = now.getFullYear();
    const map = new Map<string, number>();

    for (const tx of transactions) {
      if (tx.type !== 'expense' || !tx.categoryId) continue;
      const d = new Date(tx.date);
      if (d.getMonth() !== m || d.getFullYear() !== y) continue;
      map.set(tx.categoryId, (map.get(tx.categoryId) ?? 0) + tx.amount);
    }

    return Array.from(map.entries())
      .map(([catId, amount]) => {
        const cat = getCategory(catId);
        return {
          id: catId,
          name: cat?.name ?? (isEn ? 'Other' : 'Lainnya'),
          icon: (cat?.icon ?? 'wallet') as IconKey,
          amount,
          pct: monthStats.expense > 0 ? Math.round((amount / monthStats.expense) * 100) : 0,
        };
      })
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 4);
  }, [transactions, getCategory, monthStats.expense, isEn]);

  const filteredRecent = useMemo(() => {
    const base =
      txFilter === 'all' ? transactions : transactions.filter((tx) => tx.type === txFilter);
    return base.slice(0, 8);
  }, [transactions, txFilter]);

  const insight = useMemo(() => {
    if (transactions.length === 0) {
      return {
        title: isEn ? 'Start your tracking habit' : 'Mulai kebiasaan mencatat',
        desc: isEn
          ? 'Log your first expense or income to unlock cash flow insights.'
          : 'Catat pengeluaran atau pemasukan pertamamu untuk melihat analisa arus kas.',
      };
    }
    if (rawBudgetPct >= 100) {
      return {
        title: isEn ? 'Monthly budget exceeded' : 'Budget bulanan terlewati',
        desc: isEn
          ? `Your spending is at ${rawBudgetPct}% of your limit. Review your top categories in Analytics.`
          : `Pengeluaranmu sudah mencapai ${rawBudgetPct}% dari batas. Cek kategori terbesar di Analitik.`,
      };
    }
    if (topCategories.length > 0 && topCategories[0].pct >= 40) {
      return {
        title: isEn
          ? `${topCategories[0].name} dominates spending`
          : `${topCategories[0].name} mendominasi pengeluaran`,
        desc: isEn
          ? `It accounts for ${topCategories[0].pct}% of this month's expenses (${formatMoney(topCategories[0].amount)}).`
          : `Porsinya mencapai ${topCategories[0].pct}% dari total bulan ini (${formatMoney(topCategories[0].amount)}).`,
      };
    }
    if (monthStats.savingsRate >= 25) {
      return {
        title: isEn ? 'Great savings momentum!' : 'Laju tabungan kamu mantap!',
        desc: isEn
          ? `You are keeping ${monthStats.savingsRate}% of your income this month. Keep it up!`
          : `Kamu berhasil menyisihkan ${monthStats.savingsRate}% dari pemasukan bulan ini. Pertahankan!`,
      };
    }
    return {
      title: isEn ? 'Cash flow looks balanced' : 'Arus kas terlihat cukup stabil',
      desc: isEn
        ? `Safe daily spend for the next ${monthStats.daysLeft} days is around ${formatMoney(dailySafeAllowance)}.`
        : `Jatah aman harian untuk ${monthStats.daysLeft} hari ke depan sekitar ${formatMoney(dailySafeAllowance)}.`,
    };
  }, [
    transactions.length,
    isEn,
    rawBudgetPct,
    topCategories,
    formatMoney,
    monthStats.savingsRate,
    monthStats.daysLeft,
    dailySafeAllowance,
  ]);

  const unreadCount = readNotifIds.length === 0 && transactions.length > 0 ? 1 : 0;

  const formatShortDate = (iso: string) => {
    const d = new Date(iso);
    const startToday = new Date();
    startToday.setHours(0, 0, 0, 0);
    const startDay = new Date(d);
    startDay.setHours(0, 0, 0, 0);
    const diff = Math.round((startToday.getTime() - startDay.getTime()) / 86400000);
    if (diff === 0) return isEn ? 'Today' : 'Hari ini';
    if (diff === 1) return isEn ? 'Yesterday' : 'Kemarin';
    const monthsId = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const monthsEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${d.getDate()} ${(isEn ? monthsEn : monthsId)[d.getMonth()]}`;
  };

  const enter = (delay: number) => FadeInDown.delay(delay).springify().damping(18).stiffness(140);

  const avatar = (size: number, radius: number, fontSize: number) =>
    profile.photoUri ? (
      <Image
        source={{ uri: profile.photoUri }}
        style={{
          width: size,
          height: size,
          borderRadius: radius,
          borderWidth: 2,
          borderColor: theme.accent,
        }}
      />
    ) : (
      <View
        style={{
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: theme.accent,
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: theme.accent,
          shadowOpacity: 0.3,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 4 },
          elevation: 6,
        }}
      >
        <Txt w="extrabold" style={{ fontSize, color: palette.onAccent }}>
          {profile.name.charAt(0).toUpperCase()}
        </Txt>
      </View>
    );

  const quickActions = [
    {
      key: 'expense',
      label: isEn ? 'Expense' : 'Keluar',
      Icon: ArrowUpRight,
      color: theme.dangerText,
      onPress: () => router.push('/add-transaction?type=expense'),
    },
    {
      key: 'income',
      label: isEn ? 'Income' : 'Masuk',
      Icon: ArrowDownLeft,
      color: theme.accentText,
      onPress: () => router.push('/add-transaction?type=income'),
    },
    {
      key: 'transfer',
      label: t.transfer,
      Icon: ArrowLeftRight,
      color: theme.lavenderText,
      onPress: () => router.push('/add-transaction?type=transfer'),
    },
    {
      key: 'analytics',
      label: t.analyticsTitle,
      Icon: BarChart3,
      color: palette.info,
      onPress: () => router.push('/(tabs)/analytics'),
    },
  ];

  const groups = [
    { key: 'cash', label: t.groupLabelCash, value: groupTotals.cash, Icon: Banknote, color: theme.accentText },
    { key: 'ewallet', label: t.groupLabelEwallet, value: groupTotals.ewallet, Icon: WalletIcon, color: palette.info },
    { key: 'bank', label: t.groupLabelBank, value: groupTotals.bank, Icon: Building2, color: theme.lavenderText },
  ];

  const filterOptions: { key: TxFilter; label: string }[] = [
    { key: 'all', label: t.all },
    { key: 'expense', label: isEn ? 'Expense' : 'Keluar' },
    { key: 'income', label: isEn ? 'Income' : 'Masuk' },
    { key: 'transfer', label: t.transfer },
  ];

  const barColors = [theme.accentText, theme.lavenderText, palette.info, palette.warning];

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      {/* Ambient Glass Orbs (parallax) */}
      <Animated.View
        pointerEvents="none"
        style={[{ position: 'absolute', top: -70, right: -80, width: 280, height: 280 }, orbStyle]}
      >
        <LinearGradient
          colors={[theme.orbPrimary, 'transparent']}
          style={{ flex: 1, borderRadius: 140 }}
        />
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={[{ position: 'absolute', top: 340, left: -100, width: 280, height: 280 }, orbStyle]}
      >
        <LinearGradient
          colors={[theme.orbSecondary, 'transparent']}
          style={{ flex: 1, borderRadius: 140 }}
        />
      </Animated.View>

      <Animated.ScrollView
        ref={scrollRef}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + 12,
          paddingHorizontal: 20,
          gap: 22,
        }}
      >
        {/* 1. HEADER */}
        <Animated.View
          entering={enter(0)}
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
        >
          <PressableScale
            onPress={() => router.push('/(tabs)/profile')}
            scaleTo={0.97}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}
          >
            {avatar(46, 16, 19)}
            <View style={{ flex: 1 }}>
              <Txt style={{ fontSize: 12, color: theme.muted }}>{greeting},</Txt>
              <Txt w="extrabold" style={{ fontSize: 18, color: theme.text }} numberOfLines={1}>
                {profile.name}
              </Txt>
            </View>
          </PressableScale>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <IconButton
              theme={theme}
              onPress={toggleTheme}
              label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? (
                <Sun size={18} color={palette.warning} />
              ) : (
                <Moon size={18} color={theme.lavenderText} />
              )}
            </IconButton>

            <IconButton theme={theme} onPress={() => router.push('/notifications')}>
              <Bell size={18} color={theme.text} />
              {unreadCount > 0 && (
                <View
                  style={{
                    position: 'absolute',
                    top: 9,
                    right: 10,
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: palette.danger,
                    borderWidth: 1.5,
                    borderColor: theme.bg,
                  }}
                />
              )}
            </IconButton>

            <IconButton theme={theme} onPress={() => router.push('/settings')}>
              <Settings size={18} color={theme.text} />
            </IconButton>
          </View>
        </Animated.View>

        {/* 2. HERO TOTAL SALDO */}
        <Animated.View entering={enter(60)}>
          <LinearGradient
            colors={theme.heroColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              borderRadius: 30,
              padding: 22,
              borderWidth: 1,
              borderColor: theme.heroBorder,
              overflow: 'hidden',
              shadowColor: '#000',
              shadowOpacity: isDark ? 0.38 : 0.08,
              shadowRadius: 22,
              shadowOffset: { width: 0, height: 12 },
              elevation: 8,
            }}
          >
            {/* dekorasi */}
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: -50,
                right: -40,
                width: 160,
                height: 160,
                borderRadius: 80,
                backgroundColor: 'rgba(255,255,255,0.06)',
              }}
            />
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                bottom: -60,
                left: -30,
                width: 130,
                height: 130,
                borderRadius: 65,
                backgroundColor: 'rgba(255,255,255,0.04)',
              }}
            />

            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 10,
                    backgroundColor: theme.heroBoxBg,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <WalletIcon size={14} color={theme.heroMuted} />
                </View>
                <Txt style={{ color: theme.heroMuted, fontSize: 13 }}>{t.totalBalance}</Txt>
              </View>

              <PressableScale
                onPress={() => setHideBalances(!hideBalances)}
                hitSlop={10}
                scaleTo={0.85}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 11,
                  backgroundColor: theme.heroBoxBg,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {hideBalances ? (
                  <EyeOff size={16} color={theme.heroMuted} />
                ) : (
                  <Eye size={16} color={theme.heroMuted} />
                )}
              </PressableScale>
            </View>

            <AnimatedNumber
              value={totalBalance}
              formatter={formatMoney}
              style={{ fontSize: 34, color: theme.heroText, marginTop: 14, letterSpacing: -0.6 }}
            />

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
              <View
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: 999,
                  backgroundColor:
                    monthStats.net >= 0 ? theme.accentSoft : 'rgba(239,68,68,0.14)',
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                {monthStats.net >= 0 ? (
                  <TrendingUp size={12} color={theme.accentText} />
                ) : (
                  <TrendingDown size={12} color={theme.dangerText} />
                )}
                <Txt
                  w="bold"
                  style={{
                    fontSize: 11,
                    color: monthStats.net >= 0 ? theme.accentText : theme.dangerText,
                  }}
                >
                  {monthStats.net >= 0 ? t.surplus : t.deficit}
                </Txt>
              </View>
              <Txt style={{ fontSize: 11, color: theme.heroMuted }}>
                {wallets.length} {t.walletsCount} · {monthStats.txCount}{' '}
                {isEn ? 'tx this month' : 'transaksi bulan ini'}
              </Txt>
            </View>

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 20 }}>
              {[
                {
                  key: 'in',
                  label: t.income,
                  value: monthStats.income,
                  Icon: ArrowDownLeft,
                  color: theme.accentText,
                },
                {
                  key: 'out',
                  label: t.expense,
                  value: monthStats.expense,
                  Icon: ArrowUpRight,
                  color: theme.dangerText,
                },
              ].map((b) => (
                <PressableScale
                  key={b.key}
                  onPress={() => router.push('/(tabs)/analytics')}
                  scaleTo={0.96}
                  style={{
                    flex: 1,
                    borderRadius: 20,
                    padding: 12,
                    backgroundColor: theme.heroBoxBg,
                    borderWidth: 1,
                    borderColor: theme.heroBoxBorder,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: 9,
                        backgroundColor: `${b.color}20`,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <b.Icon size={14} color={b.color} strokeWidth={2.6} />
                    </View>
                    <Txt style={{ color: theme.heroMuted, fontSize: 11 }}>{b.label}</Txt>
                  </View>
                  <AnimatedNumber
                    value={b.value}
                    formatter={formatMoney}
                    style={{ color: theme.heroText, fontSize: 15, marginTop: 8 }}
                    numberOfLines={1}
                  />
                </PressableScale>
              ))}
            </View>
          </LinearGradient>
        </Animated.View>

        {/* 3. AKSI CEPAT */}
        <Animated.View entering={enter(120)}>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {quickActions.map((item) => (
              <PressableScale
                key={item.key}
                onPress={item.onPress}
                scaleTo={0.92}
                style={{ flex: 1 }}
              >
                <GlassCard
                  radius={22}
                  contentStyle={{ paddingVertical: 14, alignItems: 'center', gap: 8 }}
                >
                  <View
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 15,
                      backgroundColor: `${item.color}1A`,
                      borderWidth: 1,
                      borderColor: `${item.color}30`,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <item.Icon size={19} color={item.color} strokeWidth={2.4} />
                  </View>
                  <Txt w="bold" style={{ fontSize: 11, color: theme.text }} numberOfLines={1}>
                    {item.label}
                  </Txt>
                </GlassCard>
              </PressableScale>
            ))}
          </View>
        </Animated.View>

        {/* 4. STACKED WALLET DECK + RINGKASAN GRUP */}
        <Animated.View entering={enter(180)}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 12,
            }}
          >
            <View>
              <Txt w="extrabold" style={{ fontSize: 17, color: theme.text }}>
                {t.myWallets}
              </Txt>
              <Txt style={{ fontSize: 11, color: theme.muted, marginTop: 2 }}>{t.tapToSwap}</Txt>
            </View>

            <PressableScale
              onPress={() => router.push('/add-transaction')}
              scaleTo={0.92}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                paddingHorizontal: 12,
                paddingVertical: 7,
                borderRadius: 999,
                backgroundColor: theme.accentSoft,
                borderWidth: 1,
                borderColor: `${theme.accentText}35`,
              }}
            >
              <Plus size={14} color={theme.accentText} strokeWidth={2.6} />
              <Txt w="bold" style={{ fontSize: 11, color: theme.accentText }}>
                {isEn ? 'Manage' : 'Kelola'}
              </Txt>
            </PressableScale>
          </View>

          <StackedWalletDeck wallets={wallets} />

          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
            {groups.map((g) => (
              <GlassCard
                key={g.key}
                radius={18}
                style={{ flex: 1 }}
                contentStyle={{ padding: 11 }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <View
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: 7,
                      backgroundColor: `${g.color}1A`,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <g.Icon size={11} color={g.color} />
                  </View>
                  <Txt style={{ fontSize: 10, color: theme.muted, flex: 1 }} numberOfLines={1}>
                    {g.label}
                  </Txt>
                </View>
                <AnimatedNumber
                  value={g.value}
                  formatter={formatMoney}
                  style={{ fontSize: 12, color: theme.text, marginTop: 6 }}
                  numberOfLines={1}
                />
              </GlassCard>
            ))}
          </View>
        </Animated.View>

        {/* 5. BUDGET BULAN INI (ring) */}
        <Animated.View entering={enter(240)}>
          <GlassCard radius={28} contentStyle={{ padding: 18 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
              <BudgetRing
                size={98}
                stroke={11}
                pct={budgetPct}
                color={budgetColor}
                trackColor={trackColor}
              >
                <Txt w="extrabold" style={{ fontSize: 20, color: theme.text }}>
                  {rawBudgetPct}%
                </Txt>
                <Txt style={{ fontSize: 9, color: theme.muted, marginTop: -1 }}>
                  {isEn ? 'used' : 'terpakai'}
                </Txt>
              </BudgetRing>

              <View style={{ flex: 1 }}>
                <View
                  style={{
                    alignSelf: 'flex-start',
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 999,
                    backgroundColor: `${budgetColor}18`,
                    borderWidth: 1,
                    borderColor: `${budgetColor}45`,
                    marginBottom: 8,
                  }}
                >
                  <Txt w="bold" style={{ fontSize: 11, color: budgetColor }}>
                    {budgetStatusLabel}
                  </Txt>
                </View>
                <Txt w="extrabold" style={{ fontSize: 15, color: theme.text }}>
                  {t.monthlyBudget}
                </Txt>
                <Txt style={{ fontSize: 11, color: theme.muted, marginTop: 2 }}>
                  {isEn ? 'Target:' : 'Batas:'} {formatMoney(budgetLimit)}
                </Txt>
              </View>
            </View>

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
              <View
                style={{
                  flex: 1,
                  padding: 12,
                  borderRadius: 16,
                  backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(15,23,42,0.04)',
                  borderWidth: 1,
                  borderColor: theme.border,
                }}
              >
                <Txt style={{ fontSize: 11, color: theme.muted }}>{t.spent}</Txt>
                <Txt w="extrabold" style={{ fontSize: 13, color: theme.text, marginTop: 3 }} numberOfLines={1}>
                  {formatMoney(monthStats.expense)}
                </Txt>
              </View>
              <View
                style={{
                  flex: 1,
                  padding: 12,
                  borderRadius: 16,
                  backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(15,23,42,0.04)',
                  borderWidth: 1,
                  borderColor: theme.border,
                }}
              >
                <Txt style={{ fontSize: 11, color: theme.muted }}>{t.remaining}</Txt>
                <Txt w="extrabold" style={{ fontSize: 13, color: theme.text, marginTop: 3 }} numberOfLines={1}>
                  {formatMoney(remainingBudget)}
                </Txt>
              </View>
            </View>

            <PressableScale
              onPress={() => router.push('/(tabs)/profile')}
              scaleTo={0.97}
              style={{
                marginTop: 12,
                paddingTop: 12,
                borderTopWidth: 1,
                borderTopColor: theme.border,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <Txt style={{ fontSize: 11, color: theme.muted, flex: 1 }}>
                {isEn
                  ? `Safe daily spend (${monthStats.daysLeft}d left)`
                  : `Jatah aman harian (${monthStats.daysLeft} hari tersisa)`}
              </Txt>
              <Txt w="extrabold" style={{ fontSize: 13, color: theme.accentText }}>
                {formatMoney(dailySafeAllowance)}
              </Txt>
            </PressableScale>
          </GlassCard>
        </Animated.View>

        {/* 6. GRAFIK 7 HARI */}
        <Animated.View entering={enter(300)}>
          <GlassCard radius={28} contentStyle={{ padding: 18 }}>
            <SectionHeader
              theme={theme}
              size={16}
              title={isEn ? '7-Day Activity' : 'Aktivitas 7 Hari Terakhir'}
              subtitle={isEn ? 'Tap a bar to inspect daily total' : 'Tap batang untuk lihat detail harian'}
              actionLabel="Detail"
              onAction={() => router.push('/(tabs)/analytics')}
            />

            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: 11,
                borderRadius: 16,
                backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(15,23,42,0.04)',
                borderWidth: 1,
                borderColor: theme.border,
              }}
            >
              <Txt w="bold" style={{ fontSize: 12, color: theme.text }}>
                {activeDay.label}, {activeDay.dateNum}
              </Txt>
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <Txt w="bold" style={{ fontSize: 12, color: theme.accentText }}>
                  +{formatMoney(activeDay.income)}
                </Txt>
                <Txt w="bold" style={{ fontSize: 12, color: theme.dangerText }}>
                  -{formatMoney(activeDay.expense)}
                </Txt>
              </View>
            </View>

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'flex-end',
                justifyContent: 'space-between',
                height: 112,
                marginTop: 14,
              }}
            >
              {last7Days.days.map((d, idx) => (
                <DayBar
                  key={d.key}
                  index={idx}
                  income={d.income}
                  expense={d.expense}
                  maxVal={last7Days.maxVal}
                  label={d.label}
                  active={idx === selectedDayIdx}
                  theme={theme}
                  onPress={() => setSelectedDayIdx(idx)}
                />
              ))}
            </View>
          </GlassCard>
        </Animated.View>

        {/* 7. KATEGORI TERBESAR */}
        <Animated.View entering={enter(360)}>
          <GlassCard radius={28} contentStyle={{ padding: 18 }}>
            <SectionHeader
              theme={theme}
              size={16}
              title={t.topExpense}
              actionLabel={t.seeAll}
              onAction={() => router.push('/(tabs)/analytics')}
            />

            {topCategories.length === 0 ? (
              <Txt style={{ fontSize: 13, color: theme.muted }}>{t.noExpenseData}</Txt>
            ) : (
              <View style={{ gap: 14 }}>
                {topCategories.map((cat, idx) => {
                  const Icon = ICONS[cat.icon] ?? WalletIcon;
                  const barColor = barColors[idx % barColors.length];

                  return (
                    <View key={cat.id}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                        <View
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: 11,
                            backgroundColor: `${barColor}18`,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Icon size={16} color={barColor} />
                        </View>
                        <Txt
                          w="bold"
                          style={{ fontSize: 13, color: theme.text, marginLeft: 10, flex: 1 }}
                          numberOfLines={1}
                        >
                          {cat.name}
                        </Txt>
                        <Txt w="bold" style={{ fontSize: 11, color: theme.muted, marginRight: 8 }}>
                          {cat.pct}%
                        </Txt>
                        <Txt w="extrabold" style={{ fontSize: 13, color: theme.text }}>
                          {formatMoney(cat.amount)}
                        </Txt>
                      </View>
                      <CategoryBar pct={cat.pct} color={barColor} delay={idx * 120} track={trackColor} />
                    </View>
                  );
                })}
              </View>
            )}
          </GlassCard>
        </Animated.View>

        {/* 8. SMART INSIGHT */}
        <Animated.View entering={enter(420)}>
          <PressableScale onPress={() => router.push('/(tabs)/analytics')} scaleTo={0.97}>
            <LinearGradient
              colors={theme.heroColors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                borderRadius: 26,
                padding: 16,
                borderWidth: 1,
                borderColor: theme.heroBorder,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                shadowColor: '#000',
                shadowOpacity: isDark ? 0.3 : 0.06,
                shadowRadius: 14,
                shadowOffset: { width: 0, height: 6 },
                elevation: 5,
              }}
            >
              <Animated.View
                style={[
                  {
                    width: 46,
                    height: 46,
                    borderRadius: 16,
                    backgroundColor: theme.accent,
                    alignItems: 'center',
                    justifyContent: 'center',
                  },
                  pulseStyle,
                ]}
              >
                <Lightbulb size={21} color={palette.onAccent} />
              </Animated.View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  <Sparkles size={12} color={theme.accentText} />
                  <Txt w="extrabold" style={{ fontSize: 13, color: theme.heroText, flex: 1 }}>
                    {insight.title}
                  </Txt>
                </View>
                <Txt style={{ fontSize: 12, color: theme.heroMuted, marginTop: 3, lineHeight: 17 }}>
                  {insight.desc}
                </Txt>
              </View>
              <ChevronRight size={18} color={theme.heroMuted} />
            </LinearGradient>
          </PressableScale>
        </Animated.View>

        {/* 9. TRANSAKSI TERBARU */}
        <Animated.View entering={enter(480)}>
          <SectionHeader
            theme={theme}
            title={t.recentTransactions}
            actionLabel={t.seeAll}
            onAction={() => router.push('/(tabs)/history')}
          />

          <SegmentedFilter
            options={filterOptions}
            value={txFilter}
            onChange={setTxFilter}
            theme={theme}
          />

          {filteredRecent.length === 0 ? (
            <Animated.View entering={FadeIn.duration(250)}>
              <GlassCard radius={24} contentStyle={{ padding: 22, alignItems: 'center' }}>
                <Txt style={{ fontSize: 13, color: theme.muted, textAlign: 'center' }}>
                  {t.noTransactionsYet}
                </Txt>
              </GlassCard>
            </Animated.View>
          ) : (
            <GlassCard radius={26} contentStyle={{ paddingHorizontal: 14 }}>
              {filteredRecent.map((tx, idx) => {
                const cat = tx.categoryId ? getCategory(tx.categoryId) : undefined;
                const w = getWallet(tx.walletId);
                const toW = tx.toWalletId ? getWallet(tx.toWalletId) : undefined;
                const Icon = cat ? ICONS[cat.icon] : ArrowLeftRight;
                const isLast = idx === filteredRecent.length - 1;
                const prefix = tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : '';
                const iconTint =
                  tx.type === 'income'
                    ? theme.accentText
                    : tx.type === 'transfer'
                      ? theme.lavenderText
                      : theme.dangerText;
                const amountColor =
                  tx.type === 'income'
                    ? theme.accentText
                    : tx.type === 'transfer'
                      ? theme.lavenderText
                      : theme.text;

                return (
                  <Animated.View
                    key={tx.id}
                    entering={FadeInDown.delay(idx * 45).duration(260)}
                    exiting={FadeOut.duration(120)}
                    layout={LinearTransition.duration(220).easing(Easing.out(Easing.cubic))}
                  >
                    <PressableScale
                      onPress={() => openEditSheet(tx)}
                      scaleTo={0.97}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        paddingVertical: 13,
                        borderBottomWidth: isLast ? 0 : 1,
                        borderBottomColor: theme.border,
                      }}
                    >
                      <View
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 15,
                          backgroundColor: `${iconTint}18`,
                          borderWidth: 1,
                          borderColor: `${iconTint}25`,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Icon size={18} color={iconTint} />
                      </View>
                      <View style={{ marginLeft: 12, flex: 1, paddingRight: 8 }}>
                        <Txt w="bold" style={{ fontSize: 14, color: theme.text }} numberOfLines={1}>
                          {tx.note || cat?.name || t.transfer}
                        </Txt>
                        <Txt style={{ fontSize: 11, color: theme.muted, marginTop: 2 }} numberOfLines={1}>
                          {tx.type === 'transfer'
                            ? `${w?.name ?? '-'} → ${toW?.name ?? '-'}`
                            : `${w?.name ?? '-'} · ${formatShortDate(tx.date)}`}
                        </Txt>
                      </View>
                      <Txt w="extrabold" style={{ fontSize: 14, color: amountColor }}>
                        {prefix}
                        {formatMoney(tx.amount)}
                      </Txt>
                    </PressableScale>
                  </Animated.View>
                );
              })}
            </GlassCard>
          )}
        </Animated.View>

        {/* 10. FOOTER */}
        <ScreenFooter
          onScrollTop={() => scrollRef.current?.scrollTo({ y: 0, animated: true })}
        />
      </Animated.ScrollView>

      {/* COMPACT HEADER (muncul saat scroll) */}
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            paddingTop: insets.top + 8,
            paddingBottom: 10,
            paddingHorizontal: 20,
            backgroundColor: theme.bg,
            borderBottomWidth: 1,
            borderBottomColor: theme.border,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
          },
          compactStyle,
        ]}
      >
        {avatar(32, 11, 14)}
        <View style={{ flex: 1 }}>
          <Txt style={{ fontSize: 10, color: theme.muted }}>{t.totalBalance}</Txt>
          <Txt w="extrabold" style={{ fontSize: 15, color: theme.text }} numberOfLines={1}>
            {formatMoney(totalBalance)}
          </Txt>
        </View>
        <View
          style={{
            paddingHorizontal: 10,
            paddingVertical: 4,
            borderRadius: 999,
            backgroundColor: `${budgetColor}18`,
          }}
        >
          <Txt w="bold" style={{ fontSize: 11, color: budgetColor }}>
            {rawBudgetPct}%
          </Txt>
        </View>
      </Animated.View>
    </View>
  );
}