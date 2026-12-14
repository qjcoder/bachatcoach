import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/AppText';
import { BottomSheet } from '@/components/BottomSheet';
import { RTLRow } from '@/components/RTLRow';
import { TextField } from '@/components/TextField';
import { Brand } from '@/constants/theme';
import { CURRENCIES } from '@/constants/currencies';
import { useColors } from '@/components/useColorScheme';
import { normalizeLanguage } from '@/lib/language';

type Props = {
  visible: boolean;
  /** Currently selected ISO code. */
  selected?: string;
  title?: string;
  onSelect: (code: string) => void;
  onClose: () => void;
};

/** Searchable list of every supported currency. */
export function CurrencyPickerSheet({ visible, selected, title, onSelect, onClose }: Props) {
  const { t, i18n } = useTranslation();
  const colors = useColors();
  const [search, setSearch] = useState('');
  const lang = normalizeLanguage(i18n.language);

  const data = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return CURRENCIES;
    return CURRENCIES.filter(
      (c) =>
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.nameUr.includes(search.trim()) ||
        c.symbol.toLowerCase().includes(q)
    );
  }, [search]);

  const close = () => {
    setSearch('');
    onClose();
  };

  return (
    <BottomSheet
      visible={visible}
      title={title || t('settings.selectCurrency')}
      scrollable={false}
      onClose={close}>
      <View style={styles.pad}>
        <TextField
          label={t('settings.searchCurrency')}
          icon="search-outline"
          value={search}
          onChangeText={setSearch}
          autoCapitalize="characters"
        />
      </View>
      <FlatList
        data={data}
        keyExtractor={(item) => item.code}
        style={styles.list}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => {
          const isSelected = item.code === selected;
          const name = lang === 'ur' ? item.nameUr : item.name;
          return (
            <Pressable
              onPress={() => {
                setSearch('');
                onSelect(item.code);
              }}
              style={[
                styles.row,
                { borderBottomColor: colors.border },
                isSelected && { backgroundColor: `${Brand.primary}10` },
              ]}>
              <RTLRow gap={12}>
                <View style={[styles.badge, { backgroundColor: `${Brand.primary}14` }]}>
                  <AppText variant="bodySemibold" color={Brand.primary} numberOfLines={1} adjustsFontSizeToFit>
                    {item.symbol}
                  </AppText>
                </View>
                <View style={{ flex: 1 }}>
                  <AppText variant="bodySemibold" color={colors.text}>
                    {item.code}
                  </AppText>
                  <AppText variant="caption" color={colors.muted} numberOfLines={1}>
                    {name}
                  </AppText>
                </View>
                {isSelected ? <Ionicons name="checkmark-circle" size={22} color={Brand.primary} /> : null}
              </RTLRow>
            </Pressable>
          );
        }}
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 20 },
  list: { maxHeight: 420, marginTop: 8, paddingHorizontal: 20 },
  row: { paddingVertical: 12, paddingHorizontal: 6, borderBottomWidth: StyleSheet.hairlineWidth },
  badge: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
});
