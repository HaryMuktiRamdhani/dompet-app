import React, { type ComponentRef, useMemo, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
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
import Animated, { FadeInDown } from 'react-native-reanimated';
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
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const isEn = language === 'en';
  const [txFilter, setTxFilter] = useState<TxFilter>('all');
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(6);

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

  const groupTotals = useMemo(() => {
    const cash = wallets
      .filter((w) => w.group === 'cash')
      .reduce((sum, w) => sum + w.balance, 0);
    const ewallet = wallets
      .filter((w) => w.group === 'ewallet')
      .reduce((sum, w) => sum + w.balance, 0);
    const bank = wallets
      .filter((w) => w.group === 'bank')
      .reduce((sum, w) => sum + w.balance, 0);
    return { cash, ewallet, bank };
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
      const k = `${td.getFullYear()}-${td.getMonth()}-${td.getDate()}`;
      const bucket = map.get(k);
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
    const monthsId = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const monthsEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const mName = (isEn ? monthsEn : monthsId)[d.getMonth()];
    return `${d.getDate()} ${mName}`;
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      {/* Ambient Glass Orbs */}
      <LinearGradient
        colors={[theme.orbPrimary, 'transparent']}
        style={{
          position: 'absolute',
          top: -70,
          right: -80,
          width: 280,
          height: 280,
          borderRadius: 140,
        }}
      />
      <LinearGradient
        colors={[theme.orbSecondary, 'transparent']}
        style={{
          position: 'absolute',
          top: 340,
          left: -100,
          width: 280,
          height: 280,
          borderRadius: 140,
        }}
      />

      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + 12,
          paddingHorizontal: 20,
          gap: 20,
        }}
      >
        {/* 1. HEADER */}
        <Animated.View
          entering={FadeInDown.duration(260)}
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
        >
          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              router.push('/(tabs)/profile');
            }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}
          >
            {profile.photoUri ? (
              <Image
                source={{ uri: profile.photoUri }}
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: 16,
                  borderWidth: 2,
                  borderColor: theme.accent,
                }}
              />
            ) : (
              <View
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: 16,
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
                <Txt w="extrabold" style={{ fontSize: 19, color: palette.onAccent }}>
                  {profile.name.charAt(0).toUpperCase()}
                </Txt>
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Txt style={{ fontSize: 12, color: theme.muted }}>
                {greeting},
              </Txt>
              <Txt w="extrabold" style={{ fontSize: 18, color: theme.text }} numberOfLines={1}>
                {profile.name}
              </Txt>
            </View>
          </Pressable>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {/* Tombol Light / Dark Mode */}
            <Pressable
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                toggleTheme();
              }}
              style={({ pressed }) => ({
                width: 40,
                height: 40,
                borderRadius: 14,
                backgroundColor: theme.glassBg,
                borderWidth: 1,
                borderColor: theme.glassBorder,
                alignItems: 'center',
                justifyContent: 'center',
                transform: [{ scale: pressed ? 0.9 : 1 }],
              })}
              accessibilityLabel={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? (
                <Sun size={18} color={palette.warning} />
              ) : (
                <Moon size={18} color={theme.lavenderText} />
              )}
            </Pressable>

            {/* Tombol Notifikasi */}
            <Pressable
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                router.push('/notifications');
              }}
              style={({ pressed }) => ({
                width: 40,
                height: 40,
                borderRadius: 14,
                backgroundColor: theme.glassBg,
                borderWidth: 1,
                borderColor: theme.glassBorder,
                alignItems: 'center',
                justifyContent: 'center',
                transform: [{ scale: pressed ? 0.9 : 1 }],
              })}
            >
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
                  }}
                />
              )}
            </Pressable>

            {/* Tombol Settings */}
            <Pressable
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                router.push('/settings');
              }}
              style={({ pressed }) => ({
                width: 40,
                height: 40,
                borderRadius: 14,
                backgroundColor: theme.glassBg,
                borderWidth: 1,
                borderColor: theme.glassBorder,
                alignItems: 'center',
                justifyContent: 'center',
                transform: [{ scale: pressed ? 0.9 : 1 }],
              })}
            >
              <Settings size={18} color={theme.text} />
            </Pressable>
          </View>
        </Animated.View>

        {/* 2. HERO TOTAL SALDO */}
        <Animated.View entering={FadeInDown.delay(40).duration(300)}>
          <LinearGradient
            colors={theme.heroColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              borderRadius: 28,
              padding: 20,
              borderWidth: 1,
              borderColor: theme.heroBorder,
              shadowColor: '#000',
              shadowOpacity: isDark ? 0.38 : 0.08,
              shadowRadius: 20,
              shadowOffset: { width: 0, height: 10 },
              elevation: 8,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Txt style={{ color: theme.heroMuted, fontSize: 13 }}>{t.totalBalance}</Txt>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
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

                <Pressable
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setHideBalances(!hideBalances);
                  }}
                  hitSlop={10}
                >
                  {hideBalances ? (
                    <EyeOff size={18} color={theme.heroMuted} />
                  ) : (
                    <Eye size={18} color={theme.heroMuted} />
                  )}
                </Pressable>
              </View>
            </View>

            <AnimatedNumber
              value={totalBalance}
              formatter={formatMoney}
              style={{ fontSize: 33, color: theme.heroText, marginTop: 8, letterSpacing: -0.5 }}
            />

            <Txt style={{ fontSize: 12, color: theme.heroMuted, marginTop: 4 }}>
              {wallets.length} {t.walletsCount} · {monthStats.txCount}{' '}
              {isEn ? 'tx this month' : 'transaksi bulan ini'}
            </Txt>

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
              <Pressable
                onPress={() => router.push('/(tabs)/analytics')}
                style={{
                  flex: 1,
                  borderRadius: 18,
                  padding: 12,
                  backgroundColor: theme.heroBoxBg,
                  borderWidth: 1,
                  borderColor: theme.heroBoxBorder,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <ArrowDownLeft size={14} color={theme.accentText} />
                  <Txt style={{ color: theme.heroMuted, fontSize: 11 }}>{t.income}</Txt>
                </View>
                <AnimatedNumber
                  value={monthStats.income}
                  formatter={formatMoney}
                  style={{ color: theme.heroText, fontSize: 15, marginTop: 6 }}
                  numberOfLines={1}
                />
              </Pressable>

              <Pressable
                onPress={() => router.push('/(tabs)/analytics')}
                style={{
                  flex: 1,
                  borderRadius: 18,
                  padding: 12,
                  backgroundColor: theme.heroBoxBg,
                  borderWidth: 1,
                  borderColor: theme.heroBoxBorder,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <ArrowUpRight size={14} color={theme.dangerText} />
                  <Txt style={{ color: theme.heroMuted, fontSize: 11 }}>{t.expense}</Txt>
                </View>
                <AnimatedNumber
                  value={monthStats.expense}
                  formatter={formatMoney}
                  style={{ color: theme.heroText, fontSize: 15, marginTop: 6 }}
                  numberOfLines={1}
                />
              </Pressable>
            </View>
          </LinearGradient>
        </Animated.View>

        {/* 3. STACKED WALLET DECK + RINGKASAN GRUP */}
        <Animated.View entering={FadeInDown.delay(80).duration(320)}>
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
              <Txt style={{ fontSize: 11, color: theme.muted }}>
                {t.tapToSwap}
              </Txt>
            </View>

            <Pressable
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                router.push('/add-transaction');
              }}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                paddingHorizontal: 11,
                paddingVertical: 6,
                borderRadius: 999,
                backgroundColor: theme.accentSoft,
                borderWidth: 1,
                borderColor: `${theme.accentText}35`,
              }}
            >
              <Plus size={14} color={theme.accentText} />
              <Txt w="bold" style={{ fontSize: 11, color: theme.accentText }}>
                {isEn ? 'Manage' : 'Kelola'}
              </Txt>
            </Pressable>
          </View>

          <StackedWalletDeck wallets={wallets} />

          <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
            {[
              { key: 'cash', label: t.groupLabelCash, value: groupTotals.cash, Icon: Banknote, color: theme.accentText },
              { key: 'ewallet', label: t.groupLabelEwallet, value: groupTotals.ewallet, Icon: WalletIcon, color: palette.info },
              { key: 'bank', label: t.groupLabelBank, value: groupTotals.bank, Icon: Building2, color: theme.lavenderText },
            ].map((g) => (
              <GlassCard
                key={g.key}
                radius={16}
                style={{ flex: 1 }}
                contentStyle={{ padding: 10 }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  <g.Icon size={12} color={g.color} />
                  <Txt style={{ fontSize: 10, color: theme.muted }} numberOfLines={1}>
                    {g.label}
                  </Txt>
                </View>
                <AnimatedNumber
                  value={g.value}
                  formatter={formatMoney}
                  style={{ fontSize: 12, color: theme.text, marginTop: 4 }}
                  numberOfLines={1}
                />
              </GlassCard>
            ))}
          </View>
        </Animated.View>

        {/* 4. AKSI CEPAT */}
        <Animated.View entering={FadeInDown.delay(110).duration(320)}>
          <Txt w="extrabold" style={{ fontSize: 17, color: theme.text, marginBottom: 10 }}>
            {t.quickActions}
          </Txt>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {[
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
            ].map((item) => (
              <Pressable
                key={item.key}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  item.onPress();
                }}
                style={{ flex: 1 }}
              >
                <GlassCard
                  radius={20}
                  contentStyle={{ paddingVertical: 13, alignItems: 'center', gap: 6 }}
                >
                  <View
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 13,
                      backgroundColor: `${item.color}18`,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <item.Icon size={18} color={item.color} strokeWidth={2.4} />
                  </View>
                  <Txt w="bold" style={{ fontSize: 11, color: theme.text }} numberOfLines={1}>
                    {item.label}
                  </Txt>
                </GlassCard>
              </Pressable>
            ))}
          </View>
        </Animated.View>

        {/* 5. GRAFIK ARUS KAS 7 HARI TERAKHIR */}
        <Animated.View entering={FadeInDown.delay(140).duration(320)}>
          <GlassCard radius={26} contentStyle={{ padding: 18 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View>
                <Txt w="extrabold" style={{ fontSize: 16, color: theme.text }}>
                  {isEn ? '7-Day Activity' : 'Aktivitas 7 Hari Terakhir'}
                </Txt>
                <Txt style={{ fontSize: 11, color: theme.muted, marginTop: 2 }}>
                  {isEn ? 'Tap a bar to inspect daily total' : 'Tap batang untuk lihat detail harian'}
                </Txt>
              </View>
              <Pressable
                onPress={() => router.push('/(tabs)/analytics')}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}
              >
                <Txt w="bold" style={{ fontSize: 12, color: theme.accentText }}>
                  Detail
                </Txt>
                <ChevronRight size={14} color={theme.accentText} />
              </Pressable>
            </View>

            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: 14,
                padding: 10,
                borderRadius: 14,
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
                paddingHorizontal: 4,
              }}
            >
              {last7Days.days.map((d, idx) => {
                const incH = d.income > 0 ? Math.max(8, (d.income / last7Days.maxVal) * 78) : 4;
                const expH = d.expense > 0 ? Math.max(8, (d.expense / last7Days.maxVal) * 78) : 4;
                const active = idx === selectedDayIdx;

                return (
                  <Pressable
                    key={d.key}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      setSelectedDayIdx(idx);
                    }}
                    style={{
                      flex: 1,
                      alignItems: 'center',
                      paddingVertical: 4,
                      borderRadius: 12,
                      backgroundColor: active ? theme.accentSoft : 'transparent',
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 82 }}>
                      <View
                        style={{
                          width: 7,
                          height: incH,
                          borderRadius: 4,
                          backgroundColor: d.income > 0 ? theme.accentText : theme.border,
                        }}
                      />
                      <View
                        style={{
                          width: 7,
                          height: expH,
                          borderRadius: 4,
                          backgroundColor: d.expense > 0 ? theme.dangerText : theme.border,
                        }}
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
                      {d.label}
                    </Txt>
                  </Pressable>
                );
              })}
            </View>
          </GlassCard>
        </Animated.View>

        {/* 6. BUDGET BULAN INI */}
        <Animated.View entering={FadeInDown.delay(170).duration(320)}>
          <GlassCard radius={26} contentStyle={{ padding: 18 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <View>
                <Txt w="extrabold" style={{ fontSize: 16, color: theme.text }}>
                  {t.monthlyBudget}
                </Txt>
                <Txt style={{ fontSize: 11, color: theme.muted, marginTop: 2 }}>
                  {isEn ? 'Target:' : 'Batas:'} {formatMoney(budgetLimit)}
                </Txt>
              </View>
              <View
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: 999,
                  backgroundColor: `${budgetColor}18`,
                  borderWidth: 1,
                  borderColor: `${budgetColor}45`,
                }}
              >
                <Txt w="bold" style={{ fontSize: 11, color: budgetColor }}>
                  {budgetStatusLabel} · {rawBudgetPct}%
                </Txt>
              </View>
            </View>

            <View
              style={{
                height: 11,
                borderRadius: 6,
                backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)',
                overflow: 'hidden',
              }}
            >
              <View
                style={{
                  width: `${budgetPct}%`,
                  height: '100%',
                  borderRadius: 6,
                  backgroundColor: budgetColor,
                }}
              />
            </View>

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 }}>
              <Txt style={{ fontSize: 12, color: theme.muted }}>
                {t.spent}:{' '}
                <Txt w="bold" style={{ fontSize: 12, color: theme.text }}>
                  {formatMoney(monthStats.expense)}
                </Txt>
              </Txt>
              <Txt style={{ fontSize: 12, color: theme.muted }}>
                {t.remaining}:{' '}
                <Txt w="bold" style={{ fontSize: 12, color: theme.text }}>
                  {formatMoney(remainingBudget)}
                </Txt>
              </Txt>
            </View>

            <View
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
              <Txt style={{ fontSize: 11, color: theme.muted }}>
                {isEn
                  ? `Safe daily spend (${monthStats.daysLeft}d left)`
                  : `Jatah aman harian (${monthStats.daysLeft} hari tersisa)`}
              </Txt>
              <Pressable onPress={() => router.push('/(tabs)/profile')}>
                <Txt w="extrabold" style={{ fontSize: 12, color: theme.accentText }}>
                  {formatMoney(dailySafeAllowance)}
                </Txt>
              </Pressable>
            </View>
          </GlassCard>
        </Animated.View>

        {/* 7. KATEGORI PENGELUARAN TERBESAR */}
        <Animated.View entering={FadeInDown.delay(200).duration(320)}>
          <GlassCard radius={26} contentStyle={{ padding: 18 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <Txt w="extrabold" style={{ fontSize: 16, color: theme.text }}>
                {t.topExpense}
              </Txt>
              <Pressable onPress={() => router.push('/(tabs)/analytics')}>
                <Txt w="bold" style={{ fontSize: 12, color: theme.accentText }}>
                  {t.seeAll}
                </Txt>
              </Pressable>
            </View>

            {topCategories.length === 0 ? (
              <Txt style={{ fontSize: 13, color: theme.muted }}>
                {t.noExpenseData}
              </Txt>
            ) : (
              <View style={{ gap: 12 }}>
                {topCategories.map((cat, idx) => {
                  const Icon = ICONS[cat.icon] ?? WalletIcon;
                  const barColors = [theme.accentText, theme.lavenderText, palette.info, palette.warning];
                  const barColor = barColors[idx % barColors.length];

                  return (
                    <View key={cat.id}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                        <View
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: 10,
                            backgroundColor: `${barColor}18`,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Icon size={15} color={barColor} />
                        </View>
                        <Txt w="bold" style={{ fontSize: 13, color: theme.text, marginLeft: 10, flex: 1 }} numberOfLines={1}>
                          {cat.name}
                        </Txt>
                        <Txt w="bold" style={{ fontSize: 11, color: theme.muted, marginRight: 8 }}>
                          {cat.pct}%
                        </Txt>
                        <Txt w="extrabold" style={{ fontSize: 13, color: theme.text }}>
                          {formatMoney(cat.amount)}
                        </Txt>
                      </View>
                      <View
                        style={{
                          height: 6,
                          borderRadius: 3,
                          backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)',
                          overflow: 'hidden',
                        }}
                      >
                        <View
                          style={{
                            width: `${Math.max(4, cat.pct)}%`,
                            height: '100%',
                            borderRadius: 3,
                            backgroundColor: barColor,
                          }}
                        />
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </GlassCard>
        </Animated.View>

        {/* 8. SMART INSIGHT */}
        <Animated.View entering={FadeInDown.delay(230).duration(320)}>
          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              router.push('/(tabs)/analytics');
            }}
          >
            <LinearGradient
              colors={theme.heroColors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                borderRadius: 24,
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
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 15,
                  backgroundColor: theme.accent,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Lightbulb size={20} color={palette.onAccent} />
              </View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  <Sparkles size={12} color={theme.accentText} />
                  <Txt w="extrabold" style={{ fontSize: 13, color: theme.heroText }}>
                    {insight.title}
                  </Txt>
                </View>
                <Txt style={{ fontSize: 12, color: theme.heroMuted, marginTop: 3, lineHeight: 17 }}>
                  {insight.desc}
                </Txt>
              </View>
              <ChevronRight size={18} color={theme.heroMuted} />
            </LinearGradient>
          </Pressable>
        </Animated.View>

        {/* 9. TRANSAKSI TERBARU */}
        <Animated.View entering={FadeInDown.delay(260).duration(320)}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <Txt w="extrabold" style={{ fontSize: 17, color: theme.text }}>
              {t.recentTransactions}
            </Txt>
            <Pressable onPress={() => router.push('/(tabs)/history')}>
              <Txt w="bold" style={{ fontSize: 12, color: theme.accentText }}>
                {t.seeAll}
              </Txt>
            </Pressable>
          </View>

          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
            {(
              [
                { key: 'all', label: t.all },
                { key: 'expense', label: isEn ? 'Expense' : 'Keluar' },
                { key: 'income', label: isEn ? 'Income' : 'Masuk' },
                { key: 'transfer', label: t.transfer },
              ] as const
            ).map((f) => {
              const active = txFilter === f.key;
              return (
                <Pressable
                  key={f.key}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setTxFilter(f.key);
                  }}
                  style={{
                    paddingHorizontal: 13,
                    paddingVertical: 6,
                    borderRadius: 999,
                    backgroundColor: active ? theme.accent : theme.glassBg,
                    borderWidth: 1,
                    borderColor: active ? theme.accent : theme.glassBorder,
                  }}
                >
                  <Txt
                    w="bold"
                    style={{
                      fontSize: 11,
                      color: active ? palette.onAccent : theme.muted,
                    }}
                  >
                    {f.label}
                  </Txt>
                </Pressable>
              );
            })}
          </View>

          {filteredRecent.length === 0 ? (
            <GlassCard radius={22} contentStyle={{ padding: 20, alignItems: 'center' }}>
              <Txt style={{ fontSize: 13, color: theme.muted, textAlign: 'center' }}>
                {t.noTransactionsYet}
              </Txt>
            </GlassCard>
          ) : (
            <GlassCard radius={24} contentStyle={{ paddingHorizontal: 14 }}>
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
                  <Pressable
                    key={tx.id}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      openEditSheet(tx);
                    }}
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
                        width: 42,
                        height: 42,
                        borderRadius: 14,
                        backgroundColor: `${iconTint}18`,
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
                  </Pressable>
                );
              })}
            </GlassCard>
          )}
        </Animated.View>

        {/* 10. FOOTER */}
        <ScreenFooter onScrollTop={() => scrollRef.current?.scrollTo({ y: 0, animated: true })} />
      </ScrollView>
    </View>
  );
}