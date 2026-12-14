import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import api from '@/lib/api';
import { formatMoney } from '@/lib/format';
import { useAuth } from '@/context/AuthContext';
import { useFx } from '@/context/FxContext';
import { AppText } from '@/components/AppText';
import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { RTLRow } from '@/components/RTLRow';
import { getCurrency } from '@/constants/currencies';
import { Brand, Radius } from '@/constants/theme';
import { useColors } from '@/components/useColorScheme';

type Props = {
  visible: boolean;
  /** ISO code the user picked. */
  target: string | null;
  saving?: boolean;
  onClose: () => void;
  onConfirm: (code: string) => void;
};

function whenLabel(iso: string | null, lang: string) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString(lang, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

/** Before switching display currency: shows the live rate and what the user's balance becomes. */
export function CurrencySwitchSheet({ visible, target, saving, onClose, onConfirm }: Props) {
  const { t, i18n } = useTranslation();
  const colors = useColors();
  const { user } = useAuth();
  const { rate, ready, updatedAt, source, refresh } = useFx();
  const [balance, setBalance] = useState<number | null>(null);

  const from = (user?.currency || 'PKR').toUpperCase();
  const to = (target || from).toUpperCase();

  useEffect(() => {
    if (!visible) return;
    setBalance(null);
    void refresh();
    api
      .get('/dashboard/summary', { params: { scope: 'all', lang: i18n.language } })
      .then(({ data }) => setBalance(Number(data?.saved) || 0))
      .catch(() => undefined);
  }, [visible, refresh, i18n.language]);

  const r = rate(from, to);
  const fromCur = getCurrency(from);
  const toCur = getCurrency(to);
  const fmtRate = (n: number) =>
    n >= 100 ? Math.round(n).toLocaleString() : n >= 1 ? n.toFixed(2) : n.toFixed(4);
  // Show the "big" side as the base unit (1 USD = 277 PKR, not 1 PKR = 0.0036 USD).
  const rateLine =
    r == null ? '—' : r >= 1 ? `1 ${from} = ${fmtRate(r)} ${to}` : `1 ${to} = ${fmtRate(1 / r)} ${from}`;

  return (
    <BottomSheet
      visible={visible}
      title={t('fx.switchTitle', { code: to, defaultValue: `Switch to ${to}?` })}
      onClose={() => !saving && onClose()}>
      <View style={[styles.card, { backgroundColor: colors.field, borderColor: colors.border }]}>
        <RTLRow gap={10} style={{ alignItems: 'center', justifyContent: 'center' }}>
          <View style={styles.side}>
            <AppText variant="h3" color={colors.text}>
              {fromCur.symbol}
            </AppText>
            <AppText variant="caption" color={colors.muted}>
              {from}
            </AppText>
          </View>
          <Ionicons name="arrow-forward-circle" size={28} color={Brand.primary} />
          <View style={styles.side}>
            <AppText variant="h3" color={colors.text}>
              {toCur.symbol}
            </AppText>
            <AppText variant="caption" color={colors.muted}>
              {to}
            </AppText>
          </View>
        </RTLRow>

        {ready ? (
          <>
            <AppText variant="bodySemibold" color={colors.text} align="center" style={{ marginTop: 12 }}>
              {rateLine}
            </AppText>
            <AppText variant="caption" color={colors.muted} align="center" style={{ marginTop: 2 }}>
              {source === 'fallback'
                ? t('fx.fallback', { defaultValue: 'Offline rates — approximate' })
                : `${t('fx.liveRate', { defaultValue: 'Live rate' })}${
                    updatedAt
                      ? ` · ${t('fx.updated', { when: whenLabel(updatedAt, i18n.language), defaultValue: `Updated ${whenLabel(updatedAt, i18n.language)}` })}`
                      : ''
                  }`}
            </AppText>
          </>
        ) : (
          <ActivityIndicator color={Brand.primary} style={{ marginTop: 12 }} />
        )}

        {balance != null && r != null ? (
          <View style={[styles.preview, { borderTopColor: colors.border }]}>
            <AppText variant="caption" color={colors.muted} align="center">
              {t('fx.convertedBalance', { defaultValue: 'Your total balance becomes' })}
            </AppText>
            <AppText variant="h2" color={Brand.primary} align="center" style={{ marginTop: 2 }}>
              {formatMoney(balance * r, to, i18n.language)}
            </AppText>
            <AppText variant="caption" color={colors.muted} align="center">
              {formatMoney(balance, from, i18n.language)}
            </AppText>
          </View>
        ) : null}
      </View>

      <AppText variant="caption" color={colors.muted} align="center" style={{ marginTop: 12 }}>
        {t('fx.switchBody', {
          defaultValue: "Everything is converted at today's rate. Your original amounts are kept — you can switch back any time.",
        })}
      </AppText>

      <Button
        title={saving ? t('common.loading') : t('fx.switch', { defaultValue: 'Switch currency' })}
        onPress={() => target && onConfirm(target)}
        disabled={saving || !target}
        icon="swap-horizontal"
        style={{ marginTop: 16 }}
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: Radius.lg, padding: 16 },
  side: { alignItems: 'center', minWidth: 64 },
  preview: { marginTop: 14, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
});
