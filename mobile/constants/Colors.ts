import { Brand, TxnKindSoft } from './theme';

const tintColorLight = Brand.primary;
const tintColorDark = TxnKindSoft.income;

/**
 * Shared chrome — dark mode matches Settings (slate navy).
 * Avoid green-black (#0A1512 / #07110F) so tab bar, pages, and popups stay consistent.
 */
export const DarkChrome = {
  background: '#0D0E10',
  card: '#1A1C20',
  field: '#26282D',
  fieldFocused: '#30333A',
  border: '#2C2E34',
  muted: '#A9A8AF',
  text: '#F6F5F2',
  /** Frost / dialog glass — neutral, never tinted */
  frostVeil: 'rgba(0, 0, 0, 0.45)',
  frostHighlight: 'rgba(255, 255, 255, 0.06)',
  dialog: '#1A1C20',
  dialogBorder: 'rgba(255, 255, 255, 0.08)',
} as const;

export default {
  light: {
    text: Brand.text,
    background: Brand.background,
    card: Brand.card,
    field: '#EFEEEA',
    fieldFocused: '#E4E2DB',
    tint: tintColorLight,
    tabIconDefault: '#5F5D58',
    tabIconSelected: tintColorLight,
    tabBar: Brand.card,
    border: Brand.border,
    muted: Brand.textMuted,
    placeholder: '#A1A1A8',
  },
  dark: {
    text: DarkChrome.text,
    background: DarkChrome.background,
    card: DarkChrome.card,
    field: DarkChrome.field,
    fieldFocused: DarkChrome.fieldFocused,
    tint: tintColorDark,
    tabIconDefault: '#AEAEB2',
    tabIconSelected: tintColorDark,
    tabBar: DarkChrome.background,
    border: DarkChrome.border,
    muted: DarkChrome.muted,
    placeholder: '#94A3B8',
  },
};
