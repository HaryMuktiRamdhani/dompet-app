import React, { type ComponentRef, memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle, PressableProps } from 'react-native';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Activity,
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Flame,
  Leaf,
  PiggyBank,
  TrendingDown,
  TrendingUp,
  Wallet as WalletIcon,
} from 'lucide-react-native';
import Animated, {
  Easing,
  FadeInDown,
  runOnJS,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, {
  Circle,
  Defs,
  Line,
  Path,
  Stop,
  Text as SvgText,
  LinearGradient as SvgGradient,
} from 'react-native-svg';
import AnimatedNumber from '@/components/AnimatedNumber';
import GlassCard from '@/components/GlassCard';
import ScreenFooter from '@/components/ScreenFooter';
import Txt from '@/components/Txt';
import { ICONS } from '@/constants/icons';
import { palette } from '@/constants/theme';
import { useFinance } from '@/context/FinanceContext';
import type { IconKey } from '@/types/finance';

/* ================================================================== */
/*  Types & constants                                                  */
/* ================================================================== */

type PeriodMode = 'daily' | 'weekly' | 'monthly' | 'yearly';
type MetricMode = 'net' | 'income' | 'expense';
type AppTheme = ReturnType<typeof useFinance>['theme'];

interface Bucket {
  key: string;
  label: string;
  fullLabel: string;
  start: number; // ms, inklusif
  end: number; // ms, eksklusif
  income: number;
  expense: number;
  net: number;
}

interface ParsedTx {
  t: number;
  inc: boolean;
  amount: number;
  cat?: string;
}

const MONTHS_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Geometri chart
const CHART_H = 224;
const TIP_W = 138;
const TIP_H = 42;
const PAD_TOP = TIP_H + 12;
const PAD_BOTTOM = 22;
const INNER_H = CHART_H - PAD_TOP - PAD_BOTTOM;
const BOTTOM_Y = PAD_TOP + INNER_H;

const SNAP = { damping: 22, stiffness: 280, mass: 0.7 };

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const APressable = Animated.createAnimatedComponent(Pressable);

const haptic = () => Haptics.selectionAsync().catch(() => {});

function compact(n: number, en: boolean) {
  const a = Math.abs(n);
  const s = n < 0 ? '-' : '';
  const f = (v: number) => v.toFixed(v >= 10 ? 0 : 1).replace(/\.0$/, '');
  if (a >= 1e9) return `${s}${f(a / 1e9)}${en ? 'B' : 'M'}`;
  if (a >= 1e6) return `${s}${f(a / 1e6)}${en ? 'M' : 'jt'}`;
  if (a >= 1e3) return `${s}${f(a / 1e3)}${en ? 'K' : 'rb'}`;
  return `${s}${Math.round(a)}`;
}

/* ================================================================== */
/*  Worklets (jalan di UI thread)                                      */
/* ================================================================== */

function buildLine(from: number[], to: number[], p: number, w: number): string {
  'worklet';
  const n = to.length;
  if (n === 0 || w <= 0) return '';
  const slot = w / n;
  const same = from.length === n;
  let d = '';
  let px = 0;
  let py = 0;
  for (let i = 0; i < n; i++) {
    const f = same ? from[i] : to[i];
    const y = f + (to[i] - f) * p;
    const x = (i + 0.5) * slot;
    if (i === 0) {
      d = 'M ' + x.toFixed(1) + ' ' + y.toFixed(1);
    } else {
      const cx = (px + x) / 2;
      d +=
        ' C ' + cx.toFixed(1) + ' ' + py.toFixed(1) + ', ' +
        cx.toFixed(1) + ' ' + y.toFixed(1) + ', ' +
        x.toFixed(1) + ' ' + y.toFixed(1);
    }
    px = x;
    py = y;
  }
  return d;
}

/** Nilai Y tepat di atas kurva bezier pada posisi x (agar dot menempel di garis). */
function sampleY(from: number[], to: number[], p: number, w: number, x: number): number {
  'worklet';
  const n = to.length;
  if (n === 0 || w <= 0) return 0;
  if (n === 1) return to[0];
  const slot = w / n;
  const pos = Math.min(n - 1, Math.max(0, (x - slot / 2) / slot));
  let i = Math.floor(pos);
  if (i >= n - 1) i = n - 2;
  const u = pos - i;
  let lo = 0;
  let hi = 1;
  let t = u;
  for (let k = 0; k < 10; k++) {
    t = (lo + hi) / 2;
    const v = 1.5 * t - 1.5 * t * t + t * t * t;
    if (v < u) lo = t;
    else hi = t;
  }
  const s = 3 * t * t - 2 * t * t * t;
  const same = from.length === n;
  const f0 = same ? from[i] : to[i];
  const f1 = same ? from[i + 1] : to[i + 1];
  const y0 = f0 + (to[i] - f0) * p;
  const y1 = f1 + (to[i + 1] - f1) * p;
  return y0 + (y1 - y0) * s;
}

/* ================================================================== */
/*  Reusable UI                                                        */
/* ================================================================== */

type PressableScaleProps = Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
  scaleTo?: number;
};

