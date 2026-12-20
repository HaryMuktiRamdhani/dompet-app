import React, { type ComponentRef, memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  Pressable,
  type PressableProps,
  ScrollView,
  type StyleProp,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle } from 'react-native-svg';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  Check,
  ChevronRight,
  Cloud,
  Eye,
  EyeOff,
  Flame,
  Globe,
  Lock,
  LogOut,
  Moon,
  Pencil,
  Settings,
  ShieldCheck,
  Sun,
  Target,
  TrendingUp,
  Wallet,
} from 'lucide-react-native';
import Animated, {
  Easing,
  FadeInDown,
  interpolate,
  interpolateColor,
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
import ConfirmDialog from '@/components/ConfirmDialog';
import EditProfileModal, { type LocalProfile } from '@/components/EditProfileModal';
import GlassCard from '@/components/GlassCard';
import ScreenFooter from '@/components/ScreenFooter';
import Txt from '@/components/Txt';
import { palette } from '@/constants/theme';
import { useFinance } from '@/context/FinanceContext';

/* ================================================================== */
/*  Types & helpers                                                    */
/* ================================================================== */

type AppTheme = ReturnType<typeof useFinance>['theme'];
type IconType = React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

const haptic = () => Haptics.selectionAsync().catch(() => {});
const APressable = Animated.createAnimatedComponent(Pressable);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const DAYS_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const DAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const addDays = (ts: number, n: number) => {
  const d = new Date(ts);
  d.setDate(d.getDate() + n);
  return d.getTime();
};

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

function Ring({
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
      withTiming(Math.min(1, Math.max(0, pct / 100)), { duration: 1000, easing: Easing.out(Easing.cubic) }),
    );
  }, [pct, progress]);

  const props = useAnimatedProps(() => ({ strokeDashoffset: circ * (1 - progress.value) }));

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={trackColor} strokeWidth={stroke} fill="none" />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circ} ${circ}`}
          animatedProps={props}
          rotation={-90}
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      {children}
    </View>
  );
}

function Toggle({
  value,
  onChange,
  theme,
  isDark,
}: {
  value: boolean;
  onChange: (v: boolean) => void;
  theme: AppTheme;
  isDark: boolean;
}) {
  const p = useSharedValue(value ? 1 : 0);
  useEffect(() => {
    p.value = withSpring(value ? 1 : 0, { damping: 16, stiffness: 240 });
  }, [value, p]);

  const off = isDark ? '#374151' : '#CBD5E1';
  const track = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(p.value, [0, 1], [off, theme.accent]),
  }));
  const thumb = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(p.value, [0, 1], [2, 20]) }, { scale: interpolate(p.value, [0, 0.5, 1], [1, 1.12, 1]) }],
  }));

  return (
    <Pressable
      onPress={() => {
        haptic();
        onChange(!value);
      }}
      hitSlop={8}
    >
      <Animated.View style={[{ width: 46, height: 28, borderRadius: 14, justifyContent: 'center' }, track]}>
        <Animated.View
          style={[
            {
              width: 24,
              height: 24,
              borderRadius: 12,
              backgroundColor: '#FFFFFF',
              shadowColor: '#000',
              shadowOpacity: 0.25,
              shadowRadius: 3,
              shadowOffset: { width: 0, height: 1 },
              elevation: 3,
            },
            thumb,
          ]}
        />
      </Animated.View>
    </Pressable>
  );
}

function LangSwitch({
  value,
  onChange,
  theme,
  isDark,
}: {
  value: 'id' | 'en';
  onChange: (v: 'id' | 'en') => void;
  theme: AppTheme;
  isDark: boolean;
}) {
  const PAD = 3;
  const W = 92;
  const segW = (W - PAD * 2) / 2;
  const x = useSharedValue(value === 'id' ? 0 : segW);

  useEffect(() => {
    x.value = withSpring(value === 'id' ? 0 : segW, { damping: 18, stiffness: 240 });
  }, [value, segW, x]);

  const ind = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View
      style={{
        width: W,
        flexDirection: 'row',
        padding: PAD,
        borderRadius: 14,
        backgroundColor: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.06)',
      }}
    >
      <Animated.View
        style={[
          { position: 'absolute', top: PAD, bottom: PAD, left: PAD, width: segW, borderRadius: 11, backgroundColor: theme.accent },
          ind,
        ]}
      />
      {(['id', 'en'] as const).map((l) => {
        const active = value === l;
        return (
          <Pressable
            key={l}
            onPress={() => {
              if (value === l) return;
              haptic();
              onChange(l);
            }}
            style={{ flex: 1, height: 30, alignItems: 'center', justifyContent: 'center' }}
          >
            <Txt w="extrabold" style={{ fontSize: 11.5, color: active ? palette.onAccent : theme.muted }}>
              {l.toUpperCase()}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

function Pill({ text, on, theme, isDark }: { text: string; on: boolean; theme: AppTheme; isDark: boolean }) {
  return (
    <View
      style={{
        paddingHorizontal: 9,
        paddingVertical: 3,
        borderRadius: 999,
        backgroundColor: on ? theme.accentSoft : isDark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.06)',
      }}
    >
      <Txt w="bold" style={{ fontSize: 10.5, color: on ? theme.accentText : theme.muted }}>
        {text}
      </Txt>
    </View>
  );
}

function SectionLabel({ theme, text }: { theme: AppTheme; text: string }) {
  return (
    <Txt
      w="extrabold"
      style={{ fontSize: 11, color: theme.muted, letterSpacing: 1, marginBottom: 8, marginLeft: 6, textTransform: 'uppercase' }}
    >
      {text}
    </Txt>
  );
}

function SettingRow({
  Icon,
  color,
  title,
  sub,
  right,
  onPress,
  divider = true,
  danger,
  theme,
  isDark,
}: {
  Icon: IconType;
  color: string;
  title: string;
  sub?: string;
  right?: React.ReactNode;
  onPress?: () => void;
  divider?: boolean;
  danger?: boolean;
  theme: AppTheme;
  isDark: boolean;
}) {
  const p = useSharedValue(0);
  const bg = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(p.value, [0, 1], ['rgba(127,127,127,0)', 'rgba(127,127,127,0.12)']),
  }));

  return (
    <>
      <APressable
        disabled={!onPress}
        onPress={() => {
          haptic();
          onPress?.();
        }}
        onPressIn={() => {
          p.value = withTiming(1, { duration: 90 });
        }}
        onPressOut={() => {
          p.value = withTiming(0, { duration: 220 });
        }}
        style={[{ flexDirection: 'row', alignItems: 'center', paddingVertical: 11, paddingHorizontal: 10, borderRadius: 18 }, bg]}
      >
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 14,
            backgroundColor: `${color}1A`,
            borderWidth: 1,
            borderColor: `${color}28`,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon size={18} color={color} />
        </View>
        <View style={{ flex: 1, marginLeft: 12, paddingRight: 8 }}>
          <Txt w="bold" style={{ fontSize: 14, color: danger ? palette.danger : theme.text }} numberOfLines={1}>
            {title}
          </Txt>
          {sub ? (
            <Txt style={{ fontSize: 11.5, color: theme.muted, marginTop: 2 }} numberOfLines={1}>
              {sub}
            </Txt>
          ) : null}
        </View>
        {right ?? (onPress ? <ChevronRight size={17} color={danger ? palette.danger : theme.muted} /> : null)}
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

const WeekDot = memo(function WeekDot({
  index,
  label,
  has,
  isToday,
  color,
  theme,
  isDark,
}: {
  index: number;
  label: string;
  has: boolean;
  isToday: boolean;
  color: string;
  theme: AppTheme;
  isDark: boolean;
}) {
  const s = useSharedValue(0);
  useEffect(() => {
    s.value = withDelay(index * 70 + 200, withSpring(1, { damping: 11, stiffness: 180 }));
  }, [index, s]);
  const aStyle = useAnimatedStyle(() => ({ transform: [{ scale: s.value }], opacity: s.value }));

  return (
    <View style={{ alignItems: 'center', gap: 6 }}>
      <Animated.View
        style={[
          {
            width: 32,
            height: 32,
            borderRadius: 16,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: has ? color : isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.05)',
            borderWidth: isToday ? 2 : 1,
            borderColor: isToday ? theme.accentText : has ? color : theme.border,
          },
          aStyle,
        ]}
      >
        {has ? <Check size={15} color="#FFFFFF" strokeWidth={3} /> : null}
      </Animated.View>
      <Txt w={isToday ? 'extrabold' : 'medium'} style={{ fontSize: 10, color: isToday ? theme.accentText : theme.muted }}>
        {label}
      </Txt>
    </View>
  );
});

function BudgetBar({ pct, color, track }: { pct: number; color: string; track: string }) {
  const w = useSharedValue(0);
  useEffect(() => {
    w.value = withDelay(300, withTiming(Math.min(100, pct), { duration: 800, easing: Easing.out(Easing.cubic) }));
  }, [pct, w]);
  const aStyle = useAnimatedStyle(() => ({ width: `${w.value}%` }));
  return (
    <View style={{ height: 8, borderRadius: 4, backgroundColor: track, overflow: 'hidden' }}>
      <Animated.View style={[{ height: '100%', borderRadius: 4, backgroundColor: color }, aStyle]} />
    </View>
  );
}

/* ================================================================== */
/*  Screen                                                             */
/* ================================================================== */

export default function ProfileScreen() {
  const {
    theme,
    isDark,
    toggleTheme,
    profile,
    userEmail,
    logout,
    updateProfile,
    transactions,
    wallets,
    totalBalance,
    formatMoney,
    hideBalances,
    setHideBalances,
    appLock,
    cloudSync,
    dailyReminder,
    language,
    setLanguage,
    t,
  } = useFinance();

  const insets = useSafeAreaInsets();
  const router = useRouter();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  const isEn = language === 'en';
  const tr = (id: string, en: string) => (isEn ? en : id);
  const trackColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)';

  /* ---------- scroll: header kecil ---------- */
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });
  const compactStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [90, 150], [0, 1], 'clamp'),
    transform: [{ translateY: interpolate(scrollY.value, [90, 150], [-12, 0], 'clamp') }],
  }));

  /* ---------- pulse api streak ---------- */
  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(withTiming(1.12, { duration: 900, easing: Easing.inOut(Easing.quad) }), withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) })),
      -1,
      false,
    );
  }, [pulse]);
  const pulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  /* ---------- data ---------- */
  const monthStats = useMemo(() => {
    const now = new Date();
    const m = now.getMonth();
    const y = now.getFullYear();
    let income = 0;
    let expense = 0;
    for (const tx of transactions) {
      const d = new Date(tx.date);
      if (d.getMonth() === m && d.getFullYear() === y) {
        if (tx.type === 'income') income += tx.amount;
        if (tx.type === 'expense') expense += tx.amount;
      }
    }
    const net = income - expense;
    const savingsRate = income > 0 ? Math.max(0, Math.round((net / income) * 100)) : 0;
    return { income, expense, savingsRate };
  }, [transactions]);

  const budgetLimit = profile.budgetLimit > 0 ? profile.budgetLimit : 3_000_000;
  const rawBudgetPct = Math.round((monthStats.expense / budgetLimit) * 100);
  const budgetColor = rawBudgetPct >= 100 ? palette.danger : rawBudgetPct >= 80 ? palette.warning : theme.accentText;
  const budgetLabel = rawBudgetPct >= 100 ? t.overBudget : rawBudgetPct >= 80 ? t.nearBudget : t.safeBudget;

  const walletGroups = useMemo(
    () => ({
      cash: wallets.filter((w) => w.group === 'cash').length,
      ewallet: wallets.filter((w) => w.group === 'ewallet').length,
      bank: wallets.filter((w) => w.group === 'bank').length,
    }),
    [wallets],
  );

  const activity = useMemo(() => {
    const days = new Set<number>();
    for (const tx of transactions) days.add(dayStart(new Date(tx.date)));

    const today = dayStart(new Date());
    let cursor = days.has(today) ? today : addDays(today, -1);
    let streak = 0;
    while (days.has(cursor)) {
      streak += 1;
      cursor = addDays(cursor, -1);
    }

    const names = isEn ? DAYS_EN : DAYS_ID;
    const week = Array.from({ length: 7 }, (_, i) => {
      const ts = addDays(today, i - 6);
      return { key: ts, label: names[new Date(ts).getDay()], has: days.has(ts), isToday: ts === today };
    });

    return { streak, week, activeDays: days.size, todayDone: days.has(today) };
  }, [transactions, isEn]);

  const enter = (d: number) => FadeInDown.delay(d).springify().damping(18).stiffness(140);

  const avatar = (size: number, radius: number, fontSize: number) =>
    profile.photoUri ? (
      <Image
        source={{ uri: profile.photoUri }}
        style={{ width: size, height: size, borderRadius: radius, borderWidth: 2.5, borderColor: theme.accent }}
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
          shadowOpacity: 0.35,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 5 },
          elevation: 6,
        }}
      >
        <Txt w="extrabold" style={{ fontSize, color: palette.onAccent }}>
          {profile.name.charAt(0).toUpperCase()}
        </Txt>
      </View>
    );

  const handleSaveProfile = (next: LocalProfile) => {
    updateProfile(next);
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <LinearGradient
        pointerEvents="none"
        colors={[theme.orbSecondary, 'transparent']}
        style={{ position: 'absolute', top: -80, right: -80, width: 280, height: 280, borderRadius: 140 }}
      />
      <LinearGradient
        pointerEvents="none"
        colors={[theme.orbPrimary, 'transparent']}
        style={{ position: 'absolute', top: 520, left: -110, width: 280, height: 280, borderRadius: 140 }}
      />

      <Animated.ScrollView
        ref={scrollRef as never}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + 14, paddingHorizontal: 20, gap: 20 }}
      >
        {/* HEADER */}
        <Animated.View
          entering={enter(0)}
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
        >
          <View>
            <Txt w="extrabold" style={{ fontSize: 26, color: theme.text, letterSpacing: -0.5 }}>
              {t.profileTitle}
            </Txt>
            <Txt style={{ fontSize: 12.5, color: theme.muted, marginTop: 2 }}>
              {tr('Akun & kontrol finansial', 'Account & financial controls')}
            </Txt>
          </View>

          <PressableScale
            onPress={() => router.push('/settings')}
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
            <Settings size={19} color={theme.text} />
          </PressableScale>
        </Animated.View>

        {/* HERO PROFIL */}
        <Animated.View entering={enter(60)}>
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
              pointerEvents="none"
              style={{ position: 'absolute', top: -50, right: -40, width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(255,255,255,0.06)' }}
            />
            <View
              pointerEvents="none"
              style={{ position: 'absolute', bottom: -60, left: -30, width: 130, height: 130, borderRadius: 65, backgroundColor: 'rgba(255,255,255,0.04)' }}
            />

            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <PressableScale onPress={() => setEditProfileOpen(true)} scaleTo={0.93}>
                {avatar(72, 26, 28)}
                <View
                  style={{
                    position: 'absolute',
                    right: -4,
                    bottom: -4,
                    width: 26,
                    height: 26,
                    borderRadius: 13,
                    backgroundColor: theme.accent,
                    borderWidth: 2.5,
                    borderColor: isDark ? '#12151B' : '#FFFFFF',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Pencil size={11} color={palette.onAccent} strokeWidth={2.8} />
                </View>
              </PressableScale>

              <View style={{ marginLeft: 16, flex: 1 }}>
                <Txt w="extrabold" style={{ fontSize: 20, color: theme.heroText, letterSpacing: -0.3 }} numberOfLines={1}>
                  {profile.name}
                </Txt>
                <Txt style={{ fontSize: 12, color: theme.heroMuted, marginTop: 2 }} numberOfLines={1}>
                  {userEmail || profile.bio}
                </Txt>
                {userEmail && profile.bio ? (
                  <Txt style={{ fontSize: 11.5, color: theme.heroMuted, marginTop: 3, opacity: 0.85 }} numberOfLines={2}>
                    {profile.bio}
                  </Txt>
                ) : null}
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    marginTop: 8,
                    alignSelf: 'flex-start',
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 999,
                    backgroundColor: theme.accentSoft,
                  }}
                >
                  <ShieldCheck size={12} color={theme.accentText} />
                  <Txt w="bold" style={{ fontSize: 10.5, color: theme.accentText }}>
                    {tr('Akun Aktif', 'Verified Local')}
                  </Txt>
                </View>
              </View>
            </View>

            <View style={{ flexDirection: 'row', gap: 8, marginTop: 20 }}>
              <View
                style={{
                  flex: 1.7,
                  borderRadius: 18,
                  paddingVertical: 11,
                  paddingHorizontal: 12,
                  backgroundColor: theme.heroBoxBg,
                  borderWidth: 1,
                  borderColor: theme.heroBoxBorder,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Txt style={{ color: theme.heroMuted, fontSize: 10.5 }}>{tr('Total Saldo', 'Total Balance')}</Txt>
                  <Pressable
                    onPress={() => {
                      haptic();
                      setHideBalances(!hideBalances);
                    }}
                    hitSlop={10}
                  >
                    {hideBalances ? <EyeOff size={14} color={theme.heroMuted} /> : <Eye size={14} color={theme.heroMuted} />}
                  </Pressable>
                </View>
                <AnimatedNumber
                  value={totalBalance}
                  formatter={formatMoney}
                  style={{ color: theme.accentText, fontSize: 14.5, marginTop: 4 }}
                  numberOfLines={1}
                />
              </View>

              {[
                { key: 'w', value: wallets.length, label: t.wallets },
                { key: 't', value: transactions.length, label: t.transactions },
              ].map((s) => (
                <View
                  key={s.key}
                  style={{
                    flex: 1,
                    borderRadius: 18,
                    paddingVertical: 11,
                    alignItems: 'center',
                    backgroundColor: theme.heroBoxBg,
                    borderWidth: 1,
                    borderColor: theme.heroBoxBorder,
                  }}
                >
                  <AnimatedNumber value={s.value} formatter={(n) => String(n)} style={{ color: theme.heroText, fontSize: 16 }} />
                  <Txt style={{ color: theme.heroMuted, fontSize: 10, marginTop: 2 }} numberOfLines={1}>
                    {s.label}
                  </Txt>
                </View>
              ))}
            </View>
          </LinearGradient>
        </Animated.View>

        {/* STREAK */}
        <Animated.View entering={enter(120)}>
          <GlassCard radius={28} contentStyle={{ padding: 18 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                <Animated.View
                  style={[
                    {
                      width: 46,
                      height: 46,
                      borderRadius: 16,
                      backgroundColor: `${palette.warning}22`,
                      borderWidth: 1,
                      borderColor: `${palette.warning}40`,
                      alignItems: 'center',
                      justifyContent: 'center',
                    },
                    activity.streak > 0 ? pulseStyle : null,
                  ]}
                >
                  <Flame size={22} color={palette.warning} />
                </Animated.View>
                <View style={{ flex: 1 }}>
                  <Txt w="bold" style={{ fontSize: 14, color: theme.text }}>
                    {tr('Streak Mencatat', 'Logging Streak')}
                  </Txt>
                  <Txt style={{ fontSize: 11.5, color: theme.muted, marginTop: 2 }} numberOfLines={1}>
                    {activity.streak === 0
                      ? tr('Catat transaksi hari ini untuk mulai', 'Log a transaction today to start')
                      : activity.todayDone
                        ? tr('Hebat, hari ini sudah tercatat!', 'Great, today is logged!')
                        : tr('Catat hari ini agar streak lanjut', 'Log today to keep your streak')}
                  </Txt>
                </View>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
                <AnimatedNumber
                  value={activity.streak}
                  formatter={(n) => String(n)}
                  style={{ fontSize: 28, color: activity.streak > 0 ? palette.warning : theme.muted }}
                />
                <Txt w="bold" style={{ fontSize: 11.5, color: theme.muted }}>
                  {tr('hari', 'days')}
                </Txt>
              </View>
            </View>

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 18, paddingHorizontal: 2 }}>
              {activity.week.map((d, i) => (
                <WeekDot
                  key={d.key}
                  index={i}
                  label={d.label}
                  has={d.has}
                  isToday={d.isToday}
                  color={palette.warning}
                  theme={theme}
                  isDark={isDark}
                />
              ))}
            </View>

            <Txt style={{ fontSize: 11, color: theme.muted, marginTop: 14, textAlign: 'center' }}>
              {tr(`Total ${activity.activeDays} hari aktif mencatat`, `${activity.activeDays} active logging days in total`)}
            </Txt>
          </GlassCard>
        </Animated.View>

        {/* PERFORMA KEUANGAN */}
        <Animated.View entering={enter(180)}>
          <GlassCard radius={28} contentStyle={{ padding: 18 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
              <Ring
                size={96}
                stroke={11}
                pct={monthStats.savingsRate}
                color={theme.accentText}
                trackColor={trackColor}
              >
                <AnimatedNumber
                  value={monthStats.savingsRate}
                  formatter={(n) => `${n}%`}
                  style={{ fontSize: 19, color: theme.text }}
                />
              </Ring>

              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                  <TrendingUp size={15} color={theme.accentText} />
                  <Txt w="extrabold" style={{ fontSize: 15, color: theme.text }}>
                    {tr('Rasio Tabungan', 'Savings Rate')}
                  </Txt>
                </View>
                <Txt style={{ fontSize: 11.5, color: theme.muted, marginTop: 2 }}>
                  {tr('Performa bulan ini', 'This month’s performance')}
                </Txt>

                <View style={{ gap: 6, marginTop: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <ArrowDownLeft size={13} color={theme.accentText} />
                    <Txt w="bold" style={{ fontSize: 12, color: theme.text }} numberOfLines={1}>
                      {formatMoney(monthStats.income)}
                    </Txt>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <ArrowUpRight size={13} color={theme.dangerText} />
                    <Txt w="bold" style={{ fontSize: 12, color: theme.text }} numberOfLines={1}>
                      {formatMoney(monthStats.expense)}
                    </Txt>
                  </View>
                </View>
              </View>
            </View>

            <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: theme.border, marginVertical: 16 }} />

            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                <Target size={15} color={budgetColor} />
                <Txt w="bold" style={{ fontSize: 13.5, color: theme.text }}>
                  {t.monthlyBudget}
                </Txt>
              </View>
              <View
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 3,
                  borderRadius: 999,
                  backgroundColor: `${budgetColor}18`,
                  borderWidth: 1,
                  borderColor: `${budgetColor}45`,
                }}
              >
                <Txt w="bold" style={{ fontSize: 11, color: budgetColor }}>
                  {budgetLabel} · {rawBudgetPct}%
                </Txt>
              </View>
            </View>

            <BudgetBar pct={rawBudgetPct} color={budgetColor} track={trackColor} />
            <Txt style={{ fontSize: 11.5, color: theme.muted, marginTop: 8 }}>
              {tr(
                `Budget terpakai ${rawBudgetPct}% dari ${formatMoney(budgetLimit)}`,
                `Budget used ${rawBudgetPct}% of ${formatMoney(budgetLimit)}`,
              )}
            </Txt>
          </GlassCard>
        </Animated.View>

        {/* KEUANGAN */}
        <Animated.View entering={enter(240)}>
          <SectionLabel theme={theme} text={tr('Keuangan', 'Finance')} />
          <GlassCard radius={26} contentStyle={{ padding: 6 }}>
            <SettingRow
              theme={theme}
              isDark={isDark}
              Icon={Target}
              color={theme.accentText}
              title={tr('Target Budget Bulanan', 'Monthly Budget Target')}
              sub={`${formatMoney(budgetLimit)} ${tr('/ bulan', '/ month')}`}
              onPress={() => setEditProfileOpen(true)}
            />
            <SettingRow
              theme={theme}
              isDark={isDark}
              Icon={Wallet}
              color={theme.lavenderText}
              title={tr('Dompet Tersimpan', 'Connected Wallets')}
              sub={`${walletGroups.cash} Cash · ${walletGroups.ewallet} E-Wallet · ${walletGroups.bank} Bank`}
              onPress={() => router.push('/(tabs)')}
            />
            <SettingRow
              theme={theme}
              isDark={isDark}
              Icon={Bell}
              color={palette.warning}
              title={tr('Notifikasi & Pengingat', 'Notifications & Alerts')}
              sub={dailyReminder ? tr('Pengingat harian aktif', 'Daily reminder on') : tr('Pengingat nonaktif', 'Reminder off')}
              onPress={() => router.push('/notifications')}
              divider={false}
            />
          </GlassCard>
        </Animated.View>

        {/* PREFERENSI */}
        <Animated.View entering={enter(300)}>
          <SectionLabel theme={theme} text={tr('Preferensi', 'Preferences')} />
          <GlassCard radius={26} contentStyle={{ padding: 6 }}>
            <SettingRow
              theme={theme}
              isDark={isDark}
              Icon={isDark ? Moon : Sun}
              color={isDark ? theme.lavenderText : palette.warning}
              title={tr('Mode Gelap', 'Dark Mode')}
              sub={isDark ? tr('Tampilan gelap aktif', 'Dark appearance on') : tr('Tampilan terang aktif', 'Light appearance on')}
              onPress={toggleTheme}
              right={<Toggle value={isDark} onChange={() => toggleTheme()} theme={theme} isDark={isDark} />}
            />
            <SettingRow
              theme={theme}
              isDark={isDark}
              Icon={hideBalances ? EyeOff : Eye}
              color={hideBalances ? theme.accentText : theme.muted}
              title={t.hideBalances}
              sub={tr('Samarkan nominal saldo di layar', 'Mask balance amounts on screen')}
              onPress={() => setHideBalances(!hideBalances)}
              right={<Toggle value={hideBalances} onChange={setHideBalances} theme={theme} isDark={isDark} />}
            />
            <SettingRow
              theme={theme}
              isDark={isDark}
              Icon={Globe}
              color={theme.text}
              title={t.language}
              sub={language === 'id' ? 'Bahasa Indonesia (IDR)' : 'English (USD)'}
              right={<LangSwitch value={language === 'id' ? 'id' : 'en'} onChange={setLanguage} theme={theme} isDark={isDark} />}
              divider={false}
            />
          </GlassCard>
        </Animated.View>

        {/* KEAMANAN & DATA */}
        <Animated.View entering={enter(360)}>
          <SectionLabel theme={theme} text={tr('Keamanan & Data', 'Security & Data')} />
          <GlassCard radius={26} contentStyle={{ padding: 6 }}>
            <SettingRow
              theme={theme}
              isDark={isDark}
              Icon={Lock}
              color={theme.accentText}
              title={t.appLock}
              sub={appLock ? tr('Proteksi aktif', 'Protection on') : tr('Atur di Pengaturan', 'Set up in Settings')}
              onPress={() => router.push('/settings')}
              right={
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Pill text={appLock ? tr('Aktif', 'On') : tr('Nonaktif', 'Off')} on={!!appLock} theme={theme} isDark={isDark} />
                  <ChevronRight size={17} color={theme.muted} />
                </View>
              }
            />
            <SettingRow
              theme={theme}
              isDark={isDark}
              Icon={Cloud}
              color={palette.info}
              title={tr('Backup & Sinkronisasi', 'Backup & Sync')}
              sub={cloudSync ? tr('Cloud aktif', 'Cloud sync on') : tr('Tersimpan lokal di perangkat', 'Stored locally on device')}
              onPress={() => router.push('/settings')}
              right={
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Pill text={cloudSync ? 'Cloud' : tr('Lokal', 'Local')} on={!!cloudSync} theme={theme} isDark={isDark} />
                  <ChevronRight size={17} color={theme.muted} />
                </View>
              }
              divider={false}
            />
          </GlassCard>
        </Animated.View>

        {/* AKUN */}
        <Animated.View entering={enter(420)}>
          <SectionLabel theme={theme} text={tr('Akun', 'Account')} />
          <GlassCard radius={26} contentStyle={{ padding: 6 }}>
            <SettingRow
              theme={theme}
              isDark={isDark}
              Icon={LogOut}
              color={palette.danger}
              title={tr('Keluar Akun', 'Log Out')}
              sub={tr('Kembali ke halaman login', 'Back to the login screen')}
              danger
              divider={false}
              onPress={() => {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
                setLogoutConfirmOpen(true);
              }}
            />
          </GlassCard>
        </Animated.View>

        <ScreenFooter onScrollTop={() => scrollRef.current?.scrollTo({ y: 0, animated: true })} />
      </Animated.ScrollView>

      {/* HEADER KECIL (muncul saat scroll) */}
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
            borderBottomWidth: StyleSheet.hairlineWidth,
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
          <Txt w="extrabold" style={{ fontSize: 14.5, color: theme.text }} numberOfLines={1}>
            {profile.name}
          </Txt>
          <Txt style={{ fontSize: 10.5, color: theme.muted }} numberOfLines={1}>
            {t.profileTitle}
          </Txt>
        </View>
        {activity.streak > 0 && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: `${palette.warning}20` }}>
            <Flame size={12} color={palette.warning} />
            <Txt w="extrabold" style={{ fontSize: 11, color: palette.warning }}>
              {activity.streak}
            </Txt>
          </View>
        )}
      </Animated.View>

      <EditProfileModal
        visible={editProfileOpen}
        profile={profile}
        onSave={handleSaveProfile}
        onClose={() => setEditProfileOpen(false)}
      />

      <ConfirmDialog
        visible={logoutConfirmOpen}
        title={tr('Keluar dari akun?', 'Log out of your account?')}
        message={tr(
          'Data transaksi yang tersimpan di perangkat tidak akan hilang.',
          'Transaction data stored on this device will not be lost.',
        )}
        confirmLabel={tr('Keluar', 'Log Out')}
        destructive
        onCancel={() => setLogoutConfirmOpen(false)}
        onConfirm={() => {
          setLogoutConfirmOpen(false);
          logout();
          router.replace('/login');
        }}
      />
    </View>
  );
}