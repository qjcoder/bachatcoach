import { Brand, TxnKindSoft } from './theme';

const tintColorLight = Brand.primary;
const tintColorDark = TxnKindSoft.income;

/**
 * Shared chrome — dark mode matches Settings (slate navy).
 * Avoid green-black (#0A1512 / #07110F) so tab bar, pages, and popups stay consistent.
 */
export const DarkChrome = {
  background: '#111214',
  card: '#1B1C1F',
  field: '#26272B',
  fieldFocused: '#303136',
  border: '#2E2F34',
  muted: '#A4A3A9',
  text: '#F3F2EF',
  /** Frost / dialog glass — neutral, never tinted */
  frostVeil: 'rgba(0, 0, 0, 0.45)',
  frostHighlight: 'rgba(255, 255, 255, 0.06)',
  dialog: '#1B1C1F',
  dialogBorder: 'rgba(255, 255, 255, 0.08)',
} as const;

export default {
  light: {
    text: Brand.text,
    background: Brand.background,
    card: Brand.card,
    field: '#ECEAE5',
    fieldFocused: '#E2DFD8',
    tint: tintColorLight,
    tabIconDefault: '#6E6C68',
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
