import React from 'react';
import { Pressable, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { fonts, palette } from '@/constants/theme';
import { useFinance } from '@/context/FinanceContext';
import { formatCompact } from '@/utils/formatCurrency';
import Txt from './Txt';

export interface ChartSeries {
  key: string;
  color: string;
  data: number[];
}

interface Props {
  series: ChartSeries[];
  labels: string[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  width: number;
  height?: number;
}

const PAD_TOP = 46;
const PAD_BOTTOM = 10;
const TOOLTIP_W = 92;
const TOOLTIP_H = 30;

interface Pt {
  x: number;
  y: number;
}

/** Kurva bezier halus: tangen horizontal di tiap titik. */
function smoothPath(points: Pt[]): string {
  if (points.length === 0) return '';
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p = points[i];
    const n = points[i + 1];
    const cx = (p.x + n.x) / 2;
    d += ` C ${cx} ${p.y}, ${cx} ${n.y}, ${n.x} ${n.y}`;
  }
  return d;
}

export default function LineChart({
  series,
  labels,
  selectedIndex,
  onSelect,
  width,
  height = 230,
}: Props) {
  const { theme } = useFinance();
  const n = labels.length;
  const colW = width / n;
  const plotH = height - PAD_TOP - PAD_BOTTOM;
  const maxValue = Math.max(1, ...series.flatMap((s) => s.data)) * 1.1;

  const xAt = (i: number) => colW * (i + 0.5);
  const yAt = (v: number) => PAD_TOP + (1 - v / maxValue) * plotH;

  const built = series.map((s) => {
    const core = s.data.map((v, i) => ({ x: xAt(i), y: yAt(v) }));
    // Perpanjang garis sampai tepi kiri-kanan layar.
    const pts: Pt[] = [{ x: 0, y: core[0].y }, ...core, { x: width, y: core[core.length - 1].y }];
    const line = smoothPath(pts);
    const area = `${line} L ${width} ${height - PAD_BOTTOM} L 0 ${height - PAD_BOTTOM} Z`;
    return { ...s, line, area, core };
  });

  const primary = built[0];
  const selX = xAt(selectedIndex);
  const selY = primary.core[selectedIndex].y;
  const tipX = Math.min(Math.max(selX - TOOLTIP_W / 2, 4), width - TOOLTIP_W - 4);
  const tipY = Math.max(selY - TOOLTIP_H - 14, 4);

  return (
    <View style={{ width }}>
      <View style={{ width, height }}>
        <Svg width={width} height={height}>
          <Defs>
            {built.map((s) => (
              <LinearGradient key={s.key} id={`fill-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={s.color} stopOpacity={0.28} />
                <Stop offset="1" stopColor={s.color} stopOpacity={0} />
              </LinearGradient>
            ))}
            <LinearGradient id="band" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={primary.color} stopOpacity={0.22} />
              <Stop offset="1" stopColor={primary.color} stopOpacity={0} />
            </LinearGradient>
          </Defs>

          <Rect
            x={colW * selectedIndex}
            y={selY}
            width={colW}
            height={height - PAD_BOTTOM - selY}
            fill="url(#band)"
          />

          {built.map((s) => (
            <React.Fragment key={s.key}>
              <Path d={s.area} fill={`url(#fill-${s.key})`} />
              <Path
                d={s.line}
                stroke={s.color}
                strokeWidth={2.5}
                fill="none"
                strokeLinecap="round"
              />
            </React.Fragment>
          ))}

          <Circle cx={selX} cy={selY} r={9} fill={primary.color} fillOpacity={0.3} />
          <Circle cx={selX} cy={selY} r={5} fill={theme.bg} stroke={primary.color} strokeWidth={3} />

          <Rect
            x={tipX}
            y={tipY}
            width={TOOLTIP_W}
            height={TOOLTIP_H}
            rx={15}
            fill={primary.color}
          />
          <SvgText
            x={tipX + TOOLTIP_W / 2}
            y={tipY + 20}
            fontSize={13}
            fontFamily={fonts.bold}
            fill={palette.onAccent}
            textAnchor="middle"
          >
            {formatCompact(primary.data[selectedIndex])}
          </SvgText>
        </Svg>

        {/* Area sentuh per bulan */}
        <View style={{ position: 'absolute', left: 0, top: 0, width, height, flexDirection: 'row' }}>
          {labels.map((label, i) => (
            <Pressable
              key={label + i}
              style={{ width: colW, height }}
              onPress={() => onSelect(i)}
              accessibilityLabel={`Pilih bulan ${label}`}
            />
          ))}
        </View>
      </View>

      <View style={{ flexDirection: 'row', width, marginTop: 6 }}>
        {labels.map((label, i) => {
          const active = i === selectedIndex;
          return (
            <Pressable key={label + i} style={{ width: colW, alignItems: 'center' }} onPress={() => onSelect(i)}>
              <Txt w={active ? 'bold' : 'medium'} tone={active ? 'lime' : 'muted'} className="text-[13px]">
                {label}
              </Txt>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
