import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useDialog } from '@/context/DialogContext';
import { AppText } from '@/components/AppText';
import { BankLogo } from '@/components/BankLogo';
import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { CurrencyPickerSheet } from '@/components/CurrencyPickerSheet';
import { RTLRow } from '@/components/RTLRow';
import { TextField } from '@/components/TextField';
import { getCurrency } from '@/constants/currencies';
import { Radius } from '@/constants/theme';
import { useColors } from '@/components/useColorScheme';

export type BankAccountRow = {
  _id: string;
  name: string;
  currency?: string;
  color?: string;
  openingBalance?: number;
  /** Balance in the account's own currency. */
  balance?: number;
  /** Balance converted to the user's display currency. */
  balanceConverted?: number;
};

export const ACCOUNT_COLORS = [
  '#0E8A63',
  '#1A73E8',
  '#7C4DFF',
  '#D2453F',
  '#E8833A',
  '#C9962B',
  '#00897B',
  '#5F6B7A',
];

type Props = {
  visible: boolean;
  /** Existing account to edit; omit to create. */
  account?: BankAccountRow | null;
  onClose: () => void;
  onSaved: (account: BankAccountRow) => void;
};

/** Create or edit a bank / wallet / card account — any name, any currency. */
export function BankAccountSheet({ visible, account, onClose, onSaved }: Props) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { showAlert } = useDialog();
  const colors = useColors();
  const editing = Boolean(account);

  const [name, setName] = useState('');
  const [currency, setCurrency] = useState('PKR');
  const [opening, setOpening] = useState('');
  const [color, setColor] = useState(ACCOUNT_COLORS[0]);
  const [pickCurrency, setPickCurrency] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setName(account?.name || '');
    setCurrency((account?.currency || user?.currency || 'PKR').toUpperCase());
    setOpening(account?.openingBalance ? String(account.openingBalance) : '');
    setColor(account?.color || ACCOUNT_COLORS[(Math.random() * ACCOUNT_COLORS.length) | 0]);
    setSaving(false);
  }, [visible, account, user?.currency]);

  const cur = getCurrency(currency);

  const save = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      showAlert({ title: t('banks.title'), message: t('banks.nameRequired'), tone: 'warning' });
      return;
    }
    const ob = opening.trim() ? Number(opening.replace(/,/g, '')) : 0;
    if (!Number.isFinite(ob)) {
      showAlert({
        title: t('banks.title'),
        message: t('banks.balanceInvalid', { defaultValue: 'Enter a valid opening balance.' }),
        tone: 'warning',
      });
      return;
    }
    setSaving(true);
    try {
      const body = { name: trimmed, currency, color, openingBalance: ob };
      const { data } = account
        ? await api.patch(`/bank-accounts/${account._id}`, body)
        : await api.post('/bank-accounts', body);
      onSaved(data as BankAccountRow);
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        t('banks.saveFailed');
      showAlert({ title: t('banks.title'), message, tone: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <BottomSheet
        visible={visible}
        title={editing ? t('banks.edit') : t('banks.add')}
        onClose={() => !saving && onClose()}>
        <View style={styles.preview}>
          <BankLogo name={name || '?'} size={56} color={color} />
        </View>

        <TextField
          label={t('banks.account')}
          icon="business-outline"
          value={name}
          onChangeText={setName}
          placeholder={t('banks.namePlaceholder')}
          maxLength={80}
          autoFocus={!editing}
        />

        <AppText variant="caption" color={colors.muted} style={styles.label}>
          {t('banks.currency', { defaultValue: 'Currency' })}
        </AppText>
        <Pressable
          onPress={() => setPickCurrency(true)}
          style={({ pressed }) => [
            styles.currencyRow,
            { backgroundColor: colors.field, borderColor: colors.border, opacity: pressed ? 0.9 : 1 },
          ]}>
          <RTLRow gap={12} style={{ alignItems: 'center' }}>
            <View style={[styles.symbolBadge, { backgroundColor: `${color}22` }]}>
              <AppText variant="bodySemibold" color={color} numberOfLines={1} adjustsFontSizeToFit>
                {cur.symbol}
              </AppText>
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="bodySemibold" color={colors.text}>
                {cur.code}
              </AppText>
              <AppText variant="caption" color={colors.muted} numberOfLines={1}>
                {cur.name}
              </AppText>
            </View>
            <Ionicons name="chevron-down" size={18} color={colors.muted} />
          </RTLRow>
        </Pressable>

        <TextField
          label={t('banks.openingBalance', { defaultValue: 'Current balance (optional)' })}
          icon="cash-outline"
          value={opening}
          onChangeText={(v) => setOpening(v.replace(/[^0-9.\-]/g, ''))}
          keyboardType="decimal-pad"
          placeholder="0"
        />

        <AppText variant="caption" color={colors.muted} style={styles.label}>
          {t('banks.color', { defaultValue: 'Colour' })}
        </AppText>
        <View style={styles.swatches}>
          {ACCOUNT_COLORS.map((c) => (
            <Pressable
              key={c}
              onPress={() => setColor(c)}
              hitSlop={6}
              style={[
                styles.swatch,
                { backgroundColor: c },
                color === c && { borderColor: colors.text, borderWidth: 3 },
              ]}>
              {color === c ? <Ionicons name="checkmark" size={16} color="#FFFFFF" /> : null}
            </Pressable>
          ))}
        </View>

        <Button
          title={saving ? t('common.loading') : t('common.save')}
          onPress={save}
          disabled={saving}
          icon="checkmark"
          style={{ marginTop: 18 }}
        />
      </BottomSheet>

      <CurrencyPickerSheet
        visible={pickCurrency}
        selected={currency}
        title={t('banks.currency', { defaultValue: 'Currency' })}
        onClose={() => setPickCurrency(false)}
        onSelect={(code) => {
          setCurrency(code);
          setPickCurrency(false);
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  preview: { alignItems: 'center', marginBottom: 14 },
  label: { marginTop: 14, marginBottom: 8 },
  currencyRow: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 4,
  },
  symbolBadge: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 4 },
  swatch: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0,
  },
});

