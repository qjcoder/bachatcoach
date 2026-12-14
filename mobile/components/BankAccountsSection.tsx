import { useCallback, useState } from 'react';
import { View, StyleSheet, Pressable, ActivityIndicator } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import api from '@/lib/api';
import { formatMoney } from '@/lib/format';
import { useAuth } from '@/context/AuthContext';
import { useDialog } from '@/context/DialogContext';
import { AppText } from '@/components/AppText';
import { SettingsMenuRow } from '@/components/SettingsMenuRow';
import { BottomSheet } from '@/components/BottomSheet';
import { RTLRow } from '@/components/RTLRow';
import { BankLogo } from '@/components/BankLogo';
import { BankAccountSheet, type BankAccountRow } from '@/components/BankAccountSheet';
import { Brand, Radius } from '@/constants/theme';

function parseBankAccountsResponse(data: unknown): BankAccountRow[] {
  if (Array.isArray(data)) return data as BankAccountRow[];
  if (data && typeof data === 'object' && Array.isArray((data as { accounts?: unknown }).accounts)) {
    return (data as { accounts: BankAccountRow[] }).accounts;
  }
  return [];
}

type RowTheme = {
  textColor: string;
  mutedColor: string;
  borderColor: string;
};

type Props = {
  rowTheme: RowTheme;
  currencyCode?: string;
  last?: boolean;
};

/** Settings row → manage your own bank / wallet / card accounts (any name, any currency). */
export function BankAccountsMenuRow({ rowTheme, currencyCode = 'PKR', last }: Props) {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const { showAlert, showConfirm } = useDialog();
  const display = (user?.currency || currencyCode).toUpperCase();

  const [accounts, setAccounts] = useState<BankAccountRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const [editing, setEditing] = useState<BankAccountRow | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/bank-accounts');
      setAccounts(parseBankAccountsResponse(data));
    } catch {
      /* keep last list */
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load().catch(() => undefined);
    }, [load])
  );

  const subtitle =
    accounts.length === 0
      ? t('banks.rowEmpty')
      : accounts.length === 1
        ? accounts[0].name
        : t('banks.rowCount', { count: accounts.length });

  const openForm = (account: BankAccountRow | null) => {
    setEditing(account);
    setFormOpen(true);
  };

  const remove = (account: BankAccountRow) => {
    showConfirm({
      title: t('banks.deleteTitle'),
      message: t('banks.deleteConfirm', { name: account.name }),
      confirmLabel: t('common.delete'),
      cancelLabel: t('common.cancel'),
      tone: 'error',
      destructive: true,
      onConfirm: async () => {
        try {
          await api.delete(`/bank-accounts/${account._id}`);
          await load();
        } catch {
          showAlert({ title: t('banks.title'), message: t('banks.deleteFailed'), tone: 'error' });
        }
      },
    });
  };

  return (
    <>
      <SettingsMenuRow
        icon="business-outline"
        label={t('banks.menuLabel')}
        subtitle={subtitle}
        onPress={() => {
          setManageOpen(true);
          void load();
        }}
        last={last}
        {...rowTheme}
      />

      <BottomSheet visible={manageOpen} title={t('banks.title')} onClose={() => setManageOpen(false)}>
        {loading && accounts.length === 0 ? (
          <View style={styles.loadingPad}>
            <ActivityIndicator color={Brand.primary} />
          </View>
        ) : null}

        {accounts.map((account) => {
          const cur = (account.currency || display).toUpperCase();
          const foreign = cur !== display;
          return (
            <Pressable
              key={account._id}
              onPress={() => openForm(account)}
              style={({ pressed }) => [
                styles.accountRow,
                { borderColor: rowTheme.borderColor, opacity: pressed ? 0.9 : 1 },
              ]}>
              <RTLRow gap={10} style={{ alignItems: 'center', flex: 1 }}>
                <BankLogo name={account.name} size={36} color={account.color || undefined} />
                <View style={{ flex: 1 }}>
                  <AppText variant="bodySemibold" color={rowTheme.textColor} numberOfLines={1}>
                    {account.name}
                  </AppText>
                  <AppText variant="caption" color={rowTheme.mutedColor} numberOfLines={1}>
                    {cur}
                    {foreign && account.balanceConverted != null
                      ? ` · ≈ ${formatMoney(account.balanceConverted, display, i18n.language)}`
                      : ''}
                  </AppText>
                </View>
                <AppText variant="bodySemibold" color={rowTheme.textColor}>
                  {formatMoney(Number(account.balance) || 0, cur, i18n.language)}
                </AppText>
              </RTLRow>
              <Pressable onPress={() => remove(account)} hitSlop={10} style={styles.removeBtn}>
                <Ionicons name="trash-outline" size={18} color={Brand.danger} />
              </Pressable>
            </Pressable>
          );
        })}

        <Pressable
          onPress={() => openForm(null)}
          style={({ pressed }) => [styles.addBtn, pressed && { opacity: 0.85 }]}>
          <RTLRow gap={8} style={{ justifyContent: 'center', alignItems: 'center' }}>
            <Ionicons name="add-circle-outline" size={18} color={Brand.primary} />
            <AppText variant="bodySemibold" color={Brand.primary}>
              {t('banks.add')}
            </AppText>
          </RTLRow>
        </Pressable>
      </BottomSheet>

      <BankAccountSheet
        visible={formOpen}
        account={editing}
        onClose={() => setFormOpen(false)}
        onSaved={() => {
          setFormOpen(false);
          setManageOpen(true);
          void load();
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  loadingPad: { paddingVertical: 16, alignItems: 'center' },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 8,
    gap: 8,
  },
  removeBtn: { padding: 4 },
  addBtn: { paddingVertical: 14, marginTop: 4 },
});
