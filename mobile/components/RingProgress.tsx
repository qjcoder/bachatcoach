import { View, StyleSheet } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Stop } from 'react-native-svg';
import { AppText } from '@/components/AppText';
import { useSweep } from '@/hooks/useSweep';

type RingProgressProps = {
  size: number;
  progress: number;
  strokeWidth?: number;
  color?: string;
  /** Optional gradient end colour for a richer arc. */
  colorEnd?: string;
  trackColor?: string;
  label: string;
  subLabel: string;
  labelColor?: string;
  subLabelColor?: string;
};

export function RingProgress({
  size,
  progress,
  strokeWidth = 9,
  color = '#34D399',
  colorEnd,
  trackColor = 'rgba(255,255,255,0.15)',
  label,
  subLabel,
  labelColor = '#FFFFFF',
  subLabelColor = 'rgba(255,255,255,0.72)',
}: RingProgressProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, progress));
  const sweep = useSweep(clamped);
  const length = (clamped / 100) * circumference * sweep;
  const gradId = `ring-${size}-${color.replace('#', '')}`;
  const innerPad = strokeWidth + 6;
  const textMaxWidth = size - innerPad * 2;

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Defs>
          <LinearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={color} />
            <Stop offset="1" stopColor={colorEnd ?? color} />
          </LinearGradient>
        </Defs>
        <G rotation={-90} originX={size / 2} originY={size / 2}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={trackColor}
            strokeWidth={strokeWidth}
            fill="none"
          />
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={`url(#${gradId})`}
            strokeWidth={strokeWidth}
            fill="none"
            strokeDasharray={`${length} ${circumference - length}`}
            strokeLinecap="round"
          />
        </G>
      </Svg>
      <View style={styles.center} pointerEvents="none">
        <AppText
          variant="h3"
          color={labelColor}
          align="center"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          style={[styles.value, { maxWidth: textMaxWidth }]}>
          {label}
        </AppText>
        <AppText
          variant="caption"
          color={subLabelColor}
          align="center"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.65}
          style={[styles.sub, { maxWidth: textMaxWidth }]}>
          {subLabel}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  value: {
    fontWeight: '700',
    letterSpacing: -0.3,
    lineHeight: 22,
  },
  sub: {
    marginTop: 1,
    fontSize: 9,
    lineHeight: 11,
    fontWeight: '600',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
});
