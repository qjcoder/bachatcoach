import { useCallback, useEffect, useMemo, useState } from 'react';
import { tabBarInset } from '@/lib/tabBar';
import { View, StyleSheet, RefreshControl, Pressable, Dimensions } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import api, { peekApiCache, subscribeApiCacheKey } from '@/lib/api';
import { useFormatPKR, formatAmount } from '@/lib/format';
import { getCurrency } from '@/constants/currencies';
import { useAuth } from '@/context/AuthContext';
import { useUserDisplayName } from '@/hooks/useUserDisplayName';
import { usePageChrome } from '@/hooks/usePageChrome';
import { AppText } from '@/components/AppText';
import { DirectionScrollView } from '@/components/DirectionScrollView';
import { RTLRow } from '@/components/RTLRow';
import { DonutChart } from '@/components/DonutChart';
import { AreaChart, Sparkline } from '@/components/LineCharts';
import { UserAvatar } from '@/components/UserAvatar';
import { BrandLogo } from '@/components/BrandLogo';
import { SegmentedTabs } from '@/components/SegmentedTabs';
import { getCategoryLabel, isOtherCategory } from '@/lib/category';
import { useCustomCategories } from '@/hooks/useCustomCategories';
import { Radius, Spacing, TxnKind, TxnKindSoft, categoryTint, InkGradient4 } from '@/constants/theme';
import { Shadow } from '@/constants/theme';
import { LinearGradient } from 'expo-linear-gradient';
type TrendPoint = { label: string; income: number; expense: number };
import { resolveMoneyKind, moneyKindColor } from '@/lib/txnKind';
import { currentMonthSummaryParams, deviceTimeZone } from '@/lib/transactionPeriod';

type HomeScope = 'all' | 'month';

function summaryParams(lang: string, scope: HomeScope) {
  if (scope === 'all') return { lang, scope: 'all' as const, splitCustom: 1 };
  return { lang, ...currentMonthSummaryParams(), splitCustom: 1 };
}

const SCREEN_W = Dimensions.get('window').width;

/** Valid Ionicons glyph for a stored icon name, else undefined. */
function iconFor(name?: string): keyof typeof Ionicons.glyphMap | undefined {
  return name && name in Ionicons.glyphMap ? (name as keyof typeof Ionicons.glyphMap) : undefined;
}

const CATEGORY_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  food: 'restaurant-outline',
  transport: 'car-outline',
  bills: 'flash-outline',
  rent: 'home-outline',
  shopping: 'bag-outline',
  health: 'medkit-outline',
  entertainment: 'game-controller-outline',
  education: 'school-outline',
  subscriptions: 'card-outline',
  personal: 'person-outline',
  other: 'ellipse-outline',
  salary: 'cash-outline',
  freelance: 'laptop-outline',
  gift: 'gift-outline',
  investment: 'trending-up-outline',
  other_income: 'add-circle-outline',
};

type RecentTxn = {
  _id: string;
  type: 'expense' | 'income' | 'savings';
  amount: number;
  currency?: string;
  category?: string;
  customCategory?: string;
  note?: string;
  date: string;
};

type DashboardSummary = {
  income: number;
  expenses: number;
  toSavings?: number;
  saved: number;
  savingsRate: number;
  vsLastMonth: {
    saved: number;
    income?: number;
    expenses?: number;
    incomePct?: number;
    expensesPct?: number;
    savedPct?: number;
  };
  loans: { totalLent: number; totalBorrowed: number; lentCount?: number };
  motivation: { tip: string; source?: string };
  categoryBreakdown?: Array<{ _id: string; customCategory?: string; total: number }>;
  recentTransactions?: RecentTxn[];
  goals?: Array<{ _id: string }>;
  suggestions?: Array<{
    id: string;
    kind: 'salary' | 'recurring';
    title: string;
    subtitle?: string;
    type: 'expense' | 'income' | 'savings';
    category?: string;
    customCategory?: string;
    amount?: number | null;
    note?: string;
    paymentMethod?: string;
  }>;
};

function initialsFromName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
  return (name.slice(0, 2) || '?').toUpperCase();
}

function formatShortDate(iso: string, lang: string) {
  try {
    return new Date(iso).toLocaleDateString(lang.startsWith('ur') ? 'ur-PK' : 'en-GB', {
      day: 'numeric',
      month: 'short',
    });
  } catch {
    return '';
  }
}

