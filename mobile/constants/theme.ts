/**
 * Money-flow kinds — unique, locked colors used app-wide.
 * Do not invent one-off hex for income / expense / savings UI.
 */
export const TxnKind = {
  income: '#3E7C66',
  expense: '#B5524E',
  savings: '#A38B5B',
} as const;

export const TxnKindSoft = {
  income: '#6FA390',
  expense: '#D0847F',
  savings: '#BFAA7E',
} as const;

export const TxnKindDeep = {
  income: '#2F6150',
  expense: '#93403D',
  savings: '#82703F',
} as const;

/** Monochrome ink surface for hero cards (white text sits on it in both themes). */
export const InkGradient4 = ['#24493F', '#1A352E', '#122620', '#0C1A16'] as const;
export const InkGradient3 = ['#24493F', '#17302A', '#0C1A16'] as const;
/** Subtle highlight shapes on ink cards. */
export const InkWaveA = 'rgba(255,255,255,0.06)';
export const InkWaveB = 'rgba(255,255,255,0.035)';

export type MoneyKind = keyof typeof TxnKind;

export function txnKindGradient(kind: MoneyKind): [string, string] {
  return [TxnKindSoft[kind], TxnKind[kind]];
}

export function txnKindGradientDeep(kind: MoneyKind): [string, string, string] {
  return [TxnKindSoft[kind], TxnKind[kind], TxnKindDeep[kind]];
}

/** Muted, low-chroma slices for category donuts & chips (shared app-wide). */
export const CategoryChartColors = [
  '#3E7C66', // sage
  '#6B7A99', // slate blue
  '#A38B5B', // brass
  '#B5524E', // brick
  '#8E7BA3', // dusty violet
  '#5E9390', // muted teal
  '#B9825A', // clay
  '#8E8E93', // graphite
] as const;

/** Stable tint per category id — same color on Home, Cashflow, Insights, Add. */
export const CategoryTints: Record<string, string> = {
  food: CategoryChartColors[3],
  transport: CategoryChartColors[7],
  bills: CategoryChartColors[2],
  rent: CategoryChartColors[6],
  shopping: CategoryChartColors[4],
  health: '#C97A76',
  entertainment: '#8590AE',
  education: CategoryChartColors[0],
  subscriptions: CategoryChartColors[5],
  personal: '#8E8E93',
  other: '#8E8E93',
  salary: CategoryChartColors[0],
  freelance: CategoryChartColors[1],
  gift: '#C58FA0',
  investment: CategoryChartColors[2],
  other_income: '#8E8E93',
  savings: TxnKind.savings,
};

export function categoryColorAt(index: number): string {
  return CategoryChartColors[index % CategoryChartColors.length];
}

export function categoryTint(id: string | undefined, fallbackIndex = 0): string {
  if (id && CategoryTints[id]) return CategoryTints[id];
  return categoryColorAt(fallbackIndex);
}

export const Brand = {
  /** App chrome + income */
  primary: TxnKind.income,
  primaryDark: TxnKindDeep.income,
  primaryDeep: '#2F6150',
  /** Savings / goals */
  secondary: TxnKind.savings,
  secondarySoft: TxnKindSoft.savings,
  secondaryDeep: TxnKindDeep.savings,
  /** Expense + destructive */
  danger: TxnKind.expense,
  success: TxnKindSoft.income,
  // Warm stone: neither stark white nor black — cards read as soft ivory on mid-light stone.
  background: '#E7E5E0',
  card: '#F7F6F3',
  text: '#17171A',
  textMuted: '#6E6C68',
  border: '#D9D6CF',
  whatsapp: '#25D366',
};

export const Radius = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 24,
  full: 999,
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const Shadow = {
  card: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  elevated: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 3,
  },
};

export const EXPENSE_CATEGORIES = [
  'food',
  'transport',
  'bills',
  'rent',
  'shopping',
  'health',
  'entertainment',
  'education',
  'subscriptions',
  'personal',
  'other',
] as const;

/** Subtypes under Bills — stored in `customCategory` as the slug. */
export const BILLS_SUBCATEGORIES = [
  'electricity',
  'gas',
  'water',
  'internet',
  'mobile',
  'gym',
  'tv',
  'maintenance',
] as const;

