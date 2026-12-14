import { View, StyleSheet, Text } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { AppText } from '@/components/AppText';
import { usePageChrome } from '@/hooks/usePageChrome';
import { useSweep } from '@/hooks/useSweep';

export type DonutSlice = {
  value: number;
  color: string;
};

type DonutChartProps = {
  size: number;
  strokeWidth?: number;
  slices: DonutSlice[];
  centerLabel?: string;
  centerSubLabel?: string;
  trackColor?: string;
};

export function DonutChart({
  size,
  strokeWidth = 10,
  slices,
  centerLabel,
  centerSubLabel,
  trackColor,
}: DonutChartProps) {
  const { text, muted, chartEmpty } = usePageChrome();
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const total = slices.reduce((sum, s) => sum + Math.max(0, s.value), 0) || 1;
  const hole = Math.max(40, size - strokeWidth * 2 - 8);
  const sweep = useSweep(slices.length + total);
  const visible = slices.filter((sl) => sl.value > 0).length;
  const gap = visible > 1 ? strokeWidth * 0.35 + 2 : 0;
  let offset = 0;

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <G rotation={-90} originX={size / 2} originY={size / 2}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={trackColor ?? chartEmpty}
            strokeWidth={strokeWidth}
            fill="none"
          />
          {slices.map((slice, index) => {
            const portion = Math.max(0, slice.value) / total;
            const full = circumference * portion;
            const start = circumference * offset;
            offset += portion;
            if (portion <= 0) return null;
            // Round-capped arcs with a small gap read as a premium segmented ring.
            const rounded = visible > 1;
            const inset = rounded ? gap + strokeWidth : 0;
            const arc = Math.max(0.01, (full - inset) * sweep);
            return (
              <Circle
                key={`${slice.color}-${index}`}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke={slice.color}
                strokeWidth={strokeWidth}
                fill="none"
                strokeDasharray={`${arc} ${circumference - arc}`}
                strokeDashoffset={-(start + inset / 2)}
                strokeLinecap={rounded ? 'round' : 'butt'}
              />
            );
          })}
        </G>
      </Svg>
      {(centerLabel || centerSubLabel) && (
        <View style={styles.center} pointerEvents="none">
          <View style={[styles.centerInner, { maxWidth: hole }]}>
            {centerSubLabel ? (
              <AppText variant="caption" color={muted} align="center" numberOfLines={1}>
                {centerSubLabel}
              </AppText>
            ) : null}
            {centerLabel ? (
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.55}
                style={[styles.centerAmount, { maxWidth: hole, color: text }]}>
                {centerLabel}
              </Text>
            ) : null}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerInner: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  centerAmount: {
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: -0.2,
  },
});
