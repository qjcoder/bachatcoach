import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';

export type TrendPoint = { label: string; income: number; expense: number };

type Props = {
  data: TrendPoint[];
  height?: number;
  incomeColor: string;
  expenseColor: string;
  labelColor: string;
  /** Highlights the last (current) month. */
  highlightLast?: boolean;
};

/**
 * Paired income / expense bars per month. Pure Views — no measuring, RTL-safe,
 * and cheap enough to sit inside a hero card.
 */
export function TrendChart({
  data,
  height = 72,
  incomeColor,
  expenseColor,
  labelColor,
  highlightLast = true,
}: Props) {
  const max = Math.max(1, ...data.flatMap((d) => [d.income, d.expense]));
  const barArea = height - 16;
  const h = (v: number) => (v <= 0 ? 3 : Math.max(5, (v / max) * barArea));

  return (
    <View style={[styles.row, { height }]}>
      {data.map((d, i) => {
        const dim = highlightLast && i !== data.length - 1;
        return (
          <View key={`${d.label}-${i}`} style={styles.col}>
            <View style={[styles.bars, { height: barArea, opacity: dim ? 0.55 : 1 }]}>
              <View style={[styles.bar, { height: h(d.income), backgroundColor: incomeColor }]} />
              <View style={[styles.bar, { height: h(d.expense), backgroundColor: expenseColor }]} />
            </View>
            <AppText variant="caption" color={labelColor} style={styles.label}>
              {d.label}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  col: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 3 },
  bar: { width: 7, borderRadius: 4 },
  label: { marginTop: 4, fontSize: 10 },
});
