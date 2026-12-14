import { View, Pressable, StyleSheet } from 'react-native';
import { AppText } from '@/components/AppText';
import { useColors } from '@/components/useColorScheme';
import { Brand, Radius } from '@/constants/theme';

type SegmentedTabsProps<T extends string> = {
  tabs: { key: T; label: string }[];
  active: T;
  onChange: (key: T) => void;
  /** Active pill color — defaults to brand primary (income green) */
  accentColor?: string;
  /** Track / inactive background */
  trackColor?: string;
  /** Label color on the active pill — defaults to white. */
  activeTextColor?: string;
  /** Label color on inactive pills — defaults to the muted theme color. */
  inactiveTextColor?: string;
};

export function SegmentedTabs<T extends string>({
  tabs,
  active,
  onChange,
  accentColor = Brand.primary,
  trackColor,
  activeTextColor = '#FFFFFF',
  inactiveTextColor,
}: SegmentedTabsProps<T>) {
  const colors = useColors();

  return (
    <View style={[styles.wrap, { backgroundColor: trackColor ?? colors.field }]}>
      {tabs.map((tab) => {
        const isActive = tab.key === active;
        return (
          <Pressable
            key={tab.key}
            onPress={() => onChange(tab.key)}
            style={[
              styles.tab,
              isActive && {
                backgroundColor: accentColor,
                shadowColor: '#000000',
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.12,
                shadowRadius: 3,
                elevation: 1,
              },
            ]}>
            <AppText
              variant="bodySmallBold"
              color={isActive ? activeTextColor : inactiveTextColor ?? colors.muted}
              align="center"
              numberOfLines={2}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
              style={styles.tabLabel}>
              {tab.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    borderRadius: Radius.md,
    padding: 4,
    gap: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  tabLabel: { width: '100%' },
});