function formatTodayBadge(lang: string) {
  try {
    // Fixed en-GB pattern so iOS/Android don't differ (Sep vs Sept)
    const locale = lang.startsWith('ur') ? 'ur-PK' : 'en-GB';
    const d = new Date();
    const weekday = d.toLocaleDateString(locale, { weekday: 'short' });
    const day = d.toLocaleDateString(locale, { day: 'numeric' });
    const month = d.toLocaleDateString('en-US', { month: 'short' });
    const year = d.toLocaleDateString(locale, { year: 'numeric' });
    return `${weekday}, ${day} ${month} ${year}`;
  } catch {
    return '';
  }
}

function MetricTile({
  label,
  value,
  meta,
  icon,
  tint,
  ratio,
  series,
}: {
  label: string;
  value: string;
  meta: string;
  icon: keyof typeof Ionicons.glyphMap;
  tint: string;
  /** 0..1 share shown as a thin bar when there is no series. */
  ratio?: number;
  /** Monthly trend drawn as a sparkline. */
  series?: number[];
}) {
  const { card, border, text, muted, field } = usePageChrome();
  const hasVisual = (series && series.length > 1) || ratio != null;
  // Tiles without a chart show their note under the value so the label never truncates.
  const footnote = !hasVisual && meta && meta !== '—';
  return (
    <View style={[styles.metricTile, Shadow.card, { backgroundColor: card, borderColor: border }]}>
      <RTLRow style={styles.metricHead} gap={8}>
        <View style={[styles.metricIcon, { backgroundColor: tint }]}>
          <Ionicons name={icon} size={15} color="#FFFFFF" />
        </View>
        <AppText variant="caption" color={muted} numberOfLines={1} style={styles.metricLabel}>
          {label}
        </AppText>
        {meta && meta !== '—' && (hasVisual || !footnote) ? (
          <View style={[styles.metricBadge, { backgroundColor: `${tint}1F` }]}>
            <AppText variant="captionBold" color={tint} numberOfLines={1}>
              {meta}
            </AppText>
          </View>
        ) : null}
      </RTLRow>
      <AppText
        variant="amountSm"
        color={text}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
        style={styles.metricValue}>
        {value}
      </AppText>
      {series && series.length > 1 ? (
        <Sparkline data={series} color={tint} height={30} />
      ) : ratio != null ? (
        <View style={[styles.ratioTrack, { backgroundColor: field }]}>
          <View
            style={[
              styles.ratioFill,
              { backgroundColor: tint, width: `${Math.round(Math.max(0, Math.min(1, ratio)) * 100)}%` },
            ]}
          />
        </View>
      ) : footnote ? (
        <AppText variant="caption" color={muted} numberOfLines={1} style={styles.metricFootnote}>
          {meta}
        </AppText>
      ) : (
        <View style={styles.ratioSpacer} />
      )}
    </View>
  );
}

