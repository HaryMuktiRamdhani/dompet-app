import React, { useMemo, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { AlertTriangle, TrendingDown, TrendingUp } from 'lucide-react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ScreenFooter from '@/components/ScreenFooter';
import Txt from '@/components/Txt';
import { ICONS } from '@/constants/icons';
import { palette } from '@/constants/theme';
import { useFinance } from '@/context/FinanceContext';

type PeriodMode = 'daily' | 'weekly' | 'monthly' | 'yearly';

interface Bucket {
  key: string;
  label: string;
  fullLabel: string;
  income: number;
  expense: number;
}

const MONTHS_SHORT_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const MONTHS_SHORT_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function AnalyticsScreen() {
  const { transactions, categories, profile, theme, language, t, formatMoney } = useFinance();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const [mode, setMode] = useState<PeriodMode>('monthly');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const monthsShort = language === 'en' ? MONTHS_SHORT_EN : MONTHS_SHORT_ID;

  const buckets = useMemo<Bucket[]>(() => {
    const now = new Date();
    const list: Bucket[] = [];

    if (mode === 'daily') {
      for (let i = 13; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
        list.push({
          key,
          label: `${d.getDate()}/${d.getMonth() + 1}`,
          fullLabel: `${d.getDate()} ${monthsShort[d.getMonth()]} ${d.getFullYear()}`,
          income: 0,
          expense: 0,
        });
      }
      for (const tx of transactions) {
        const d = new Date(tx.date);
        const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
        const b = list.find((item) => item.key === key);
        if (!b) continue;
        if (tx.type === 'income') b.income += tx.amount;
        if (tx.type === 'expense') b.expense += tx.amount;
      }
    } else if (mode === 'weekly') {
      for (let i = 7; i >= 0; i--) {
        const end = new Date(now);
        end.setDate(now.getDate() - i * 7);
        const start = new Date(end);
        start.setDate(end.getDate() - 6);
        const key = `w-${i}`;
        list.push({
          key,
          label: `W${8 - i}`,
          fullLabel: `${start.getDate()} ${monthsShort[start.getMonth()]} - ${end.getDate()} ${monthsShort[end.getMonth()]}`,
          income: 0,
          expense: 0,
        });
      }
      for (const tx of transactions) {
        const d = new Date(tx.date);
        const diffDays = Math.floor((now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
        if (diffDays < 0 || diffDays >= 56) continue;
        const weekIdx = 7 - Math.floor(diffDays / 7);
        const b = list[weekIdx];
        if (!b) continue;
        if (tx.type === 'income') b.income += tx.amount;
        if (tx.type === 'expense') b.expense += tx.amount;
      }
    } else if (mode === 'monthly') {
      for (let i = 11; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = `${d.getFullYear()}-${d.getMonth()}`;
        list.push({
          key,
          label: monthsShort[d.getMonth()],
          fullLabel: `${monthsShort[d.getMonth()]} ${d.getFullYear()}`,
          income: 0,
          expense: 0,
        });
      }
      for (const tx of transactions) {
        const d = new Date(tx.date);
        const key = `${d.getFullYear()}-${d.getMonth()}`;
        const b = list.find((item) => item.key === key);
        if (!b) continue;
        if (tx.type === 'income') b.income += tx.amount;
        if (tx.type === 'expense') b.expense += tx.amount;
      }
    } else {
      const curYear = now.getFullYear();
      for (let y = curYear - 4; y <= curYear; y++) {
        list.push({
          key: String(y),
          label: String(y),
          fullLabel: String(y),
          income: 0,
          expense: 0,
        });
      }
      for (const tx of transactions) {
        const y = String(new Date(tx.date).getFullYear());
        const b = list.find((item) => item.key === y);
        if (!b) continue;
        if (tx.type === 'income') b.income += tx.amount;
        if (tx.type === 'expense') b.expense += tx.amount;
      }
    }

    return list;
  }, [transactions, mode, monthsShort]);

  const activeBucket =
    buckets.find((b) => b.key === selectedKey) ?? buckets[buckets.length - 1];

  const maxValue = useMemo(
    () => Math.max(...buckets.flatMap((b) => [b.income, b.expense]), 1),
    [buckets],
  );

  const { totalIncome, totalExpense } = useMemo(
    () => ({
      totalIncome: buckets.reduce((s, b) => s + b.income, 0),
      totalExpense: buckets.reduce((s, b) => s + b.expense, 0),
    }),
    [buckets],
  );

  const net = totalIncome - totalExpense;
  const isOverallDeficit = net < 0;

  const now = new Date();
  const curMonthExpense = useMemo(() => {
    return transactions
      .filter((tx) => {
        if (tx.type !== 'expense') return false;
        const d = new Date(tx.date);
        return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
      })
      .reduce((s, tx) => s + tx.amount, 0);
  }, [transactions]);

  const budgetRatio = curMonthExpense / Math.max(profile.budgetLimit, 1);
  const budgetPct = Math.round(budgetRatio * 100);
  const budgetColor =
    budgetPct >= 100 ? palette.danger : budgetPct >= 80 ? '#F59E0B' : palette.lime;

  const topCategories = useMemo(() => {
    const map = new Map<string, number>();
    let total = 0;
    for (const tx of transactions) {
      if (tx.type !== 'expense' || !tx.categoryId) continue;
      map.set(tx.categoryId, (map.get(tx.categoryId) ?? 0) + tx.amount);
      total += tx.amount;
    }
    return Array.from(map.entries())
      .map(([catId, amount]) => ({
        cat: categories.find((c) => c.id === catId),
        amount,
        pct: total > 0 ? Math.round((amount / total) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 6);
  }, [transactions, categories]);

  const modeTabs: { key: PeriodMode; label: string }[] = [
    { key: 'daily', label: t.daily },
    { key: 'weekly', label: t.weekly },
    { key: 'monthly', label: t.monthly },
    { key: 'yearly', label: t.yearly },
  ];

  return (
    <ScrollView
      ref={scrollRef}
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={{ paddingTop: insets.top + 14 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <Animated.View entering={FadeInDown.duration(320)} style={{ paddingHorizontal: 20 }}>
        <Txt w="extrabold" style={{ fontSize: 26 }}>
          {t.analyticsTitle}
        </Txt>
        <Txt tone="muted" style={{ fontSize: 13, marginTop: 2 }}>
          {t.analyticsSub}
        </Txt>
      </Animated.View>

      {/* Tabs Harian / Mingguan / Bulanan / Tahunan */}
      <Animated.View
        entering={FadeInDown.delay(50).duration(320)}
        style={{
          marginHorizontal: 20,
          marginTop: 16,
          flexDirection: 'row',
          backgroundColor: theme.surface,
          borderRadius: 999,
          padding: 4,
          borderWidth: 1,
          borderColor: theme.border,
        }}
      >
        {modeTabs.map((tab) => {
          const active = mode === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setMode(tab.key);
                setSelectedKey(null);
              }}
              style={{
                flex: 1,
                height: 36,
                borderRadius: 999,
                backgroundColor: active ? palette.lime : 'transparent',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Txt w="bold" tone={active ? 'onAccent' : 'muted'} style={{ fontSize: 12 }}>
                {tab.label}
              </Txt>
            </Pressable>
          );
        })}
      </Animated.View>

      {/* Ringkasan Net Cashflow */}
      <Animated.View
        entering={FadeInDown.delay(90).duration(360)}
        style={{ paddingHorizontal: 20, marginTop: 16 }}
      >
        <LinearGradient
          colors={
            isOverallDeficit
              ? ['#2A1418', '#15161B']
              : ['#162111', '#15161B']
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            borderRadius: 26,
            padding: 20,
            borderWidth: 1,
            borderColor: isOverallDeficit ? 'rgba(239,68,68,0.35)' : 'rgba(62,122,18,0.35)',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Txt style={{ color: '#9CA3AF', fontSize: 12 }}>{t.netCashflow}</Txt>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: 999,
                backgroundColor: isOverallDeficit ? 'rgba(239,68,68,0.2)' : 'rgba(62,122,18,0.25)',
              }}
            >
              {isOverallDeficit ? (
                <TrendingDown size={13} color={palette.danger} />
              ) : (
                <TrendingUp size={13} color={palette.lime} />
              )}
              <Txt
                w="bold"
                style={{
                  fontSize: 11,
                  color: isOverallDeficit ? palette.danger : palette.lime,
                }}
              >
                {isOverallDeficit ? t.deficit : t.surplus}
              </Txt>
            </View>
          </View>

          <Txt
            w="extrabold"
            style={{
              fontSize: 28,
              marginTop: 6,
              color: isOverallDeficit ? palette.danger : palette.lime,
            }}
          >
            {net >= 0 ? '+' : ''}
            {formatMoney(net)}
          </Txt>

          <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
            <View
              style={{
                flex: 1,
                backgroundColor: 'rgba(255,255,255,0.06)',
                borderRadius: 16,
                padding: 12,
              }}
            >
              <Txt style={{ color: '#9CA3AF', fontSize: 11 }}>{t.totalIncome}</Txt>
              <Txt w="bold" style={{ color: palette.lime, fontSize: 14, marginTop: 3 }} numberOfLines={1}>
                +{formatMoney(totalIncome)}
              </Txt>
            </View>
            <View
              style={{
                flex: 1,
                backgroundColor: 'rgba(255,255,255,0.06)',
                borderRadius: 16,
                padding: 12,
              }}
            >
              <Txt style={{ color: '#9CA3AF', fontSize: 11 }}>{t.totalExpense}</Txt>
              <Txt w="bold" style={{ color: palette.danger, fontSize: 14, marginTop: 3 }} numberOfLines={1}>
                -{formatMoney(totalExpense)}
              </Txt>
            </View>
          </View>
        </LinearGradient>
      </Animated.View>

      {/* Grafik Arus Kas Geser Horizontal */}
      <Animated.View
        entering={FadeInDown.delay(130).duration(380)}
        style={{
          marginHorizontal: 20,
          marginTop: 18,
          backgroundColor: theme.surface,
          borderRadius: 26,
          padding: 18,
          borderWidth: 1,
          borderColor: theme.border,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
          <Txt w="bold" style={{ fontSize: 16 }}>
            {t.cashflowChart}
          </Txt>
          <Txt tone="muted" style={{ fontSize: 11 }}>
            {t.swipeHint}
          </Txt>
        </View>

        {/* Legend */}
        <View style={{ flexDirection: 'row', gap: 14, marginBottom: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: palette.lime }} />
            <Txt tone="muted" style={{ fontSize: 11 }}>{t.income}</Txt>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: palette.lavender }} />
            <Txt tone="muted" style={{ fontSize: 11 }}>{t.expense}</Txt>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: palette.danger }} />
            <Txt tone="muted" style={{ fontSize: 11 }}>{t.deficit}</Txt>
          </View>
        </View>

        {/* Horizontal Scrollable Bars */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            gap: 14,
            paddingVertical: 6,
            paddingHorizontal: 4,
            alignItems: 'flex-end',
          }}
        >
          {buckets.map((b) => {
            const selected = activeBucket?.key === b.key;
            const isDeficit = b.expense > b.income;
            const incH = Math.max(6, Math.round((b.income / maxValue) * 130));
            const expH = Math.max(6, Math.round((b.expense / maxValue) * 130));

            return (
              <Pressable
                key={b.key}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setSelectedKey(b.key);
                }}
                style={{
                  alignItems: 'center',
                  paddingHorizontal: 10,
                  paddingVertical: 10,
                  borderRadius: 18,
                  backgroundColor: selected
                    ? isDeficit
                      ? 'rgba(239,68,68,0.12)'
                      : 'rgba(62,122,18,0.14)'
                    : 'transparent',
                  borderWidth: 1,
                  borderColor: selected
                    ? isDeficit
                      ? 'rgba(239,68,68,0.45)'
                      : 'rgba(62,122,18,0.45)'
                    : 'transparent',
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 5, height: 136 }}>
                  <View
                    style={{
                      width: 14,
                      height: b.income > 0 ? incH : 4,
                      borderRadius: 7,
                      backgroundColor: palette.lime,
                      opacity: selected ? 1 : 0.72,
                    }}
                  />
                  <View
                    style={{
                      width: 14,
                      height: b.expense > 0 ? expH : 4,
                      borderRadius: 7,
                      backgroundColor: isDeficit ? palette.danger : palette.lavender,
                      opacity: selected ? 1 : 0.78,
                    }}
                  />
                </View>
                <Txt
                  w={selected ? 'extrabold' : 'semibold'}
                  style={{
                    marginTop: 8,
                    fontSize: 11,
                    color: selected ? theme.text : theme.muted,
                  }}
                >
                  {b.label}
                </Txt>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Detail Periode Terpilih */}
        {activeBucket && (
          <View
            style={{
              marginTop: 14,
              padding: 14,
              borderRadius: 18,
              backgroundColor: theme.bg,
              borderWidth: 1,
              borderColor:
                activeBucket.expense > activeBucket.income
                  ? 'rgba(239,68,68,0.35)'
                  : theme.border,
            }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Txt w="bold" style={{ fontSize: 13 }}>
                {activeBucket.fullLabel}
              </Txt>
              <Txt
                w="bold"
                style={{
                  fontSize: 11,
                  color:
                    activeBucket.expense > activeBucket.income
                      ? palette.danger
                      : palette.lime,
                }}
              >
                {activeBucket.expense > activeBucket.income ? t.deficit : t.surplus}
              </Txt>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
              <Txt style={{ fontSize: 12, color: palette.lime }} w="semibold">
                + {formatMoney(activeBucket.income)}
              </Txt>
              <Txt
                style={{
                  fontSize: 12,
                  color:
                    activeBucket.expense > activeBucket.income
                      ? palette.danger
                      : palette.lavender,
                }}
                w="semibold"
              >
                - {formatMoney(activeBucket.expense)}
              </Txt>
            </View>
          </View>
        )}
      </Animated.View>

      {/* Kesehatan Budget */}
      <Animated.View
        entering={FadeInDown.delay(170).duration(380)}
        style={{
          marginHorizontal: 20,
          marginTop: 18,
          backgroundColor: theme.surface,
          borderRadius: 24,
          padding: 18,
          borderWidth: 1,
          borderColor: budgetPct >= 100 ? 'rgba(239,68,68,0.4)' : theme.border,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <AlertTriangle size={18} color={budgetColor} />
            <Txt w="bold" style={{ fontSize: 15 }}>
              {t.budgetHealth}
            </Txt>
          </View>
          <Txt w="extrabold" style={{ fontSize: 14, color: budgetColor }}>
            {budgetPct}%
          </Txt>
        </View>
        <Txt tone="muted" style={{ fontSize: 12, marginTop: 6 }}>
          {formatMoney(curMonthExpense)} / {formatMoney(profile.budgetLimit)} ·{' '}
          {budgetPct >= 100 ? t.overBudget : budgetPct >= 80 ? t.nearBudget : t.safeBudget}
        </Txt>
        <View
          style={{
            height: 9,
            borderRadius: 999,
            backgroundColor: theme.bg,
            marginTop: 12,
            overflow: 'hidden',
          }}
        >
          <View
            style={{
              width: `${Math.min(budgetPct, 100)}%`,
              height: '100%',
              borderRadius: 999,
              backgroundColor: budgetColor,
            }}
          />
        </View>
      </Animated.View>

      {/* Top Kategori Pengeluaran */}
      <Animated.View
        entering={FadeInDown.delay(210).duration(380)}
        style={{ paddingHorizontal: 20, marginTop: 22 }}
      >
        <Txt w="bold" style={{ fontSize: 17, marginBottom: 12 }}>
          {t.topExpense}
        </Txt>
        <View
          style={{
            backgroundColor: theme.surface,
            borderRadius: 24,
            padding: 16,
            borderWidth: 1,
            borderColor: theme.border,
            gap: 14,
          }}
        >
          {topCategories.length === 0 ? (
            <Txt tone="muted" style={{ textAlign: 'center', paddingVertical: 16 }}>
              {t.noExpenseData}
            </Txt>
          ) : (
            topCategories.map(({ cat, amount, pct }, idx) => {
              const Icon = ICONS[cat?.icon ?? 'other'];
              const barColor =
                pct >= 40 ? palette.danger : idx % 2 === 0 ? palette.lavender : palette.lime;
              return (
                <View key={cat?.id ?? idx}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                    <View
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 17,
                        backgroundColor: theme.bg,
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderWidth: 1,
                        borderColor: theme.border,
                      }}
                    >
                      <Icon size={16} color={barColor} />
                    </View>
                    <View style={{ marginLeft: 10, flex: 1 }}>
                      <Txt w="semibold" style={{ fontSize: 14 }}>
                        {cat?.name ?? 'Lainnya'}
                      </Txt>
                    </View>
                    <Txt w="bold" style={{ fontSize: 13 }}>
                      {formatMoney(amount)}
                    </Txt>
                    <Txt tone="muted" style={{ fontSize: 11, marginLeft: 8, width: 34, textAlign: 'right' }}>
                      {pct}%
                    </Txt>
                  </View>
                  <View
                    style={{
                      height: 6,
                      borderRadius: 999,
                      backgroundColor: theme.bg,
                      overflow: 'hidden',
                    }}
                  >
                    <View
                      style={{
                        width: `${pct}%`,
                        height: '100%',
                        borderRadius: 999,
                        backgroundColor: barColor,
                      }}
                    />
                  </View>
                </View>
              );
            })
          )}
        </View>
      </Animated.View>

      <ScreenFooter onScrollTop={() => scrollRef.current?.scrollTo({ y: 0, animated: true })} />
    </ScrollView>
  );
}