import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import api from '@/lib/api';
import { useDialog } from '@/context/DialogContext';
import { AppText } from '@/components/AppText';
import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { TextField } from '@/components/TextField';
import { useColors } from '@/components/useColorScheme';

export type CustomCategory = {
  _id: string;
  kind: 'expense' | 'income';
  name: string;
  icon: string;
  color: string;
};

const ICON_CHOICES = [
  'paw', 'cafe', 'pizza', 'cart', 'airplane', 'bus', 'car-sport', 'bicycle',
  'gift', 'fitness', 'medkit', 'book', 'school', 'musical-notes', 'camera', 'game-controller',
  'shirt', 'phone-portrait', 'wifi', 'construct', 'home', 'leaf', 'heart', 'star',
  'briefcase', 'cash', 'trending-up', 'sparkles',
] as const;

export const CATEGORY_COLOR_CHOICES = [
  '#0E8A63', '#1A73E8', '#7C4DFF', '#D2453F', '#E8833A',
  '#C9962B', '#00897B', '#D6498A', '#5F6B7A', '#2F9E44',
];

type Props = {
  visible: boolean;
  kind: 'expense' | 'income';
  accent: string;
  /** Existing custom names (lower-cased) — used to reuse instead of duplicating. */
  existing: CustomCategory[];
  onClose: () => void;
  /** Called with the new (or already existing) category so the caller can select it. */
  onCreated: (category: CustomCategory) => void;
};

/** "Other" → create your own category: name + icon + colour. Saved to your account. */
export function CategorySheet({ visible, kind, accent, existing, onClose, onCreated }: Props) {
  const { t } = useTranslation();
  const { showAlert } = useDialog();
  const colors = useColors();
  const [name, setName] = useState('');
  const [icon, setIcon] = useState<string>(ICON_CHOICES[0]);
  const [color, setColor] = useState<string>(CATEGORY_COLOR_CHOICES[0]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setName('');
    setIcon(ICON_CHOICES[(Math.random() * ICON_CHOICES.length) | 0]);
    setColor(CATEGORY_COLOR_CHOICES[(Math.random() * CATEGORY_COLOR_CHOICES.length) | 0]);
    setSaving(false);
  }, [visible]);

  const icons = useMemo(
    () => ICON_CHOICES.filter((n) => n in (Ionicons.glyphMap as Record<string, number>)),
    []
  );

  const save = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      showAlert({
        title: t('categorySheet.title', { defaultValue: 'New category' }),
        message: t('expenses.customCategoryRequired', { defaultValue: 'Enter a category name.' }),
        tone: 'warning',
      });
      return;
    }
    const dup = existing.find(
      (c) => c.kind === kind && c.name.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (dup) {
      onCreated(dup);
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.post('/categories', { name: trimmed, kind, icon, color });
      onCreated(data as CustomCategory);
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        t('expenses.saveFailed');
      showAlert({
        title: t('categorySheet.title', { defaultValue: 'New category' }),
        message,
        tone: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheet
      visible={visible}
      title={t('categorySheet.title', { defaultValue: 'New category' })}
      accentColor={accent}
      onClose={() => !saving && onClose()}>
      <View style={styles.preview}>
        <View style={[styles.previewIcon, { backgroundColor: `${color}26` }]}>
          <Ionicons name={icon as keyof typeof Ionicons.glyphMap} size={30} color={color} />
        </View>
        <AppText variant="bodySemibold" color={colors.text} numberOfLines={1} style={{ marginTop: 8 }}>
          {name.trim() || t('categorySheet.preview', { defaultValue: 'Your category' })}
        </AppText>
      </View>

      <TextField
        label={t('categorySheet.name', { defaultValue: 'Name' })}
        icon="pricetag-outline"
        value={name}
        onChangeText={setName}
        placeholder={t('expenses.customCategoryPlaceholder')}
        maxLength={40}
        autoFocus
        accent={accent}
      />

      <AppText variant="caption" color={colors.muted} style={styles.label}>
        {t('categorySheet.icon', { defaultValue: 'Icon' })}
      </AppText>
      <View style={styles.grid}>
        {icons.map((n) => {
          const selected = icon === n;
          return (
            <Pressable
              key={n}
              onPress={() => setIcon(n)}
              style={[
                styles.iconCell,
                {
                  backgroundColor: selected ? `${color}26` : colors.field,
                  borderColor: selected ? color : 'transparent',
                },
              ]}>
              <Ionicons name={n as keyof typeof Ionicons.glyphMap} size={20} color={selected ? color : colors.muted} />
            </Pressable>
          );
        })}
      </View>

      <AppText variant="caption" color={colors.muted} style={styles.label}>
        {t('categorySheet.color', { defaultValue: 'Colour' })}
      </AppText>
      <View style={styles.grid}>
        {CATEGORY_COLOR_CHOICES.map((c) => (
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
        title={saving ? t('common.loading') : t('categorySheet.create', { defaultValue: 'Create category' })}
        onPress={save}
        disabled={saving}
        icon="add"
        style={{ marginTop: 18 }}
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  preview: { alignItems: 'center', marginBottom: 14 },
  previewIcon: { width: 68, height: 68, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  label: { marginTop: 14, marginBottom: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  iconCell: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  swatch: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
});