function PressableScale({ children, onPress, style, scaleTo = 0.96, ...rest }: PressableScaleProps) {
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

function Segmented<T extends string>({
  options,
  value,
  onChange,
  theme,
  isDark,
  activeColor,
  height = 36,
}: {
  options: { key: T; label: string }[];
  value: T;
  onChange: (k: T) => void;
  theme: AppTheme;
  isDark: boolean;
  activeColor?: string;
  height?: number;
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
        backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(15,23,42,0.05)',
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
              backgroundColor: activeColor ?? theme.accent,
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
            style={{ flex: 1, height: height - PAD * 2, alignItems: 'center', justifyContent: 'center' }}
          >
            <Txt w="extrabold" style={{ fontSize: 11.5, color: active ? palette.onAccent : theme.muted }}>
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

function SectionTitle({ theme, title, subtitle }: { theme: AppTheme; title: string; subtitle?: string }) {
  return (
    <View style={{ marginBottom: 12 }}>
      <Txt w="extrabold" style={{ fontSize: 16, color: theme.text }}>
        {title}
      </Txt>
      {subtitle ? <Txt style={{ fontSize: 11, color: theme.muted, marginTop: 2 }}>{subtitle}</Txt> : null}
    </View>
  );
}

function BudgetRing({
  size = 92,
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
    progress.value = withTiming(Math.min(1, Math.max(0, pct / 100)), {
      duration: 1000,
      easing: Easing.out(Easing.cubic),
    });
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

function StatTile({
  theme,
  label,
  value,
  color,
  Icon,
  sub,
  formatter,
  prefix,
}: {
  theme: AppTheme;
  label: string;
  value: number;
  color: string;
  Icon: React.ComponentType<{ size?: number; color?: string }>;
  sub?: string;
  formatter: (n: number) => string;
  prefix?: string;
}) {
  return (
    <GlassCard radius={22} style={{ flex: 1 }} contentStyle={{ padding: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View
          style={{
            width: 28,
            height: 28,
            borderRadius: 10,
            backgroundColor: `${color}1A`,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon size={14} color={color} />
        </View>
        <Txt style={{ fontSize: 11, color: theme.muted, flex: 1 }} numberOfLines={1}>
          {label}
        </Txt>
      </View>
      <AnimatedNumber
        value={value}
        formatter={formatter}
        prefix={prefix}
        style={{ fontSize: 15, color: theme.text, marginTop: 10 }}
        numberOfLines={1}
      />
      {sub ? (
        <Txt style={{ fontSize: 10.5, color: theme.muted, marginTop: 3 }} numberOfLines={1}>
          {sub}
        </Txt>
      ) : null}
    </GlassCard>
  );
}

/* ================================================================== */
/*  Chart layers                                                       */
/* ================================================================== */

interface GridLine {
  key: string;
  y: number;
  label: string;
}
interface XLabel {
  key: string;
  x: number;
  label: string;
  anchor: 'start' | 'middle' | 'end';
}

const ChartStatic = memo(function ChartStatic({
  w,
  grid,
  zeroY,
  xLabels,
  gridColor,
  textColor,
  zeroColor,
}: {
  w: number;
  grid: GridLine[];
  zeroY: number | null;
  xLabels: XLabel[];
  gridColor: string;
  textColor: string;
  zeroColor: string;
}) {
  return (
    <Svg width={w} height={CHART_H} style={StyleSheet.absoluteFill}>
      {grid.map((g) => (
        <React.Fragment key={g.key}>
          <Line x1={0} y1={g.y} x2={w} y2={g.y} stroke={gridColor} strokeWidth={1} strokeDasharray="4,5" />
          {g.label ? (
            <SvgText x={w - 2} y={g.y - 4} fontSize={9} fill={textColor} textAnchor="end">
              {g.label}
            </SvgText>
          ) : null}
        </React.Fragment>
      ))}
      {zeroY !== null && (
        <Line x1={0} y1={zeroY} x2={w} y2={zeroY} stroke={zeroColor} strokeWidth={1.2} strokeOpacity={0.5} />
      )}
      {xLabels.map((l) => (
        <SvgText
          key={l.key}
          x={l.x}
          y={CHART_H - 6}
          fontSize={9.5}
          fill={textColor}
          textAnchor={l.anchor}
        >
          {l.label}
        </SvgText>
      ))}
    </Svg>
  );
});

const LineLayer = memo(function LineLayer({
  fromYs,
  toYs,
  prog,
  wSV,
  w,
  color,
}: {
  fromYs: { value: number[] };
  toYs: { value: number[] };
  prog: { value: number };
  wSV: { value: number };
  w: number;
  color: string;
}) {
  const lineProps = useAnimatedProps(() => ({
    d: buildLine(fromYs.value, toYs.value, prog.value, wSV.value),
  }));
  const areaProps = useAnimatedProps(() => {
    const n = toYs.value.length;
    if (n === 0 || wSV.value <= 0) return { d: '' };
    const slot = wSV.value / n;
    const line = buildLine(fromYs.value, toYs.value, prog.value, wSV.value);
    return {
      d: line + ' L ' + ((n - 0.5) * slot).toFixed(1) + ' ' + BOTTOM_Y + ' L ' + (0.5 * slot).toFixed(1) + ' ' + BOTTOM_Y + ' Z',
    };
  });

  return (
    <Svg width={w} height={CHART_H} style={StyleSheet.absoluteFill}>
      <Defs>
        <SvgGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={color} stopOpacity={0.34} />
          <Stop offset="100%" stopColor={color} stopOpacity={0.0} />
        </SvgGradient>
      </Defs>
      <AnimatedPath d="" animatedProps={areaProps} fill="url(#areaFill)" />
      <AnimatedPath
        d=""
        animatedProps={lineProps}
        fill="none"
        stroke={color}
        strokeWidth={2.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
});

const MiniBars = memo(function MiniBars({
  slot,
  inc,
  exp,
  max,
  active,
  incColor,
  expColor,
}: {
  slot: number;
  inc: number;
  exp: number;
  max: number;
  active: boolean;
  incColor: string;
  expColor: string;
}) {
  const hI = useSharedValue(2);
  const hE = useSharedValue(2);
  const iT = inc > 0 ? Math.max(3, (inc / max) * 32) : 2;
  const eT = exp > 0 ? Math.max(3, (exp / max) * 32) : 2;

  useEffect(() => {
    hI.value = withTiming(iT, { duration: 500, easing: Easing.out(Easing.cubic) });
    hE.value = withTiming(eT, { duration: 500, easing: Easing.out(Easing.cubic) });
  }, [iT, eT, hI, hE]);

  const sI = useAnimatedStyle(() => ({ height: hI.value }));
  const sE = useAnimatedStyle(() => ({ height: hE.value }));
  const bw = Math.max(3, Math.min(6, slot / 4));

  return (
    <View
      style={{
        width: slot,
        height: 34,
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'center',
        gap: 2,
        opacity: active ? 1 : 0.38,
      }}
    >
      <Animated.View style={[{ width: bw, borderRadius: 3, backgroundColor: incColor }, sI]} />
      <Animated.View style={[{ width: bw, borderRadius: 3, backgroundColor: expColor }, sE]} />
    </View>
  );
});

/* ================================================================== */
/*  ChartCard — grafik interaktif ala kripto                           */
/* ================================================================== */

function ChartCard({
  buckets,
  mode,
  metric,
  onMode,
  onMetric,
  color,
  isEn,
}: {
  buckets: Bucket[];
  mode: PeriodMode;
  metric: MetricMode;
  onMode: (m: PeriodMode) => void;
  onMetric: (m: MetricMode) => void;
  color: string;
  isEn: boolean;
}) {
  const { theme, isDark, t, formatMoney } = useFinance();
  const n = buckets.length;

  const [W, setW] = useState(0);
  const [activeIdx, setActiveIdx] = useState(n - 1);
  const idx = Math.min(activeIdx, n - 1);
  const slot = W > 0 ? W / n : 1;

  // shared values (UI thread)
  const fromYs = useSharedValue<number[]>([]);
  const toYs = useSharedValue<number[]>([]);
  const prog = useSharedValue(1);
  const wSV = useSharedValue(0);
  const cursorX = useSharedValue(0);
  const scrub = useSharedValue(0);
  const lastIdx = useSharedValue(n - 1);
  const pulse = useSharedValue(0);

  /* ---------- data ---------- */
  const series = useMemo(
    () => buckets.map((b) => (metric === 'net' ? b.net : metric === 'income' ? b.income : b.expense)),
    [buckets, metric],
  );
  const empty = useMemo(() => series.every((v) => v === 0), [series]);

  const scale = useMemo(() => {
    const rawMin = Math.min(...series, 0);
    const rawMax = Math.max(...series, 0);
    let range = rawMax - rawMin;
    if (range === 0) range = 1;
    const hi = rawMax + range * 0.1;
    const lo = rawMin < 0 ? rawMin - range * 0.1 : 0;
    const yOf = (v: number) => PAD_TOP + INNER_H - ((v - lo) / (hi - lo)) * INNER_H;
    return { hi, lo, yOf };
  }, [series]);

  const ys = useMemo(() => series.map(scale.yOf), [series, scale]);

  const grid = useMemo<GridLine[]>(() => {
    if (empty) return [];
    return [0, 1, 2, 3].map((k) => {
      const v = scale.lo + ((scale.hi - scale.lo) * k) / 3;
      return { key: `g${k}`, y: scale.yOf(v), label: compact(v, isEn) };
    });
  }, [empty, scale, isEn]);

  const zeroY = scale.lo < 0 && !empty ? scale.yOf(0) : null;

  const xLabels = useMemo<XLabel[]>(() => {
    if (W <= 0) return [];
    const step = n <= 8 ? 1 : n <= 12 ? 2 : 3;
    const out: XLabel[] = [];
    for (let i = 0; i < n; i++) {
      if ((n - 1 - i) % step !== 0) continue;
      const x = (i + 0.5) * slot;
      let anchor: XLabel['anchor'] = 'middle';
      let px = x;
      if (x < 16) {
        anchor = 'start';
        px = 0;
      } else if (x > W - 16) {
        anchor = 'end';
        px = W;
      }
      out.push({ key: buckets[i].key, x: px, label: buckets[i].label, anchor });
    }
    return out;
  }, [W, n, slot, buckets]);

  const maxFlow = useMemo(() => Math.max(1, ...buckets.map((b) => Math.max(b.income, b.expense))), [buckets]);

  /* ---------- sync ke UI thread ---------- */
  const prevYs = useRef<number[]>([]);
  useEffect(() => {
    const from = prevYs.current.length === ys.length ? prevYs.current : ys.map(() => BOTTOM_Y);
    fromYs.value = from;
    toYs.value = ys;
    prog.value = 0;
    prog.value = withTiming(1, { duration: 650, easing: Easing.out(Easing.cubic) });
    prevYs.current = ys;
  }, [ys, fromYs, toYs, prog]);

  useEffect(() => {
    wSV.value = W;
  }, [W, wSV]);

  useEffect(() => {
    if (W <= 0) return;
    setActiveIdx(n - 1);
    lastIdx.value = n - 1;
    cursorX.value = withTiming((n - 0.5) * (W / n), { duration: 380, easing: Easing.out(Easing.cubic) });
  }, [W, n, mode, cursorX, lastIdx]);

  useEffect(() => {
    pulse.value = withRepeat(withTiming(1, { duration: 1500, easing: Easing.out(Easing.quad) }), -1, false);
  }, [pulse]);

  /* ---------- gesture (semua di UI thread) ---------- */
  const onIdx = useCallback((i: number) => {
    setActiveIdx(i);
    haptic();
  }, []);

  const gesture = useMemo(() => {
    const toIdx = (x: number) => {
      'worklet';
      return Math.max(0, Math.min(n - 1, Math.round((x - slot / 2) / slot)));
    };
    const enabled = W > 0 && !empty;

    const pan = Gesture.Pan()
      .enabled(enabled)
      .activeOffsetX([-5, 5])
      .failOffsetY([-16, 16])
      .onStart(() => {
        scrub.value = withTiming(1, { duration: 120 });
      })
      .onUpdate((e) => {
        const x = Math.max(slot / 2, Math.min(W - slot / 2, e.x));
        cursorX.value = x;
        const i = toIdx(x);
        if (i !== lastIdx.value) {
          lastIdx.value = i;
          runOnJS(onIdx)(i);
        }
      })
      .onEnd(() => {
        cursorX.value = withSpring((lastIdx.value + 0.5) * slot, SNAP);
      })
      .onFinalize(() => {
        scrub.value = withTiming(0, { duration: 220 });
      });

    const tap = Gesture.Tap()
      .enabled(enabled)
      .maxDuration(250)
      .onEnd((e, ok) => {
        if (!ok) return;
        const i = toIdx(e.x);
        cursorX.value = withSpring((i + 0.5) * slot, SNAP);
        if (i !== lastIdx.value) {
          lastIdx.value = i;
          runOnJS(onIdx)(i);
        }
      });

    return Gesture.Race(pan, tap);
  }, [W, n, slot, empty, onIdx, cursorX, lastIdx, scrub]);

  /* ---------- animated styles ---------- */
  const lineStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: cursorX.value - 0.5 }],
    opacity: 0.3 + scrub.value * 0.45,
  }));

  const dotStyle = useAnimatedStyle(() => {
    const y = sampleY(fromYs.value, toYs.value, prog.value, wSV.value, cursorX.value);
    return { transform: [{ translateX: cursorX.value - 11 }, { translateY: y - 11 }] };
  });

  const haloStyle = useAnimatedStyle(() => ({
    opacity: (1 - pulse.value) * 0.5 * (1 - scrub.value * 0.5),
    transform: [{ scale: 0.8 + pulse.value * 1.5 + scrub.value * 0.3 }],
  }));

  const tipStyle = useAnimatedStyle(() => {
    const x = Math.max(0, Math.min(wSV.value - TIP_W, cursorX.value - TIP_W / 2));
    return { transform: [{ translateX: x }, { scale: 1 + scrub.value * 0.04 }] };
  });

  /* ---------- teks ---------- */
  const b = buckets[idx];
  const cur = series[idx] ?? 0;
  const prev = idx > 0 ? series[idx - 1] : null;

  const signOf = (v: number) =>
    v === 0 ? '' : metric === 'expense' ? '-' : metric === 'income' ? '+' : v > 0 ? '+' : '-';
  const valueText = `${signOf(cur)}${formatMoney(Math.abs(cur))}`;

  const metricLabel = metric === 'net' ? t.netCashflow : metric === 'income' ? t.totalIncome : t.totalExpense;

  let delta: { text: string; good: boolean; up: boolean } | null = null;
  if (prev !== null) {
    const diff = cur - prev;
    const up = diff >= 0;
    const good = metric === 'expense' ? diff <= 0 : diff >= 0;
    const text =
      prev !== 0
        ? `${up ? '+' : '-'}${Math.abs((diff / Math.abs(prev)) * 100).toFixed(1)}%`
        : diff === 0
          ? '0%'
          : `${up ? '+' : '-'}${compact(Math.abs(diff), isEn)}`;
    delta = { text, good, up };
  }
  const deltaColor = delta ? (delta.good ? theme.accentText : palette.danger) : color;

  const metricOptions: { key: MetricMode; label: string }[] = [
    { key: 'net', label: 'Net' },
    { key: 'income', label: t.income },
    { key: 'expense', label: t.expense },
  ];
  const modeOptions: { key: PeriodMode; label: string }[] = [
    { key: 'daily', label: isEn ? '14D' : '14H' },
    { key: 'weekly', label: isEn ? '8W' : '8M' },
    { key: 'monthly', label: isEn ? '12M' : '12B' },
    { key: 'yearly', label: isEn ? '5Y' : '5T' },
  ];

  const tipBg = isDark ? '#1B2029' : '#FFFFFF';

  return (
    <GlassCard radius={30} contentStyle={{ padding: 18 }}>
      {/* header: nilai live */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <View style={{ flex: 1, paddingRight: 8 }}>
          <Txt style={{ fontSize: 11.5, color: theme.muted }}>{metricLabel}</Txt>
          <Txt
            w="extrabold"
            style={{ fontSize: 30, color, marginTop: 4, letterSpacing: -0.7 }}
            numberOfLines={1}
          >
            {valueText}
          </Txt>
          <Txt style={{ fontSize: 11.5, color: theme.muted, marginTop: 3 }} numberOfLines={1}>
            {b?.fullLabel}
          </Txt>
        </View>

        {delta && (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 999,
              backgroundColor: `${deltaColor}1F`,
            }}
          >
            {delta.up ? (
              <TrendingUp size={13} color={deltaColor} />
            ) : (
              <TrendingDown size={13} color={deltaColor} />
            )}
            <Txt w="extrabold" style={{ fontSize: 11.5, color: deltaColor }}>
              {delta.text}
            </Txt>
          </View>
        )}
      </View>

      <View style={{ marginTop: 14 }}>
        <Segmented
          options={metricOptions}
          value={metric}
          onChange={onMetric}
          theme={theme}
          isDark={isDark}
          activeColor={color}
          height={34}
        />
      </View>

      {/* area chart */}
      <View
        onLayout={(e) => {
          const w = Math.round(e.nativeEvent.layout.width);
          if (w !== W) setW(w);
        }}
        style={{ marginTop: 10, height: CHART_H }}
      >
        {W > 0 && (
          <GestureDetector gesture={gesture}>
            <View style={{ width: W, height: CHART_H }}>
              <ChartStatic
                w={W}
                grid={grid}
                zeroY={zeroY}
                xLabels={xLabels}
                gridColor={isDark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.07)'}
                textColor={theme.muted}
                zeroColor={theme.muted}
              />
              <LineLayer fromYs={fromYs} toYs={toYs} prog={prog} wSV={wSV} w={W} color={color} />

              {/* crosshair */}
              {!empty && (
                <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                  <Animated.View
                    style={[
                      {
                        position: 'absolute',
                        left: 0,
                        top: TIP_H + 4,
                        width: 1,
                        height: BOTTOM_Y - TIP_H - 4,
                        backgroundColor: color,
                      },
                      lineStyle,
                    ]}
                  />

                  <Animated.View
                    style={[
                      {
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        width: 22,
                        height: 22,
                        alignItems: 'center',
                        justifyContent: 'center',
                      },
                      dotStyle,
                    ]}
                  >
                    <Animated.View
                      style={[
                        {
                          position: 'absolute',
                          width: 22,
                          height: 22,
                          borderRadius: 11,
                          backgroundColor: color,
                        },
                        haloStyle,
                      ]}
                    />
                    <View
                      style={{
                        width: 13,
                        height: 13,
                        borderRadius: 7,
                        backgroundColor: color,
                        borderWidth: 2.5,
                        borderColor: isDark ? '#12151B' : '#FFFFFF',
                      }}
                    />
                  </Animated.View>

                  {/* tooltip */}
                  <Animated.View
                    style={[
                      {
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        width: TIP_W,
                        height: TIP_H,
                        borderRadius: 14,
                        paddingHorizontal: 10,
                        justifyContent: 'center',
                        backgroundColor: tipBg,
                        borderWidth: 1,
                        borderColor: `${color}55`,
                        shadowColor: '#000',
                        shadowOpacity: isDark ? 0.4 : 0.12,
                        shadowRadius: 10,
                        shadowOffset: { width: 0, height: 4 },
                        elevation: 6,
                      },
                      tipStyle,
                    ]}
                  >
                    <Txt style={{ fontSize: 10, color: theme.muted }} numberOfLines={1}>
                      {b?.fullLabel}
                    </Txt>
                    <Txt w="extrabold" style={{ fontSize: 12.5, color }} numberOfLines={1}>
                      {valueText}
                    </Txt>
                  </Animated.View>
                </View>
              )}

              {empty && (
                <View
                  pointerEvents="none"
                  style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}
                >
                  <Txt style={{ fontSize: 12.5, color: theme.muted, textAlign: 'center' }}>
                    {isEn ? 'No transactions in this period' : 'Belum ada transaksi di periode ini'}
                  </Txt>
                </View>
              )}
            </View>
          </GestureDetector>
        )}
      </View>

      {/* strip batang pemasukan/pengeluaran, sejajar dengan titik grafik */}
      {W > 0 && (
        <View style={{ marginTop: 6 }}>
          <View style={{ width: W, flexDirection: 'row' }}>
            {buckets.map((bk, i) => (
              <MiniBars
                key={bk.key}
                slot={slot}
                inc={bk.income}
                exp={bk.expense}
                max={maxFlow}
                active={i === idx}
                incColor={theme.accentText}
                expColor={palette.danger}
              />
            ))}
          </View>
          <View style={{ flexDirection: 'row', gap: 14, marginTop: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: theme.accentText }} />
              <Txt style={{ fontSize: 10.5, color: theme.muted }}>{t.income}</Txt>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: palette.danger }} />
              <Txt style={{ fontSize: 10.5, color: theme.muted }}>{t.expense}</Txt>
            </View>
          </View>
        </View>
      )}

      <View style={{ marginTop: 14 }}>
        <Segmented
          options={modeOptions}
          value={mode}
          onChange={onMode}
          theme={theme}
          isDark={isDark}
          height={38}
        />
      </View>
    </GlassCard>
  );
}

/* ================================================================== */
/*  Donut kategori                                                     */
/* ================================================================== */

interface CatRow {
  id: string;
  name: string;
  icon: IconKey;
  amount: number;
  pct: number;
  frac: number;
  color: string;
}

function DonutSeg({
  r,
  size,
  stroke,
  circ,
  offset,
  len,
  color,
  prog,
  selected,
  dimmed,
}: {
  r: number;
  size: number;
  stroke: number;
  circ: number;
  offset: number;
  len: number;
  color: string;
  prog: { value: number };
  selected: boolean;
  dimmed: boolean;
}) {
  const props = useAnimatedProps(() => {
    const shown = Math.min(len, Math.max(0, prog.value * circ - offset));
    return { strokeDasharray: `${shown} ${circ}` };
  });
  return (
    <AnimatedCircle
      cx={size / 2}
      cy={size / 2}
      r={r}
      stroke={color}
      strokeWidth={selected ? stroke + 5 : stroke}
      strokeOpacity={dimmed ? 0.28 : 1}
      fill="none"
      strokeDashoffset={-offset}
      rotation={-90}
      origin={`${size / 2}, ${size / 2}`}
      animatedProps={props}
    />
  );
}

function Donut({
  rows,
  selectedId,
  trackColor,
  centerTop,
  centerBottom,
  theme,
  size = 164,
  stroke = 20,
}: {
  rows: CatRow[];
  selectedId: string | null;
  trackColor: string;
  centerTop: string;
  centerBottom: string;
  theme: AppTheme;
  size?: number;
  stroke?: number;
}) {
  const r = (size - stroke - 6) / 2;
  const circ = 2 * Math.PI * r;
  const prog = useSharedValue(0);
  const sig = rows.map((x) => `${x.id}:${x.amount}`).join('|');

  useEffect(() => {
    prog.value = 0;
    prog.value = withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) });
  }, [sig, prog]);

  let acc = 0;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={trackColor} strokeWidth={stroke} fill="none" />
        {rows.map((row) => {
          const offset = acc * circ;
          const len = Math.max(0, row.frac * circ - 2.5);
          acc += row.frac;
          return (
            <DonutSeg
              key={row.id}
              r={r}
              size={size}
              stroke={stroke}
              circ={circ}
              offset={offset}
              len={len}
              color={row.color}
              prog={prog}
              selected={selectedId === row.id}
              dimmed={selectedId !== null && selectedId !== row.id}
            />
          );
        })}
      </Svg>
      <Txt style={{ fontSize: 10.5, color: theme.muted }} numberOfLines={1}>
        {centerTop}
      </Txt>
      <Txt w="extrabold" style={{ fontSize: 15, color: theme.text, marginTop: 2 }} numberOfLines={1}>
        {centerBottom}
      </Txt>
    </View>
  );
}

