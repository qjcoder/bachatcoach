import { useTranslation } from 'react-i18next';
import { useAuth } from '@/context/AuthContext';
import { getCurrency } from '@/constants/currencies';
import { localeForLanguage, normalizeLanguage } from '@/lib/language';
import { useFx } from '@/context/FxContext';

/** Whole units for big amounts; up to 2 decimals for small ones so converted values (e.g. $3.61) stay accurate. */
function fractionDigitsFor(amount: number) {
  const abs = Math.abs(amount);
  if (abs >= 1000) return 0;
  return Math.abs(abs - Math.round(abs)) < 0.005 ? 0 : 2;
}

export function formatMoney(amount: number, currencyCode = 'PKR', locale?: string) {
  const lang = normalizeLanguage(locale);
  const intlLocale = lang === 'ur' ? 'ur-PK' : 'en-US';
  try {
    return new Intl.NumberFormat(intlLocale, {
      style: 'currency',
      currency: currencyCode,
      minimumFractionDigits: fractionDigitsFor(amount),
      maximumFractionDigits: fractionDigitsFor(amount),
    }).format(amount);
  } catch {
    const { symbol } = getCurrency(currencyCode);
    const formatted = Math.abs(amount).toLocaleString(intlLocale);
    const prefix = amount < 0 ? '-' : '';
    return `${prefix}${symbol} ${formatted}`;
  }
}

/** Number only (no currency code) — use in tight table cells. */
export function formatAmount(amount: number, locale?: string) {
  const lang = normalizeLanguage(locale);
  const intlLocale = lang === 'ur' ? 'ur-PK' : 'en-US';
  return new Intl.NumberFormat(intlLocale, { maximumFractionDigits: 0 }).format(amount);
}

/** Compact amount for category tiles / pickers (e.g. 12.5k, 1.2L). */
export function formatCompactAmount(amount: number, locale?: string) {
  const n = Number(amount) || 0;
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  const lang = normalizeLanguage(locale);
  if (abs >= 100_000) {
    const val = abs / 100_000;
    return `${sign}${val >= 10 ? val.toFixed(0) : val.toFixed(1)}L`;
  }
  if (abs >= 1000) {
    const val = abs / 1000;
    return `${sign}${val >= 10 ? val.toFixed(0) : val.toFixed(1)}k`;
  }
  return `${sign}${formatAmount(abs, lang)}`;
}

/** @deprecated Use formatMoney */
export function formatPKR(amount: number, locale?: string) {
  return formatMoney(amount, 'PKR', locale);
}

export function formatPercent(value: number) {
  return `${value}%`;
}

/**
 * Formats in the user's display currency. Pass `from` (the currency a stored amount was
 * entered in) to convert it with live rates first; omit it for amounts already in display currency.
 */
export function useFormatMoney() {
  const { i18n } = useTranslation();
  const { user } = useAuth();
  const { convert } = useFx();
  const code = user?.currency || 'PKR';
  return (amount: number, from?: string) =>
    formatMoney(from ? convert(amount, from, code) : amount, code, i18n.language);
}

/** Formats in the item's own currency (no conversion) — for loans/goals, where payments are entered in that currency. */
export function useFormatOwn() {
  const { i18n } = useTranslation();
  const { user } = useAuth();
  const fallback = user?.currency || 'PKR';
  return (amount: number, currency?: string) =>
    formatMoney(amount, (currency || fallback).toUpperCase(), i18n.language);
}

/** Kept for compatibility — uses the user's selected currency */
export const useFormatPKR = useFormatMoney;

export function formatTransactionDate(date: Date | string, locale?: string) {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString(localeForLanguage(locale), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatTransactionTime(date: Date | string, locale?: string) {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleTimeString(localeForLanguage(locale), {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function combineDateAndTime(datePart: Date, timePart: Date) {
  const combined = new Date(datePart);
  combined.setHours(timePart.getHours(), timePart.getMinutes(), 0, 0);
  return combined;
}
