import { useMemo, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { AppText } from '@/components/AppText';
import { useSweep } from '@/hooks/useSweep';

type Pt = { x: number; y: number };

/** Catmull-Rom → cubic Bézier: a smooth curve through every point, no overshoot spikes. */
function smoothPath(pts: Pt[]): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const t = 0.18;
    const c1x = p1.x + (p2.x - p0.x) * t;
    const c1y = p1.y + (p2.y - p0.y) * t;
    const c2x = p2.x - (p3.x - p1.x) * t;
    const c2y = p2.y - (p3.y - p1.y) * t;
    // Clamp control points vertically so the curve never dips below/above its neighbours.
    const lo = Math.min(p1.y, p2.y);
    const hi = Math.max(p1.y, p2.y);
    const cy1 = Math.max(lo, Math.min(hi, c1y));
    const cy2 = Math.max(lo, Math.min(hi, c2y));
    d += ` C ${c1x} ${cy1}, ${c2x} ${cy2}, ${p2.x} ${p2.y}`;
  }
  return d;
}

function project(
  data: number[],
  w: number,
  h: number,
  padX: number,
  padTop: number,
  padBottom: number,
  sweep: number
): Pt[] {
  if (data.length === 0 || w <= 0) return [];
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const innerH = h - padTop - padBottom;
  const base = h - padBottom;
  const step = data.length > 1 ? (w - padX * 2) / (data.length - 1) : 0;
  return data.map((v, i) => {
    const target = padTop + (1 - (v - min) / span) * innerH;
    return { x: padX + i * step, y: base + (target - base) * sweep };
  });
}

type AreaChartProps = {
  data: number[];
  labels?: string[];
  height?: number;
  color: string;
  labelColor: string;
  gridColor?: string;
};

/** Hero-style smooth area chart with a glowing end marker. */
export function AreaChart({ data, labels, height = 120, color, labelColor, gridColor }: AreaChartProps) {
  const [w, setW] = useState(0);
  const sweep = useSweep(data.join(','), 800);
  const labelH = labels?.length ? 20 : 0;
  const pts = useMemo(() => project(data, w, height, 16, 16, labelH + 8, sweep), [data, w, height, labelH, sweep]);
  const line = smoothPath(pts);
  const area = pts.length > 1 ? `${line} L ${pts[pts.length - 1].x} ${height - labelH} L ${pts[0].x} ${height - labelH} Z` : '';
  const last = pts[pts.length - 1];
  const id = `area-${color.replace('#', '')}-${height}`;

  const onLayout = (e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width);

  return (
    <View onLayout={onLayout} style={{ height }}>
      {w > 0 ? (
        <Svg width={w} height={height}>
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={color} stopOpacity={0.38} />
              <Stop offset="1" stopColor={color} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          {gridColor
            ? [0.33, 0.66].map((f) => (
                <Path
                  key={f}
                  d={`M 0 ${14 + (height - labelH - 22) * f} L ${w} ${14 + (height - labelH - 22) * f}`}
                  stroke={gridColor}
                  strokeWidth={1}
                  strokeDasharray="3 5"
                />
              ))
            : null}
          {area ? <Path d={area} fill={`url(#${id})`} /> : null}
          {line ? (
            <Path d={line} stroke={color} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          ) : null}
          {last ? (
            <>
              <Circle cx={last.x} cy={last.y} r={11} fill={color} opacity={0.22} />
              <Circle cx={last.x} cy={last.y} r={5.5} fill="#FFFFFF" stroke={color} strokeWidth={2.5} />
            </>
          ) : null}
        </Svg>
      ) : null}
      {labels?.length ? (
        <View style={styles.labels} pointerEvents="none">
          {labels.map((l, i) => (
            <AppText
              key={`${l}-${i}`}
              variant="caption"
              color={labelColor}
              style={[styles.label, i === labels.length - 1 && { opacity: 1, fontWeight: '700' }]}>
              {l}
            </AppText>
          ))}
        </View>
      ) : null}
    </View>
  );
}

type SparklineProps = {
  data: number[];
  color: string;
  height?: number;
};

/** Tiny trend line for stat tiles. */
export function Sparkline({ data, color, height = 30 }: SparklineProps) {
  const [w, setW] = useState(0);
  const sweep = useSweep(data.join(','), 700);
  const pts = useMemo(() => project(data, w, height, 2, 3, 3, sweep), [data, w, height, sweep]);
  const line = smoothPath(pts);
  const area = pts.length > 1 ? `${line} L ${pts[pts.length - 1].x} ${height} L ${pts[0].x} ${height} Z` : '';
  const id = `spark-${color.replace('#', '')}`;

  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height }}>
      {w > 0 && pts.length > 1 ? (
        <Svg width={w} height={height}>
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={color} stopOpacity={0.28} />
              <Stop offset="1" stopColor={color} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path d={area} fill={`url(#${id})`} />
          <Path d={line} stroke={color} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <Circle cx={pts[pts.length - 1].x} cy={pts[pts.length - 1].y} r={2.8} fill={color} />
        </Svg>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  labels: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  label: { fontSize: 11, opacity: 0.7 },
});
