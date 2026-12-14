import { type ReactNode } from 'react';
import { View, StyleSheet, Pressable, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/AppText';
import { RTLRow } from '@/components/RTLRow';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { useDirection } from '@/hooks/useDirection';
import { Brand, Radius, Shadow, Spacing, TxnKind } from '@/constants/theme';

type CardVariant = 'default' | 'elevated' | 'soft' | 'outline';

type CardProps = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  variant?: CardVariant;
  accentColor?: string;
};

export function Card({ children, style, variant = 'default', accentColor }: CardProps) {
  const scheme = useColorScheme() ?? 'light';
  const colors = Colors[scheme];
  const { accentBorder } = useDirection();

  return (
    <View
      style={[
        styles.card,
        variant === 'elevated' && styles.elevated,
        variant === 'soft' && styles.soft,
        variant === 'outline' && styles.outline,
        {
          backgroundColor: colors.card,
          borderColor: variant === 'outline' ? colors.border : scheme === 'dark' ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.05)',
        },
        accentColor ? accentBorder(accentColor) : null,
        style,
      ]}>
      {children}
    </View>
  );
}

type CardHeaderProps = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  iconColor?: string;
  titleColor?: string;
};

export function CardHeader({ icon, title, iconColor = Brand.primary, titleColor }: CardHeaderProps) {
  const { headingBlock } = useDirection();

  return (
    <RTLRow style={styles.cardHeader} gap={12}>
      <View style={[styles.cardHeaderIcon, { backgroundColor: `${iconColor}14` }]}>
        <Ionicons name={icon} size={18} color={iconColor} />
      </View>
      <View style={styles.cardHeaderTitle}>
        <AppText variant="h3" color={titleColor} style={headingBlock}>
          {title}
        </AppText>
      </View>
    </RTLRow>
  );
}

type StatCardProps = {
  label: string;
  value: string;
  accent?: string;
  iconName?: keyof typeof Ionicons.glyphMap;
  /** Tighter padding for dense dashboards */
  compact?: boolean;
};

export function StatCard({ label, value, accent, iconName, compact }: StatCardProps) {
  const scheme = useColorScheme() ?? 'light';
  const dark = scheme === 'dark';
  const colors = Colors[scheme];
  const tint = accent || Brand.primary;
  const { headingBlock, alignStart, isRTL } = useDirection();

  return (
    <View
      style={[
        styles.statCard,
        compact && styles.statCardCompact,
        {
          backgroundColor: colors.card,
          borderColor: dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
          alignItems: alignStart,
          direction: isRTL ? 'rtl' : 'ltr',
        },
      ]}>
      {iconName ? (
        <View
          style={[
            styles.statIconWrap,
            compact && styles.statIconWrapCompact,
            { backgroundColor: colors.field },
          ]}>
          <Ionicons name={iconName} size={compact ? 15 : 18} color={tint} />
        </View>
      ) : null}
      <View style={[styles.statTextCol, { alignItems: alignStart, alignSelf: 'stretch' }]}>
        <AppText
          variant="overline"
          color={colors.muted}
          numberOfLines={2}
          style={[styles.statLabel, compact && styles.statLabelCompact, headingBlock]}>
          {label}
        </AppText>
        <AppText
          variant={compact ? 'bodySemibold' : 'amountSm'}
          color={tint}
          numberOfLines={1}
          adjustsFontSizeToFit
          style={headingBlock}>
          {value}
        </AppText>
      </View>
    </View>
  );
}

type HeroSavingsCardProps = {
  label: string;
  amount: string;
  rate: number;
  rateLabel: string;
  delta?: { value: string; positive: boolean } | null;
  compact?: boolean;
};

export function HeroSavingsCard({ label, amount, rate, rateLabel, delta, compact }: HeroSavingsCardProps) {
  const { textBlock, contentAlign } = useDirection();
  const scheme = useColorScheme() ?? 'light';
  const dark = scheme === 'dark';
  const colors = Colors[scheme];

  return (
    <View
      style={[
        styles.hero,
        compact && styles.heroCompact,
        {
          backgroundColor: colors.card,
          borderColor: dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
        },
      ]}>
      <RTLRow style={styles.heroContent} gap={12}>
        <View style={[styles.heroLeft, contentAlign]}>
          <AppText variant="label" color={colors.muted} style={[styles.heroLabel, textBlock]}>
            {label}
          </AppText>
          <AppText
            variant={compact ? 'amountMd' : 'amount'}
            color={colors.text}
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[styles.heroAmount, textBlock]}>
            {amount}
          </AppText>
        </View>
        <View style={[styles.rateBadge, compact && styles.rateBadgeCompact, { backgroundColor: colors.field }]}>
          <AppText variant={compact ? 'h3' : 'h2'} color={colors.text}>
            {rate}%
          </AppText>
          <AppText variant="caption" color={colors.muted} align="center" style={styles.rateLabel}>
            {rateLabel}
          </AppText>
        </View>
      </RTLRow>
      {delta ? (
        <RTLRow style={[styles.deltaRow, compact && styles.deltaRowCompact]} gap={8}>
          <View style={[styles.deltaChip, { backgroundColor: colors.field }]}>
            <Ionicons
              name={delta.positive ? 'trending-up' : 'trending-down'}
              size={14}
              color={delta.positive ? TxnKind.income : TxnKind.expense}
            />
            <AppText
              variant="caption"
              color={delta.positive ? TxnKind.income : TxnKind.expense}
              style={styles.deltaText}>
              {delta.value}
            </AppText>
          </View>
        </RTLRow>
      ) : null}
    </View>
  );
}

