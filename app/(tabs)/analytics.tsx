import React, { useMemo, useRef, useState, type ComponentRef } from 'react';
import { PanResponder, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { AlertTriangle, TrendingDown, TrendingUp } from 'lucide-react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, {
  Circle,
  Defs,
  Line,
  Path,
  Stop,
  LinearGradient as SvgGradient,
} from 'react-native-svg';
import AnimatedNumber from '@/components/AnimatedNumber';
import GlassCard from '@/components/GlassCard';
import ScreenFooter from '@/components/ScreenFooter';
import Txt from '@/components/Txt';
import { ICONS } from '@/constants/icons';
import { palette } from '@/constants/theme';
import { useFinance } from '@/context/FinanceContext';

type PeriodMode = 'daily' | 'weekly' | 'monthly' | 'yearly';
type MetricMode = 'net' | 'income' | 'expense';

interface Bucket {
  key: string;
  label: string;
  fullLabel: string;
  income: number;
  expense: number;
  net: number;
}

const MONTHS_SHORT_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const MONTHS_SHORT_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function AnalyticsScreen() {
  const { transactions, categories, profile, theme, isDark, language, t, formatMoney } = useFinance();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const [mode, setMode] = useState<PeriodMode>('monthly');
  const [metric, setMetric] = useState<MetricMode>('net');
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [isScrubbing, setIsScrubbing] = useState(false);

  const monthsShort = language === 'en' ? MONTHS_SHORT_EN : MONTHS_SHORT_ID;

  const buckets = useMemo<Bucket[]>(() => {
    const now = new Date();
    const list: Bucket[] = [];

    if (mode === 'daily') {
      for (let i = 13; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        list.push({
          key: `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`,
          label: `${d.getDate()}/${d.getMonth() + 1}`,
          fullLabel: `${d.getDate()} ${monthsShort[d.getMonth()]} ${d.getFullYear()}`,
          income: 0,
          expense: 0,
          net: 0,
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
        list.push({
          key: `w-${i}`,
          label: `W${8 - i}`,
          fullLabel: `${start.getDate()} ${monthsShort[start.getMonth()]} - ${end.getDate()} ${monthsShort[end.getMonth()]}`,
          income: 0,
          expense: 0,
          net: 0,
        });
      }
      for (const tx of transactions) {
        const d = new Date(tx.date);
        const diffDays = Math.floor((now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
        if (diffDays < 0 || diffDays >= 56) continue;
        const b = list[7 - Math.floor(diffDays / 7)];
        if (!b) continue;
        if (tx.type === 'income') b.income += tx.amount;
        if (tx.type === 'expense') b.expense += tx.amount;
      }
    } else if (mode === 'monthly') {
      for (let i = 11; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        list.push({
          key: `${d.getFullYear()}-${d.getMonth()}`,
          label: monthsShort[d.getMonth()],
          fullLabel: `${monthsShort[d.getMonth()]} ${d.getFullYear()}`,
          income: 0,
          expense: 0,
          net: 0,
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
        list.push({ key: String(y), label: String(y), fullLabel: String(y), income: 0, expense: 0, net: 0 });
      }
      for (const tx of transactions) {
        const y = String(new Date(tx.date).getFullYear());
        const b = list.find((item) => item.key === y);
        if (!b) continue;
        if (tx.type === 'income') b.income += tx.amount;
        if (tx.type === 'expense') b.expense += tx.amount;
      }
    }

    for (const b of list) {
      b.net = b.income - b.expense;
    }
    return list;
  }, [transactions, mode, monthsShort]);

  const activeIdx = selectedIdx !== null && selectedIdx < buckets.length ? selectedIdx : buckets.length - 1;
  const activeBucket = buckets[activeIdx];

  const { totalIncome, totalExpense } = useMemo(
    () => ({
      totalIncome: buckets.reduce((s, b) => s + b.income, 0),
      totalExpense: buckets.reduce((s, b) => s + b.expense, 0),
    }),
    [buckets],
  );

  const net = totalIncome - totalExpense;
  const isOverallDeficit = net < 0;
  const savingsPct = totalIncome > 0 ? Math.round((net / totalIncome) * 100) : 0;

  const chartW = Math.max(240, width - 76);
  const chartH = 196;
  const padTop = 18;
  const padBottom = 18;
  const innerH = chartH - padTop - padBottom;

  const updateIndexFromX = (x: number) => {
    const clamped = Math.max(0, Math.min(chartW, x));
    const ratio = clamped / chartW;
    const idx = Math.round(ratio * Math.max(0, buckets.length - 1));
    setSelectedIdx((prev) => {
      if (prev !== idx) {
        Haptics.selectionAsync().catch(() => {});
      }
      return idx;
    });
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onStartShouldSetPanResponderCapture: () => true,
        onMoveShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponderCapture: () => true,
        onPanResponderGrant: (evt) => {
          setIsScrubbing(true);
          updateIndexFromX(evt.nativeEvent.locationX);
        },
        onPanResponderMove: (evt) => {
          updateIndexFromX(evt.nativeEvent.locationX);
        },
        onPanResponderRelease: () => setIsScrubbing(false),
        onPanResponderTerminate: () => setIsScrubbing(false),
      }),
    [chartW, buckets.length],
  );

  const series = useMemo(
    () => buckets.map((b) => (metric === 'net' ? b.net : metric === 'income' ? b.income : b.expense)),
    [buckets, metric],
  );

  const minVal = Math.min(...series, 0);
  const maxVal = Math.max(...series, 1);
  const span = Math.max(1, maxVal - minVal);

  const points = useMemo(() => {
    const count = Math.max(1, series.length - 1);
    return series.map((v, i) => ({
      x: (i / count) * chartW,
      y: padTop + innerH - ((v - minVal) / span) * innerH,
      value: v,
    }));
  }, [series, chartW, innerH, minVal, span]);

  const linePath = useMemo(() => {
    if (points.length === 0) return '';
    return points.reduce((acc, p, i) => {
      if (i === 0) return `M ${p.x} ${p.y}`;
      const prev = points[i - 1];
      const cx = (prev.x + p.x) / 2;
      return `${acc} C ${cx} ${prev.y}, ${cx} ${p.y}, ${p.x} ${p.y}`;
    }, '');
  }, [points]);

  const areaPath = useMemo(() => {
    if (points.length === 0) return '';
    const last = points[points.length - 1];
    const first = points[0];
    return `${linePath} L ${last.x} ${chartH - padBottom} L ${first.x} ${chartH - padBottom} Z`;
  }, [linePath, points]);

  const chartColor =
    metric === 'expense'
      ? palette.danger
      : metric === 'income'
        ? theme.accentText
        : isOverallDeficit
          ? palette.danger
          : theme.accentText;

  const activePoint = points[activeIdx] ?? points[points.length - 1];

  const now = new Date();
  const curMonthExpense = useMemo(
    () =>
      transactions
        .filter((tx) => {
          if (tx.type !== 'expense') return false;
          const d = new Date(tx.date);
          return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
        })
        .reduce((s, tx) => s + tx.amount, 0),
    [transactions],
  );

  const budgetPct = Math.round((curMonthExpense / Math.max(profile.budgetLimit, 1)) * 100);
  const budgetColor =
    budgetPct >= 100 ? palette.danger : budgetPct >= 80 ? palette.warning : theme.accentText;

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
    { key: 'daily', label: '14H' },
    { key: 'weekly', label: '8M' },
    { key: 'monthly', label: '12B' },
    { key: 'yearly', label: '5T' },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <LinearGradient
        colors={[theme.orbPrimary, 'transparent']}
        style={{ position: 'absolute', top: -80, right: -80, width: 280, height: 280, borderRadius: 140 }}
      />

      <ScrollView
        ref={scrollRef}
        scrollEnabled={!isScrubbing}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + 14, paddingHorizontal: 20, gap: 16 }}
      >
        <Animated.View entering={FadeInDown.duration(300)}>
          <Txt w="extrabold" style={{ fontSize: 25, color: theme.text, letterSpacing: -0.4 }}>
            {t.analyticsTitle}
          </Txt>
          <Txt style={{ fontSize: 12.5, color: theme.muted, marginTop: 2 }}>
            Geser grafik ke kiri/kanan untuk melihat detail
          </Txt>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(50).duration(340)}>
          <GlassCard radius={28} contentStyle={{ padding: 18 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <View style={{ flex: 1 }}>
                <Txt style={{ fontSize: 11.5, color: theme.muted }}>
                  {metric === 'net' ? t.netCashflow : metric === 'income' ? t.totalIncome : t.totalExpense}
                </Txt>
                <AnimatedNumber
                  value={metric === 'net' ? net : metric === 'income' ? totalIncome : totalExpense}
                  formatter={formatMoney}
                  prefix={metric === 'expense' ? '-' : net >= 0 ? '+' : ''}
                  style={{ fontSize: 28, color: chartColor, marginTop: 4, letterSpacing: -0.5 }}
                />
              </View>

              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 999,
                  backgroundColor: `${chartColor}1F`,
                }}
              >
                {isOverallDeficit && metric === 'net' ? (
                  <TrendingDown size={13} color={chartColor} />
                ) : (
                  <TrendingUp size={13} color={chartColor} />
                )}
                <Txt w="extrabold" style={{ fontSize: 11.5, color: chartColor }}>
                  {metric === 'net' ? `${savingsPct}%` : `${buckets.length}P`}
                </Txt>
              </View>
            </View>

            <View style={{ flexDirection: 'row', gap: 6, marginTop: 14 }}>
              {(
                [
                  { key: 'net', label: 'Net' },
                  { key: 'income', label: t.income },
                  { key: 'expense', label: t.expense },
                ] as const
              ).map((m) => {
                const active = metric === m.key;
                return (
                  <Pressable
                    key={m.key}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      setMetric(m.key);
                    }}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 5,
                      borderRadius: 999,
                      backgroundColor: active
                        ? chartColor
                        : isDark
                          ? 'rgba(255,255,255,0.06)'
                          : 'rgba(15,23,42,0.05)',
                    }}
                  >
                    <Txt w="bold" style={{ fontSize: 11, color: active ? '#FFFFFF' : theme.muted }}>
                      {m.label}
                    </Txt>
                  </Pressable>
                );
              })}
            </View>

            {/* Area Scrubbable SVG */}
            <View
              {...panResponder.panHandlers}
              style={{ marginTop: 14, width: chartW, alignSelf: 'center' }}
            >
              <Svg width={chartW} height={chartH} pointerEvents="none">
                <Defs>
                  <SvgGradient id="cryptoFill" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0%" stopColor={chartColor} stopOpacity={0.36} />
                    <Stop offset="100%" stopColor={chartColor} stopOpacity={0.01} />
                  </SvgGradient>
                </Defs>

                {[0.25, 0.5, 0.75].map((ratio) => (
                  <Line
                    key={ratio}
                    x1={0}
                    y1={padTop + innerH * ratio}
                    x2={chartW}
                    y2={padTop + innerH * ratio}
                    stroke={isDark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.06)'}
                    strokeDasharray="4,4"
                    strokeWidth={1}
                  />
                ))}

                {activePoint && (
                  <Line
                    x1={activePoint.x}
                    y1={padTop}
                    x2={activePoint.x}
                    y2={chartH - padBottom}
                    stroke={chartColor}
                    strokeOpacity={0.55}
                    strokeDasharray="3,3"
                    strokeWidth={1.4}
                  />
                )}

                <Path d={areaPath} fill="url(#cryptoFill)" />
                <Path d={linePath} fill="none" stroke={chartColor} strokeWidth={2.8} strokeLinecap="round" />

                {activePoint && (
                  <>
                    <Circle cx={activePoint.x} cy={activePoint.y} r={10} fill={`${chartColor}38`} />
                    <Circle
                      cx={activePoint.x}
                      cy={activePoint.y}
                      r={5}
                      fill={chartColor}
                      stroke={isDark ? '#12151B' : '#FFFFFF'}
                      strokeWidth={2}
                    />
                  </>
                )}
              </Svg>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 6, marginTop: 6 }}
            >
              {buckets.map((b, idx) => {
                const selected = idx === activeIdx;
                return (
                  <Pressable
                    key={b.key}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      setSelectedIdx(idx);
                    }}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 5,
                      borderRadius: 9,
                      backgroundColor: selected ? `${chartColor}22` : 'transparent',
                    }}
                  >
                    <Txt
                      w={selected ? 'extrabold' : 'medium'}
                      style={{ fontSize: 10.5, color: selected ? chartColor : theme.muted }}
                    >
                      {b.label}
                    </Txt>
                  </Pressable>
                );
              })}
            </ScrollView>

            {activeBucket && (
              <View
                style={{
                  marginTop: 12,
                  padding: 12,
                  borderRadius: 16,
                  backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(15,23,42,0.04)',
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <View>
                  <Txt w="bold" style={{ fontSize: 12.5, color: theme.text }}>
                    {activeBucket.fullLabel}
                  </Txt>
                  <Txt style={{ fontSize: 11, color: theme.muted, marginTop: 2 }}>
                    Net: {activeBucket.net >= 0 ? '+' : ''}
                    {formatMoney(activeBucket.net)}
                  </Txt>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 2 }}>
                  <Txt w="bold" style={{ fontSize: 11.5, color: theme.accentText }}>
                    +{formatMoney(activeBucket.income)}
                  </Txt>
                  <Txt w="bold" style={{ fontSize: 11.5, color: theme.dangerText }}>
                    -{formatMoney(activeBucket.expense)}
                  </Txt>
                </View>
              </View>
            )}

            <View
              style={{
                flexDirection: 'row',
                marginTop: 14,
                borderRadius: 14,
                padding: 4,
                backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(15,23,42,0.05)',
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
                      setSelectedIdx(null);
                    }}
                    style={{
                      flex: 1,
                      height: 34,
                      borderRadius: 10,
                      backgroundColor: active ? theme.accent : 'transparent',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Txt w="extrabold" style={{ fontSize: 11.5, color: active ? '#FFFFFF' : theme.muted }}>
                      {tab.label}
                    </Txt>
                  </Pressable>
                );
              })}
            </View>
          </GlassCard>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(100).duration(340)}>
          <GlassCard radius={24} contentStyle={{ padding: 18 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <AlertTriangle size={17} color={budgetColor} />
                <Txt w="bold" style={{ fontSize: 15, color: theme.text }}>
                  {t.budgetHealth}
                </Txt>
              </View>
              <Txt w="extrabold" style={{ fontSize: 14, color: budgetColor }}>
                {budgetPct}%
              </Txt>
            </View>
            <Txt style={{ fontSize: 12, color: theme.muted, marginTop: 6 }}>
              {formatMoney(curMonthExpense)} / {formatMoney(profile.budgetLimit)} ·{' '}
              {budgetPct >= 100 ? t.overBudget : budgetPct >= 80 ? t.nearBudget : t.safeBudget}
            </Txt>
            <View
              style={{
                height: 8,
                borderRadius: 999,
                backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)',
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
          </GlassCard>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(140).duration(340)}>
          <Txt w="extrabold" style={{ fontSize: 16, color: theme.text, marginBottom: 10 }}>
            {t.topExpense}
          </Txt>
          <GlassCard radius={24} contentStyle={{ padding: 16, gap: 14 }}>
            {topCategories.length === 0 ? (
              <Txt style={{ textAlign: 'center', paddingVertical: 16, color: theme.muted }}>
                {t.noExpenseData}
              </Txt>
            ) : (
              topCategories.map(({ cat, amount, pct }, idx) => {
                const Icon = ICONS[cat?.icon ?? 'other'];
                const barColors = [
                  palette.danger,
                  theme.accentText,
                  theme.lavenderText,
                  palette.info,
                  palette.warning,
                ];
                const barColor = barColors[idx % barColors.length];
                return (
                  <View key={cat?.id ?? idx}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 7 }}>
                      <View
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: 17,
                          backgroundColor: `${barColor}1A`,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Icon size={16} color={barColor} />
                      </View>
                      <Txt w="semibold" style={{ fontSize: 13.5, color: theme.text, marginLeft: 10, flex: 1 }}>
                        {cat?.name ?? 'Lainnya'}
                      </Txt>
                      <Txt w="bold" style={{ fontSize: 13, color: theme.text }}>
                        {formatMoney(amount)}
                      </Txt>
                      <Txt style={{ fontSize: 11, color: theme.muted, marginLeft: 8, width: 34, textAlign: 'right' }}>
                        {pct}%
                      </Txt>
                    </View>
                    <View
                      style={{
                        height: 6,
                        borderRadius: 999,
                        backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)',
                        overflow: 'hidden',
                      }}
                    >
                      <View
                        style={{
                          width: `${Math.max(3, pct)}%`,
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
          </GlassCard>
        </Animated.View>

        <ScreenFooter onScrollTop={() => scrollRef.current?.scrollTo({ y: 0, animated: true })} />
      </ScrollView>
    </View>
  );
}