export default function HomeScreen() {
  const { t, i18n } = useTranslation();
  const displayName = useUserDisplayName();
  const { user } = useAuth();
  const formatPKR = useFormatPKR();
  const { find: findCustom } = useCustomCategories();
  const currency = getCurrency(user?.currency || 'PKR');
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { bg, card, border, text, muted, well, chartEmpty, field } = usePageChrome();
  const [scope, setScope] = useState<HomeScope>('all');
  const [summary, setSummary] = useState<DashboardSummary | null>(() =>
    peekApiCache<DashboardSummary>('/dashboard/summary', summaryParams(i18n.language, 'all'))
  );
  const [refreshing, setRefreshing] = useState(false);
  const reportParams = useMemo(
    () => ({ year: new Date().getFullYear(), tz: deviceTimeZone() }),
    []
  );
  const [report, setReport] = useState<{ months: { month: number; income: number; expenses: number }[] } | null>(
    () => peekApiCache('/dashboard/monthly-report', reportParams)
  );

  const load = useCallback(
    async (fresh = false, nextScope: HomeScope = scope) => {
      const { data } = await api.get('/dashboard/summary', {
        params: summaryParams(i18n.language, nextScope),
        headers: fresh ? { 'X-Bypass-Cache': '1' } : undefined,
      });
      setSummary(data);
      api
        .get('/dashboard/monthly-report', {
          params: reportParams,
          headers: fresh ? { 'X-Bypass-Cache': '1' } : undefined,
        })
        .then((res) => setReport(res.data))
        .catch(() => {});
    },
    [i18n.language, scope, reportParams]
  );

  useFocusEffect(
    useCallback(() => {
      load().catch(() => {});
    }, [load])
  );

  useEffect(() => {
    const params = summaryParams(i18n.language, scope);
    return subscribeApiCacheKey('/dashboard/summary', params, (next) => {
      if (next && typeof next === 'object') setSummary(next as DashboardSummary);
    });
  }, [i18n.language, scope]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await load(true);
    } finally {
      setRefreshing(false);
    }
  };

  const onScopeChange = (next: HomeScope) => {
    setScope(next);
    load(false, next).catch(() => {});
  };

  const isOverall = scope === 'all';
  const saved = summary?.saved ?? 0;
  const savedPct = summary?.vsLastMonth?.savedPct ?? 0;
  const incomePct = summary?.vsLastMonth?.incomePct ?? 0;
  const expensesPct = summary?.vsLastMonth?.expensesPct ?? 0;
  const initials = initialsFromName(displayName || user?.name || 'U');
  const scopeTabs = [
    { key: 'all' as const, label: t('dashboard.scopeOverall', { defaultValue: 'Overall' }) },
    { key: 'month' as const, label: t('dashboard.scopeThisMonth', { defaultValue: 'This month' }) },
  ];

  const spendSlices = useMemo(() => {
    const rows = summary?.categoryBreakdown || [];
    return rows.slice(0, 5).map((row, i) => {
      const custom = row.customCategory?.trim() || '';
      const own = custom ? findCustom(custom) : undefined;
      return {
        value: row.total,
        color: own?.color || categoryTint(row._id, i),
        id: row._id,
        custom,
        icon: own?.icon,
        total: row.total,
      };
    });
  }, [summary?.categoryBreakdown, findCustom]);

  const spendTotal = spendSlices.reduce((s, r) => s + r.value, 0);

  const trend = useMemo<TrendPoint[]>(() => {
    const months = report?.months || [];
    const current = new Date().getMonth() + 1;
    const from = Math.max(1, current - 5);
    return months
      .filter((m) => m.month >= from && m.month <= current)
      .map((m) => {
        let label = String(m.month);
        try {
          label = new Date(2000, m.month - 1, 1).toLocaleDateString(i18n.language || 'en', {
            month: 'narrow',
          });
        } catch {
          /* keep numeric label */
        }
        return { label, income: m.income, expense: m.expenses };
      });
  }, [report, i18n.language]);

  const incomeSeries = useMemo(() => trend.map((p) => p.income), [trend]);
  const expenseSeries = useMemo(() => trend.map((p) => p.expense), [trend]);
  const savedSeries = useMemo(() => trend.map((p) => p.income - p.expense), [trend]);
  const balanceSeries = useMemo(() => {
    let run = 0;
    return savedSeries.map((v) => (run += v));
  }, [savedSeries]);
  const incomeTotal = summary?.income ?? 0;
  const expenseRatio = incomeTotal > 0 ? (summary?.expenses ?? 0) / incomeTotal : 0;
  const savingsRatio = incomeTotal > 0 ? (summary?.toSavings ?? 0) / incomeTotal : 0;

  return (
    <DirectionScrollView
      style={[styles.root, { backgroundColor: bg }]}
      contentContainerStyle={{ paddingBottom: tabBarInset(insets.bottom), paddingTop: insets.top + 8 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={muted} />}
      showsVerticalScrollIndicator={false}>
      {/* Top brand row */}
        <RTLRow style={styles.topBar} gap={12}>
        <RTLRow gap={10} style={styles.brandBlock}>
          <BrandLogo size={44} />
          <View style={styles.brandText}>
            <RTLRow gap={0} style={styles.brandTitleRow}>
              <AppText variant="h3" color={text}>
                Bachat
              </AppText>
              <AppText variant="h3" color={muted}>
                Coach
              </AppText>
            </RTLRow>
            <RTLRow gap={5} style={styles.dateInline}>
              <Ionicons name="calendar-outline" size={12} color={muted} />
              <AppText variant="caption" color={muted} numberOfLines={1}>
                {formatTodayBadge(i18n.language)}
              </AppText>
            </RTLRow>
          </View>
        </RTLRow>
        <RTLRow gap={8}>
          <Pressable
            onPress={() => router.push('/search')}
            hitSlop={8}
            style={[styles.searchBtn, { backgroundColor: field }]}
            accessibilityRole="button"
            accessibilityLabel={t('search.title')}>
            <Ionicons name="search-outline" size={20} color={text} />
          </Pressable>
          <Pressable onPress={() => router.push('/(tabs)/settings')} hitSlop={8}>
            {user?.avatar ? (
              <UserAvatar name={displayName} avatar={user.avatar} size={36} circular />
            ) : (
              <View style={styles.avatarFallback}>
                <AppText variant="captionBold" color={text}>
                  {initials}
                </AppText>
              </View>
            )}
          </Pressable>
        </RTLRow>
      </RTLRow>

      {/* Hero — deep emerald ink, one big number, one chart */}
      <LinearGradient
        colors={[...InkGradient4]}
        locations={[0, 0.4, 0.75, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}>
        <View style={styles.heroGlowA} pointerEvents="none" />
        <RTLRow style={styles.scopeTabs} gap={10}>
          <View style={{ flex: 1 }}>
            <SegmentedTabs
              tabs={scopeTabs}
              active={scope}
              onChange={onScopeChange}
              accentColor="rgba(255,255,255,0.18)"
              activeTextColor="#FFFFFF"
              trackColor="rgba(255,255,255,0.07)"
              inactiveTextColor="rgba(255,255,255,0.6)"
            />
          </View>
          <Pressable
            onPress={() => router.push('/goals')}
            hitSlop={8}
            style={({ pressed }) => [styles.goalCircle, pressed && styles.goalBtnPressed]}
            accessibilityRole="button"
            accessibilityLabel={t('dashboard.createGoal')}>
            <Ionicons name="flag-outline" size={18} color="#F7F6F3" />
          </Pressable>
        </RTLRow>
        <AppText variant="label" color="rgba(255,255,255,0.65)">
          {isOverall
            ? t('dashboard.totalSavedOverall', { defaultValue: 'Total Remaining' })
            : t('dashboard.savedThisMonth', { defaultValue: 'Remaining This Month' })}
        </AppText>
        <AppText variant="amountMd" color="#FFFFFF" numberOfLines={1} adjustsFontSizeToFit style={styles.heroAmount}>
          {formatPKR(saved)}
        </AppText>
        <RTLRow gap={8} style={styles.pillRow}>
          {!isOverall ? (
            <View style={[styles.deltaPill, { backgroundColor: savedPct >= 0 ? 'rgba(63,182,140,0.22)' : 'rgba(238,127,120,0.22)' }]}>
              <Ionicons
                name={savedPct >= 0 ? 'trending-up' : 'trending-down'}
                size={13}
                color={savedPct >= 0 ? '#7FE0B8' : '#FFB0AA'}
              />
              <AppText variant="captionBold" color={savedPct >= 0 ? '#7FE0B8' : '#FFB0AA'}>
                {savedPct >= 0 ? '+' : ''}
                {savedPct}%
              </AppText>
            </View>
          ) : null}
          <View style={[styles.deltaPill, { backgroundColor: 'rgba(227,185,90,0.2)' }]}>
            <Ionicons name="leaf" size={12} color={TxnKindSoft.savings} />
            <AppText variant="captionBold" color={TxnKindSoft.savings}>
              {summary?.savingsRate ?? 0}% {t('dashboard.savingsRate')}
            </AppText>
          </View>
        </RTLRow>
        {balanceSeries.length > 1 ? (
          <View style={styles.trendWrap}>
            <AreaChart
              data={balanceSeries}
              labels={trend.map((p) => p.label)}
              height={132}
              color="#5BE0B0"
              labelColor="rgba(255,255,255,0.6)"
              gridColor="rgba(255,255,255,0.1)"
            />
          </View>
        ) : null}
        <RTLRow style={styles.heroActions} gap={10}>
          {(
            [
              { type: 'expense', icon: 'arrow-down', label: t('dashboard.addExpense'), tint: '#FFB0AA' },
              { type: 'income', icon: 'arrow-up', label: t('dashboard.addIncome'), tint: '#7FE0B8' },
              { type: 'savings', icon: 'wallet', label: t('dashboard.addSavings'), tint: TxnKindSoft.savings },
            ] as const
          ).map((a) => (
            <Pressable
              key={a.type}
              onPress={() => router.push({ pathname: '/add-transaction', params: { type: a.type } })}
              accessibilityRole="button"
              accessibilityLabel={a.label}
              style={({ pressed }) => [styles.heroAction, pressed && styles.quickPressed]}>
              <View style={styles.heroActionIcon}>
                <Ionicons name={a.icon} size={20} color={a.tint} />
              </View>
              <AppText variant="caption" color="rgba(255,255,255,0.85)" numberOfLines={1} style={styles.heroActionLabel}>
                {a.label}
              </AppText>
            </Pressable>
          ))}
        </RTLRow>
      </LinearGradient>

      {(summary?.suggestions?.length || 0) > 0 ? (
        <View style={styles.suggestBlock}>
          <AppText variant="h3" color={text} style={styles.suggestTitle}>
            {t('dashboard.suggestions')}
          </AppText>
          {summary!.suggestions!.map((s) => (
            <Pressable
              key={s.id}
              onPress={() =>
                router.push({
                  pathname: '/add-transaction',
                  params: {
                    type: s.type,
                    ...(s.category ? { category: s.category } : {}),
                    ...(s.customCategory ? { customCategory: s.customCategory } : {}),
                    ...(s.amount != null ? { amount: String(s.amount) } : {}),
                    ...(s.note ? { note: s.note } : {}),
                    recurringMonthly: s.kind === 'recurring' ? '1' : '0',
                  },
                })
              }
              style={[styles.suggestRow, { backgroundColor: card, borderColor: border }]}>
              <View
                style={[
                  styles.suggestIcon,
                  {
                    backgroundColor: `${
                      s.kind === 'salary' ? TxnKind.income : TxnKind.expense
                    }18`,
                  },
                ]}>
                <Ionicons
                  name={s.kind === 'salary' ? 'cash-outline' : 'repeat-outline'}
                  size={18}
                  color={s.kind === 'salary' ? TxnKind.income : TxnKind.expense}
                />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <AppText variant="bodySemibold" color={text} numberOfLines={1}>
                  {s.title}
                </AppText>
                {s.subtitle ? (
                  <AppText variant="caption" color={muted} numberOfLines={1}>
                    {s.subtitle}
                  </AppText>
                ) : null}
              </View>
              <AppText variant="captionBold" color={muted}>
                {s.kind === 'salary' ? t('dashboard.suggestSalary') : t('dashboard.suggestRecurring')}
              </AppText>
            </Pressable>
          ))}
        </View>
      ) : null}

      {/* 2x2 metrics */}
      <View style={styles.metricGrid}>
        <MetricTile
          label={t('dashboard.income')}
          value={formatPKR(summary?.income ?? 0)}
          meta={isOverall ? '—' : `${incomePct >= 0 ? '↑' : '↓'} ${Math.abs(incomePct)}%`}
          icon="arrow-up"
          tint={TxnKind.income}
          ratio={incomeTotal > 0 ? 1 : 0}
          series={incomeSeries}
        />
        <MetricTile
          label={t('dashboard.expenses')}
          value={formatPKR(summary?.expenses ?? 0)}
          meta={isOverall ? '—' : `${expensesPct >= 0 ? '↑' : '↓'} ${Math.abs(expensesPct)}%`}
          icon="arrow-down"
          tint={TxnKind.expense}
          ratio={expenseRatio}
          series={expenseSeries}
        />
        <MetricTile
          label={t('dashboard.savings')}
          value={formatPKR(summary?.toSavings ?? 0)}
          meta="—"
          icon="wallet"
          tint={TxnKind.savings}
          ratio={savingsRatio}
          series={savedSeries}
        />
        <MetricTile
          label={t('dashboard.totalLent')}
          value={formatPKR(summary?.loans?.totalLent ?? 0)}
          meta={t('dashboard.peopleCount', { count: summary?.loans?.lentCount ?? 0 })}
          icon="people"
          tint={text}
        />
      </View>

      {/* Monthly spending — full width: donut + legend */}
      <View style={[styles.panel, Shadow.card, { backgroundColor: card, borderColor: border }]}>
        <AppText variant="bodySemibold" color={text} style={styles.panelTitle}>
          {isOverall
            ? t('dashboard.spendingOverall', { defaultValue: 'Spending' })
            : t('dashboard.monthlySpending')}
        </AppText>
        <RTLRow style={styles.spendBody} gap={14}>
          <DonutChart
            size={112}
            strokeWidth={11}
            slices={spendSlices.length ? spendSlices : [{ value: 1, color: chartEmpty }]}
            centerSubLabel={currency.code}
            centerLabel={formatAmount(spendTotal, i18n.language)}
          />
          <View style={styles.legend}>
            {spendSlices.length === 0 ? (
              <AppText variant="caption" color={muted}>
                —
              </AppText>
            ) : (
              spendSlices.map((slice) => {
                const pct = spendTotal > 0 ? Math.round((slice.value / spendTotal) * 100) : 0;
                return (
                  <RTLRow key={`${slice.id}:${slice.custom}`} gap={8} style={styles.legendRow}>
                    <View style={[styles.legendIcon, { backgroundColor: `${slice.color}22` }]}>
                      <Ionicons
                        name={iconFor(slice.icon) || CATEGORY_ICONS[slice.id] || 'ellipse-outline'}
                        size={12}
                        color={slice.color}
                      />
                    </View>
                    <AppText variant="caption" color={muted} style={{ flex: 1 }} numberOfLines={1}>
                      {slice.custom
                        ? slice.custom
                        : t(`categories.${slice.id}`, { defaultValue: slice.id })}
                    </AppText>
                    <AppText variant="captionBold" color={text}>
                      {pct}%
                    </AppText>
                  </RTLRow>
                );
              })
            )}
          </View>
        </RTLRow>
      </View>

      {/* Recent transactions — full width for readable titles */}
      <View style={[styles.panel, Shadow.card, { backgroundColor: card, borderColor: border }]}>
        <RTLRow style={styles.panelHead} gap={8}>
          <AppText variant="bodySemibold" color={text} style={{ flex: 1 }}>
            {t('dashboard.recentTransactions')}
          </AppText>
          <Pressable onPress={() => router.push('/(tabs)/expenses')} hitSlop={8}>
            <RTLRow gap={2}>
              <AppText variant="captionBold" color={muted}>
                {t('dashboard.seeAll')}
              </AppText>
              <Ionicons name="chevron-forward" size={14} color={muted} />
            </RTLRow>
          </Pressable>
        </RTLRow>
        {(summary?.recentTransactions || []).length === 0 ? (
          <AppText variant="caption" color={muted}>
            {t('dashboard.noRecent')}
          </AppText>
        ) : (
          (summary?.recentTransactions || []).map((txn, index, list) => {
            const kind = resolveMoneyKind(txn);
            const isIncome = kind === 'income';
            const isSavings = kind === 'savings';
            const title = isSavings
              ? t('expenses.savingsTransfer')
              : getCategoryLabel(txn.category, txn.customCategory, t);
            const icon = isSavings
              ? 'wallet-outline'
              : iconFor(findCustom(isOtherCategory(txn.category) ? txn.customCategory : '')?.icon) ||
                CATEGORY_ICONS[txn.category || ''] ||
                'ellipse-outline';
            const tint = moneyKindColor(kind);
            const isLast = index === list.length - 1;
            return (
              <RTLRow
                key={txn._id}
                style={[styles.txnRow, { borderBottomColor: border }, isLast && styles.txnRowLast]}
                gap={10}>
                <View style={[styles.txnIcon, { backgroundColor: `${tint}1F` }]}>
                  <Ionicons name={icon} size={18} color={tint} />
                </View>
                <View style={styles.txnBody}>
                  <AppText variant="bodySemibold" color={text} numberOfLines={1}>
                    {title}
                  </AppText>
                  <AppText variant="caption" color={muted} numberOfLines={1} style={styles.txnDate}>
                    {formatShortDate(txn.date, i18n.language)}
                  </AppText>
                </View>
                <AppText variant="bodySemibold" color={tint} numberOfLines={1} style={styles.txnAmount}>
                  {isIncome ? '+' : isSavings ? '→' : '−'}
                  {formatPKR(txn.amount, txn.currency)}
                </AppText>
              </RTLRow>
            );
          })
        )}
      </View>

    </DirectionScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: {
    paddingHorizontal: Spacing.md,
    marginBottom: 12,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandBlock: { flex: 1, alignItems: 'center' },
  brandText: { flexShrink: 1, minWidth: 0 },
  brandTitleRow: { alignItems: 'baseline' },
  dateInline: { marginTop: 2, alignItems: 'center' },
  avatarFallback: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  suggestBlock: {
    marginHorizontal: Spacing.md,
    marginBottom: 12,
    gap: 8,
  },
  suggestTitle: { marginBottom: 2 },
  suggestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: Radius.lg,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  suggestIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: {
    marginHorizontal: Spacing.md,
    borderRadius: 30,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 18,
    marginBottom: 16,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  heroGlowA: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(255,255,255,0.05)',
    top: -90,
    right: -60,
  },
  trendWrap: { marginTop: 14, marginHorizontal: -4 },
  pillRow: { marginTop: 10, flexWrap: 'wrap' },
  heroActions: { marginTop: 14 },
  heroAction: { flex: 1, alignItems: 'center', gap: 6 },
  heroActionIcon: {
    width: '100%',
    height: 52,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.13)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroActionLabel: { fontWeight: '600' },
  goalCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ratioSpacer: { height: 30 },
  metricFootnote: { height: 30, lineHeight: 30 },
  ratioTrack: { height: 4, borderRadius: 2, marginTop: 13, marginBottom: 13, overflow: 'hidden' },
  ratioFill: { height: 4, borderRadius: 2 },
  quickItem: { flex: 1, alignItems: 'center', gap: 8 },
  quickCircle: {
    width: 62,
    height: 62,
    borderRadius: 31,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scopeTabs: {
    marginBottom: 12,
  },
  heroTop: { alignItems: 'flex-start' },
  heroLeft: { flex: 1, minWidth: 0 },
  heroRight: {
    alignItems: 'center',
    gap: 10,
    width: 110,
  },
  heroAmount: { marginTop: 4, fontSize: 46, lineHeight: 54, fontWeight: '800', letterSpacing: -1.2 },
  deltaPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  heroNote: { marginTop: 12, alignItems: 'flex-start' },
  goalBtn: {
    width: '100%',
    borderRadius: Radius.full,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
  },
  goalBtnPressed: { opacity: 0.88, transform: [{ scale: 0.98 }] },
  goalBtnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  goalBtnText: { letterSpacing: 0.2 },
  metricGrid: {
    paddingHorizontal: Spacing.md,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  metricTile: {
    width: (SCREEN_W - Spacing.md * 2 - 10) / 2,
    borderRadius: 22,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  metricBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: Radius.full },
  metricHead: {
    marginBottom: 6,
    alignItems: 'center',
  },
  metricIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  metricLabel: { flex: 1, flexShrink: 1 },
  metricValueRow: {
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  metricValue: { marginTop: 8, marginBottom: 8 },
  metricMeta: { flexShrink: 0 },
  sectionHead: {
    paddingHorizontal: Spacing.md,
    marginBottom: 8,
    alignItems: 'center',
  },
  quickRow: { paddingHorizontal: Spacing.md, marginBottom: 14 },
  quickPressed: { opacity: 0.85 },
  quickBtn: {
    flex: 1,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Radius.md,
    paddingVertical: 10,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 48,
  },
  quickBubble: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  quickLabel: {
    flexShrink: 1,
    textAlign: 'center',
  },
  panel: {
    marginHorizontal: Spacing.md,
    borderRadius: 24,
    padding: 16,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 12,
  },
  panelTitle: { marginBottom: 12 },
  panelHead: { alignItems: 'center', marginBottom: 12 },
  legendIcon: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  txnRow: {
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  txnRowLast: {
    borderBottomWidth: 0,
    paddingBottom: 0,
  },
  txnIcon: {
    width: 42,
    height: 42,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  txnBody: { flex: 1, minWidth: 0 },
  txnRight: { alignItems: 'flex-end', flexShrink: 0, maxWidth: '42%' },
  txnAmount: { textAlign: 'right', flexShrink: 0, maxWidth: '42%' },
  txnDate: { marginTop: 2 },
  spendBody: { alignItems: 'center' },
  legend: { flex: 1, minWidth: 0, gap: 8 },
  legendRow: { alignItems: 'center' },
  legendDot: { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
  quoteCard: {
    marginHorizontal: Spacing.md,
    borderRadius: Radius.lg,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  quoteIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