type ListCardProps = {
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  iconBg: string;
  title: string;
  subtitle?: string;
  meta?: string;
  trailing: ReactNode;
  onPress?: () => void;
  onEdit?: () => void;
  editLabel?: string;
};

export function ListCard({
  icon,
  iconColor,
  iconBg,
  title,
  subtitle,
  meta,
  trailing,
  onPress,
  onEdit,
  editLabel,
}: ListCardProps) {
  const colors = Colors[useColorScheme() ?? 'light'];
  const { textBlock, contentAlign, alignStart } = useDirection();

  const body = (
    <RTLRow style={[styles.listCard, onEdit && styles.listCardWithEdit, { backgroundColor: colors.card }]} gap={14}>
      <View style={[styles.listIcon, { backgroundColor: iconBg }]}>
        <Ionicons name={icon} size={22} color={iconColor} />
      </View>
      <View style={[styles.listBody, contentAlign]}>
        <AppText variant="bodySemibold" color={colors.text} numberOfLines={2} style={textBlock}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="bodySmall" color={colors.muted} numberOfLines={2} style={[styles.listSubtitle, textBlock, styles.phoneLtr]}>
            {subtitle}
          </AppText>
        ) : null}
        {meta ? (
          <AppText variant="caption" color={colors.muted} style={[styles.listMeta, textBlock]}>
            {meta}
          </AppText>
        ) : null}
      </View>
      <View style={[styles.listTrailing, { alignItems: alignStart }]}>{trailing}</View>
    </RTLRow>
  );

  return (
    <View>
      {onEdit ? (
        <Pressable
          onPress={onEdit}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={editLabel}
          style={[styles.editBtn, { backgroundColor: colors.field, borderColor: colors.border }]}>
          <Ionicons name="pencil" size={14} color={colors.muted} />
        </Pressable>
      ) : null}
      {onPress ? (
        <Pressable onPress={onPress} accessibilityRole="button">
          {body}
        </Pressable>
      ) : (
        body
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    padding: Spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  // No overflow:hidden on shadowed cards — iOS clips the shadow otherwise.
  elevated: { ...Shadow.elevated },
  soft: { ...Shadow.card },
  outline: { borderWidth: 1, ...Shadow.card },
  cardHeader: {
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  cardHeaderIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHeaderTitle: { flex: 1, minWidth: 0 },
  statCard: {
    flex: 1,
    minWidth: '45%',
    padding: 14,
    alignSelf: 'stretch',
    borderRadius: 20,
    ...Shadow.card,
    borderWidth: StyleSheet.hairlineWidth,
  },
  statCardCompact: { minWidth: 0, paddingVertical: 12, paddingHorizontal: 11 },
  statTextCol: { width: '100%' },
  statIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  statIconWrapCompact: {
    width: 30,
    height: 30,
    borderRadius: 10,
    marginBottom: 8,
  },
  statLabel: { marginBottom: 4, letterSpacing: 0.4 },
  statLabelCompact: { marginBottom: 3, fontSize: 10 },
  hero: {
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
  },
  heroCompact: {
    paddingVertical: 18,
    paddingHorizontal: 16,
    marginBottom: 12,
    borderRadius: Radius.lg,
  },
  heroContent: {
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 16,
  },
  heroLeft: { flex: 1, minWidth: 0 },
  heroLabel: { marginBottom: 6 },
  heroAmount: { marginTop: 2 },
  rateBadge: {
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    alignItems: 'center',
    minWidth: 72,
  },
  rateBadgeCompact: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    minWidth: 64,
  },
  rateLabel: { marginTop: 4 },
  deltaRow: {
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
  },
  deltaRowCompact: { marginTop: 10 },
  deltaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  deltaText: { flexShrink: 1 },
  listCard: {
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: Radius.lg,
    marginBottom: 10,
    ...Shadow.card,
  },
  listCardWithEdit: {
    paddingTop: 28,
  },
  editBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    zIndex: 2,
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listBody: { flex: 1, minWidth: 0, justifyContent: 'center' },
  listSubtitle: { marginTop: 3 },
  phoneLtr: { writingDirection: 'ltr', textAlign: 'left' },
  listMeta: { marginTop: 4 },
  listTrailing: { justifyContent: 'center' },
});