function CategoryBar({ pct, color, delay, track }: { pct: number; color: string; delay: number; track: string }) {
  const w = useSharedValue(0);
  useEffect(() => {
    w.value = withTiming(Math.max(3, pct), { duration: 700, easing: Easing.out(Easing.cubic) });
  }, [pct, w]);
  const aStyle = useAnimatedStyle(() => ({ width: `${w.value}%` }));
  return (
    <View style={{ height: 6, borderRadius: 3, backgroundColor: track, overflow: 'hidden' }}>
      <Animated.View style={[{ height: '100%', borderRadius: 3, backgroundColor: color }, aStyle]} />
    </View>
  );
}

/* ================================================================== */
/*  Screen                                                             */
/* ================================================================== */

export default function AnalyticsScreen() {
  const { transactions, categories, profile, theme, isDark, language, t, formatMoney } = useFinance();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const isEn = language === 'en';
  const months = isEn ? MONTHS_EN : MONTHS_ID;

  const [mode, setMode] = useState<PeriodMode>('monthly');
  const [metric, setMetric] = useState<MetricMode>('net');
  const [selCat, setSelCat] = useState<string | null>(null);

  const trackColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)';

  /* ---------- parse sekali ---------- */
  const parsed = useMemo<ParsedTx[]>(() => {
    const out: ParsedTx[] = [];
    for (const tx of transactions) {
      if (tx.type !== 'income' && tx.type !== 'expense') continue;
      out.push({ t: new Date(tx.date).getTime(), inc: tx.type === 'income', amount: tx.amount, cat: tx.categoryId });
    }
    return out;
  }, [transactions]);

  /* ---------- bucket per periode (batas hari/bulan/tahun akurat) ---------- */
  const buckets = useMemo<Bucket[]>(() => {
    const now = new Date();
    const today0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const list: Bucket[] = [];
    const mk = (key: string, label: string, fullLabel: string, s: Date, e: Date): Bucket => ({
      key,
      label,
      fullLabel,
      start: s.getTime(),
      end: e.getTime(),
      income: 0,
      expense: 0,
      net: 0,
    });

    if (mode === 'daily') {
      for (let i = 13; i >= 0; i--) {
        const s = new Date(today0);
        s.setDate(s.getDate() - i);
        const e = new Date(s);
        e.setDate(e.getDate() + 1);
        list.push(
          mk(
            `d${s.getTime()}`,
            `${s.getDate()}/${s.getMonth() + 1}`,
            `${s.getDate()} ${months[s.getMonth()]} ${s.getFullYear()}`,
            s,
            e,
          ),
        );
      }
    } else if (mode === 'weekly') {
      for (let k = 0; k < 8; k++) {
        const e = new Date(today0);
        e.setDate(e.getDate() + 1 - (7 - k) * 7 + 7);
        e.setDate(e.getDate() - 7 * 0);
        const end = new Date(today0);
        end.setDate(end.getDate() + 1 - (7 - 1 - k) * 7);
        const s = new Date(end);
        s.setDate(s.getDate() - 7);
        const last = new Date(end);
        last.setDate(last.getDate() - 1);
        list.push(
          mk(
            `w${k}`,
            `${isEn ? 'W' : 'M'}${k + 1}`,
            `${s.getDate()} ${months[s.getMonth()]} - ${last.getDate()} ${months[last.getMonth()]}`,
            s,
            end,
          ),
        );
      }
    } else if (mode === 'monthly') {
      for (let i = 11; i >= 0; i--) {
        const s = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const e = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
        list.push(mk(`m${s.getTime()}`, months[s.getMonth()], `${months[s.getMonth()]} ${s.getFullYear()}`, s, e));
      }
    } else {
      for (let y = now.getFullYear() - 4; y <= now.getFullYear(); y++) {
        list.push(mk(`y${y}`, String(y), String(y), new Date(y, 0, 1), new Date(y + 1, 0, 1)));
      }
    }

    const first = list[0].start;
    const last = list[list.length - 1].end;
    for (const p of parsed) {
      if (p.t < first || p.t >= last) continue;
      for (const b of list) {
        if (p.t >= b.start && p.t < b.end) {
          if (p.inc) b.income += p.amount;
          else b.expense += p.amount;
          break;
        }
      }
    }
    for (const b of list) b.net = b.income - b.expense;
    return list;
  }, [parsed, mode, months, isEn]);

  /* ---------- ringkasan periode ---------- */
  const summary = useMemo(() => {
    let income = 0;
    let expense = 0;
    let peak = buckets[0];
    let best = buckets[0];
    for (const b of buckets) {
      income += b.income;
      expense += b.expense;
      if (b.expense > peak.expense) peak = b;
      if (b.net > best.net) best = b;
    }
    const net = income - expense;
    return {
      income,
      expense,
      net,
      savingsPct: income > 0 ? Math.round((net / income) * 100) : 0,
      avgExpense: Math.round(expense / buckets.length),
      peak,
      best,
    };
  }, [buckets]);

  const chartColor =
    metric === 'expense' ? palette.danger : metric === 'income' ? theme.accentText : summary.net < 0 ? palette.danger : theme.accentText;

  const unit = isEn
    ? { daily: 'day', weekly: 'week', monthly: 'month', yearly: 'year' }[mode]
    : { daily: 'hari', weekly: 'minggu', monthly: 'bulan', yearly: 'tahun' }[mode];

  /* ---------- kategori (mengikuti periode terpilih) ---------- */
  const catRows = useMemo<CatRow[]>(() => {
    const start = buckets[0].start;
    const end = buckets[buckets.length - 1].end;
    const map = new Map<string, number>();
    let total = 0;
    for (const p of parsed) {
      if (p.inc || p.t < start || p.t >= end) continue;
      const k = p.cat ?? '__none';
      map.set(k, (map.get(k) ?? 0) + p.amount);
      total += p.amount;
    }
    const arr = Array.from(map.entries())
      .map(([id, amount]) => ({ id, amount }))
      .sort((a, b) => b.amount - a.amount);

    const top = arr.slice(0, 5);
    const restAmount = arr.slice(5).reduce((s, x) => s + x.amount, 0);
    const colors = [palette.danger, theme.accentText, theme.lavenderText, palette.info, palette.warning, theme.muted];
    const otherName = isEn ? 'Other' : 'Lainnya';

    const rows: CatRow[] = top.map((x, i) => {
      const cat = categories.find((c) => c.id === x.id);
      return {
        id: x.id,
        name: cat?.name ?? otherName,
        icon: (cat?.icon ?? 'other') as IconKey,
        amount: x.amount,
        pct: total > 0 ? Math.round((x.amount / total) * 100) : 0,
        frac: total > 0 ? x.amount / total : 0,
        color: colors[i % colors.length],
      };
    });
    if (restAmount > 0) {
      rows.push({
        id: '__rest',
        name: otherName,
        icon: 'other' as IconKey,
        amount: restAmount,
        pct: total > 0 ? Math.round((restAmount / total) * 100) : 0,
        frac: total > 0 ? restAmount / total : 0,
        color: colors[5],
      });
    }
    return rows;
  }, [parsed, buckets, categories, theme, isEn]);

  useEffect(() => {
    setSelCat(null);
  }, [mode]);

  const selectedRow = catRows.find((r) => r.id === selCat) ?? null;

  /* ---------- budget bulan ini + proyeksi ---------- */
  const budget = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    let spent = 0;
    for (const p of parsed) {
      if (p.inc) continue;
      const d = new Date(p.t);
      if (d.getFullYear() === y && d.getMonth() === m) spent += p.amount;
    }
    const limit = profile.budgetLimit > 0 ? profile.budgetLimit : 3_000_000;
    const dim = new Date(y, m + 1, 0).getDate();
    const projected = Math.round((spent / Math.max(1, now.getDate())) * dim);
    const pct = Math.round((spent / limit) * 100);
    return { spent, limit, pct, projected, remaining: Math.max(0, limit - spent) };
  }, [parsed, profile.budgetLimit]);

  const budgetColor = budget.pct >= 100 ? palette.danger : budget.pct >= 80 ? palette.warning : theme.accentText;
  const projectedColor = budget.projected > budget.limit ? palette.danger : theme.accentText;
  const budgetLabel = budget.pct >= 100 ? t.overBudget : budget.pct >= 80 ? t.nearBudget : t.safeBudget;

  const enter = (d: number) => FadeInDown.delay(d).springify().damping(18).stiffness(140);

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: theme.bg }}>
      <LinearGradient
        pointerEvents="none"
        colors={[theme.orbPrimary, 'transparent']}
        style={{ position: 'absolute', top: -80, right: -80, width: 280, height: 280, borderRadius: 140 }}
      />
      <LinearGradient
        pointerEvents="none"
        colors={[theme.orbSecondary, 'transparent']}
        style={{ position: 'absolute', top: 460, left: -110, width: 280, height: 280, borderRadius: 140 }}
      />

      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + 14, paddingHorizontal: 20, gap: 20 }}
      >
        {/* HEADER */}
        <Animated.View entering={enter(0)}>
          <Txt w="extrabold" style={{ fontSize: 26, color: theme.text, letterSpacing: -0.5 }}>
            {t.analyticsTitle}
          </Txt>
          <Txt style={{ fontSize: 12.5, color: theme.muted, marginTop: 3 }}>
            {isEn ? 'Drag the chart to inspect any point' : 'Geser grafik untuk melihat detail tiap titik'}
          </Txt>
        </Animated.View>

        {/* CHART */}
        <Animated.View entering={enter(60)}>
          <ChartCard
            buckets={buckets}
            mode={mode}
            metric={metric}
            onMode={setMode}
            onMetric={setMetric}
            color={chartColor}
            isEn={isEn}
          />
        </Animated.View>

        {/* STAT TILES */}
        <Animated.View entering={enter(120)} style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <StatTile
              theme={theme}
              label={t.totalIncome}
              value={summary.income}
              color={theme.accentText}
              Icon={ArrowDownLeft}
              formatter={formatMoney}
            />
            <StatTile
              theme={theme}
              label={t.totalExpense}
              value={summary.expense}
              color={palette.danger}
              Icon={ArrowUpRight}
              formatter={formatMoney}
            />
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <GlassCard radius={22} style={{ flex: 1 }} contentStyle={{ padding: 14 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 10,
                    backgroundColor: `${theme.lavenderText}1A`,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <PiggyBank size={14} color={theme.lavenderText} />
                </View>
                <Txt style={{ fontSize: 11, color: theme.muted, flex: 1 }} numberOfLines={1}>
                  {isEn ? 'Savings rate' : 'Tingkat tabungan'}
                </Txt>
              </View>
              <Txt
                w="extrabold"
                style={{
                  fontSize: 20,
                  marginTop: 8,
                  color: summary.savingsPct >= 0 ? theme.accentText : palette.danger,
                }}
              >
                {summary.savingsPct}%
              </Txt>
              <Txt style={{ fontSize: 10.5, color: theme.muted, marginTop: 2 }}>
                {isEn ? 'of income kept' : 'dari pemasukan'}
              </Txt>
            </GlassCard>
            <StatTile
              theme={theme}
              label={isEn ? `Avg. spend / ${unit}` : `Rata-rata / ${unit}`}
              value={summary.avgExpense}
              color={palette.info}
              Icon={Activity}
              formatter={formatMoney}
            />
          </View>
        </Animated.View>

        {/* TERBOROS & TERBAIK */}
        <Animated.View entering={enter(180)}>
          <GlassCard radius={26} contentStyle={{ padding: 16, flexDirection: 'row', gap: 14 }}>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Flame size={14} color={palette.danger} />
                <Txt style={{ fontSize: 11, color: theme.muted }}>{isEn ? 'Peak spending' : 'Paling boros'}</Txt>
              </View>
              <Txt w="extrabold" style={{ fontSize: 14, color: theme.text, marginTop: 6 }} numberOfLines={1}>
                {summary.peak.expense > 0 ? summary.peak.fullLabel : '-'}
              </Txt>
              <Txt w="bold" style={{ fontSize: 12, color: palette.danger, marginTop: 2 }} numberOfLines={1}>
                {summary.peak.expense > 0 ? `-${formatMoney(summary.peak.expense)}` : ''}
              </Txt>
            </View>
            <View style={{ width: 1, backgroundColor: theme.border }} />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Leaf size={14} color={theme.accentText} />
                <Txt style={{ fontSize: 11, color: theme.muted }}>{isEn ? 'Best period' : 'Periode terbaik'}</Txt>
              </View>
              <Txt w="extrabold" style={{ fontSize: 14, color: theme.text, marginTop: 6 }} numberOfLines={1}>
                {summary.best.net > 0 ? summary.best.fullLabel : '-'}
              </Txt>
              <Txt w="bold" style={{ fontSize: 12, color: theme.accentText, marginTop: 2 }} numberOfLines={1}>
                {summary.best.net > 0 ? `+${formatMoney(summary.best.net)}` : ''}
              </Txt>
            </View>
          </GlassCard>
        </Animated.View>

        {/* BUDGET */}
        <Animated.View entering={enter(240)}>
          <GlassCard radius={28} contentStyle={{ padding: 18 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
              <BudgetRing size={96} stroke={11} pct={Math.min(100, budget.pct)} color={budgetColor} trackColor={trackColor}>
                <Txt w="extrabold" style={{ fontSize: 19, color: theme.text }}>
                  {budget.pct}%
                </Txt>
                <Txt style={{ fontSize: 9, color: theme.muted }}>{isEn ? 'this month' : 'bulan ini'}</Txt>
              </BudgetRing>

              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                  <AlertTriangle size={15} color={budgetColor} />
                  <Txt w="extrabold" style={{ fontSize: 15, color: theme.text }}>
                    {t.budgetHealth}
                  </Txt>
                </View>
                <View
                  style={{
                    alignSelf: 'flex-start',
                    marginTop: 8,
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 999,
                    backgroundColor: `${budgetColor}18`,
                    borderWidth: 1,
                    borderColor: `${budgetColor}45`,
                  }}
                >
                  <Txt w="bold" style={{ fontSize: 11, color: budgetColor }}>
                    {budgetLabel}
                  </Txt>
                </View>
                <Txt style={{ fontSize: 11, color: theme.muted, marginTop: 8 }} numberOfLines={2}>
                  {formatMoney(budget.spent)} / {formatMoney(budget.limit)}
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
                <Txt style={{ fontSize: 11, color: theme.muted }}>{t.remaining}</Txt>
                <Txt w="extrabold" style={{ fontSize: 13, color: theme.text, marginTop: 3 }} numberOfLines={1}>
                  {formatMoney(budget.remaining)}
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
                <Txt style={{ fontSize: 11, color: theme.muted }}>
                  {isEn ? 'Month-end forecast' : 'Proyeksi akhir bulan'}
                </Txt>
                <Txt w="extrabold" style={{ fontSize: 13, color: projectedColor, marginTop: 3 }} numberOfLines={1}>
                  {formatMoney(budget.projected)}
                </Txt>
              </View>
            </View>
          </GlassCard>
        </Animated.View>

        {/* KATEGORI */}
        <Animated.View entering={enter(300)}>
          <SectionTitle
            theme={theme}
            title={t.topExpense}
            subtitle={isEn ? 'Follows the selected period · tap a row to highlight' : 'Mengikuti periode terpilih · tap baris untuk sorot'}
          />
          <GlassCard radius={28} contentStyle={{ padding: 18, gap: 16 }}>
            {catRows.length === 0 ? (
              <Txt style={{ textAlign: 'center', paddingVertical: 16, color: theme.muted }}>{t.noExpenseData}</Txt>
            ) : (
              <>
                <View style={{ alignItems: 'center' }}>
                  <Donut
                    rows={catRows}
                    selectedId={selCat}
                    trackColor={trackColor}
                    theme={theme}
                    centerTop={selectedRow ? selectedRow.name : isEn ? 'Total spent' : 'Total keluar'}
                    centerBottom={
                      selectedRow
                        ? `${selectedRow.pct}% · ${compact(selectedRow.amount, isEn)}`
                        : compact(summary.expense, isEn)
                    }
                  />
                </View>

                <View style={{ gap: 14 }}>
                  {catRows.map((row, i) => {
                    const Icon = ICONS[row.icon] ?? WalletIcon;
                    const active = selCat === row.id;
                    const dim = selCat !== null && !active;
                    return (
                      <PressableScale
                        key={row.id}
                        scaleTo={0.97}
                        onPress={() => setSelCat(active ? null : row.id)}
                        style={{ opacity: dim ? 0.45 : 1 }}
                      >
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                          <View
                            style={{
                              width: 34,
                              height: 34,
                              borderRadius: 12,
                              backgroundColor: `${row.color}1A`,
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <Icon size={16} color={row.color} />
                          </View>
                          <Txt
                            w="semibold"
                            style={{ fontSize: 13.5, color: theme.text, marginLeft: 10, flex: 1 }}
                            numberOfLines={1}
                          >
                            {row.name}
                          </Txt>
                          <Txt w="bold" style={{ fontSize: 13, color: theme.text }}>
                            {formatMoney(row.amount)}
                          </Txt>
                          <Txt style={{ fontSize: 11, color: theme.muted, marginLeft: 8, width: 34, textAlign: 'right' }}>
                            {row.pct}%
                          </Txt>
                        </View>
                        <CategoryBar pct={row.pct} color={row.color} delay={i * 90} track={trackColor} />
                      </PressableScale>
                    );
                  })}
                </View>
              </>
            )}
          </GlassCard>
        </Animated.View>

        <ScreenFooter onScrollTop={() => scrollRef.current?.scrollTo({ y: 0, animated: true })} />
      </ScrollView>
    </GestureHandlerRootView>
  );
}