/** Subtypes under Food — stored in `customCategory` as the slug. */
export const FOOD_SUBCATEGORIES = ['kitchen', 'outdoor'] as const;

/** Subtypes under Transport — stored in `customCategory` as the slug. */
export const TRANSPORT_SUBCATEGORIES = ['fuel', 'rental', 'booking'] as const;

export const RENT_SUBCATEGORIES = ['house', 'shop', 'office', 'room'] as const;

export const SHOPPING_SUBCATEGORIES = ['clothes', 'electronics', 'grocery', 'home', 'kids'] as const;

export const HEALTH_SUBCATEGORIES = ['medicine', 'doctor', 'lab', 'dental'] as const;

export const ENTERTAINMENT_SUBCATEGORIES = ['movies', 'outing', 'games', 'events'] as const;

export const EDUCATION_SUBCATEGORIES = ['fees', 'books', 'stationery', 'courses'] as const;

export const SUBSCRIPTIONS_SUBCATEGORIES = ['streaming', 'software', 'news', 'cloud'] as const;

/** Parent category → subtype slugs (and i18n namespace). */
export const CATEGORY_SUBTYPES: Record<
  string,
  { options: readonly string[]; i18nKey: string; otherPlaceholderKey: string; requiredKey: string }
> = {
  bills: {
    options: BILLS_SUBCATEGORIES,
    i18nKey: 'billTypes',
    otherPlaceholderKey: 'expenses.billOtherPlaceholder',
    requiredKey: 'expenses.billTypeRequired',
  },
  food: {
    options: FOOD_SUBCATEGORIES,
    i18nKey: 'foodTypes',
    otherPlaceholderKey: 'expenses.foodOtherPlaceholder',
    requiredKey: 'expenses.foodTypeRequired',
  },
  transport: {
    options: TRANSPORT_SUBCATEGORIES,
    i18nKey: 'transportTypes',
    otherPlaceholderKey: 'expenses.transportOtherPlaceholder',
    requiredKey: 'expenses.transportTypeRequired',
  },
  rent: {
    options: RENT_SUBCATEGORIES,
    i18nKey: 'rentTypes',
    otherPlaceholderKey: 'expenses.rentOtherPlaceholder',
    requiredKey: 'expenses.rentTypeRequired',
  },
  shopping: {
    options: SHOPPING_SUBCATEGORIES,
    i18nKey: 'shoppingTypes',
    otherPlaceholderKey: 'expenses.shoppingOtherPlaceholder',
    requiredKey: 'expenses.shoppingTypeRequired',
  },
  health: {
    options: HEALTH_SUBCATEGORIES,
    i18nKey: 'healthTypes',
    otherPlaceholderKey: 'expenses.healthOtherPlaceholder',
    requiredKey: 'expenses.healthTypeRequired',
  },
  entertainment: {
    options: ENTERTAINMENT_SUBCATEGORIES,
    i18nKey: 'entertainmentTypes',
    otherPlaceholderKey: 'expenses.entertainmentOtherPlaceholder',
    requiredKey: 'expenses.entertainmentTypeRequired',
  },
  education: {
    options: EDUCATION_SUBCATEGORIES,
    i18nKey: 'educationTypes',
    otherPlaceholderKey: 'expenses.educationOtherPlaceholder',
    requiredKey: 'expenses.educationTypeRequired',
  },
  subscriptions: {
    options: SUBSCRIPTIONS_SUBCATEGORIES,
    i18nKey: 'subscriptionTypes',
    otherPlaceholderKey: 'expenses.subscriptionOtherPlaceholder',
    requiredKey: 'expenses.subscriptionTypeRequired',
  },
};

export const INCOME_CATEGORIES = ['salary', 'freelance', 'gift', 'investment', 'other_income'] as const;

export const PAYMENT_METHODS = ['cash', 'bank'] as const;

/** Kept for older transactions still stored with these values. */
export const LEGACY_PAYMENT_METHODS = ['jazzcash', 'easypaisa', 'card'] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
export type BillsSubcategory = (typeof BILLS_SUBCATEGORIES)[number];
export type FoodSubcategory = (typeof FOOD_SUBCATEGORIES)[number];
export type TransportSubcategory = (typeof TRANSPORT_SUBCATEGORIES)[number];
export type IncomeCategory = (typeof INCOME_CATEGORIES)[number];
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
