/**
 * Foreign-exchange rates (USD base) with an in-memory cache.
 * Source: open.er-api.com (free, no key; refreshed upstream about once a day).
 * We re-check at most hourly and fall back to the last good (or bundled) rates if the call fails.
 */

const SOURCE_URL = 'https://open.er-api.com/v6/latest/USD';
const TTL_MS = 60 * 60 * 1000;
const FETCH_TIMEOUT_MS = 6000;

/** Rough fallback so conversion still works if the provider is unreachable. */
const FALLBACK_RATES = {
  USD: 1, EUR: 0.92, GBP: 0.79, PKR: 278, INR: 83.5, AED: 3.6725, SAR: 3.75, QAR: 3.64,
  KWD: 0.307, BHD: 0.376, OMR: 0.385, CNY: 7.2, JPY: 150, KRW: 1350, AUD: 1.52, CAD: 1.36,
  CHF: 0.88, SEK: 10.5, NOK: 10.6, DKK: 6.9, NZD: 1.65, SGD: 1.34, HKD: 7.8, MYR: 4.7,
  THB: 35.5, IDR: 15800, PHP: 56, VND: 24500, BDT: 110, LKR: 300, NPR: 133, TRY: 32,
  RUB: 92, PLN: 4, ZAR: 18.5, NGN: 1500, EGP: 48, BRL: 5.1, MXN: 17, ARS: 900,
};

let cache = null; // { rates, updatedAt (ms), fetchedAt (ms), source }
let inflight = null;

async function fetchRates() {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(SOURCE_URL, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`FX http ${res.status}`);
    const json = await res.json();
    if (json?.result !== 'success' || !json.rates || typeof json.rates !== 'object') {
      throw new Error('FX bad payload');
    }
    const rates = {};
    for (const [code, value] of Object.entries(json.rates)) {
      const n = Number(value);
      if (/^[A-Z]{3}$/.test(code) && Number.isFinite(n) && n > 0) rates[code] = n;
    }
    if (!rates.USD) rates.USD = 1;
    return {
      rates,
      updatedAt: (Number(json.time_last_update_unix) || Date.now() / 1000) * 1000,
      fetchedAt: Date.now(),
      source: 'live',
    };
  } finally {
    clearTimeout(timer);
  }
}

/** { rates, updatedAt (ISO), source } — USD-based. Never throws. */
export async function getRates() {
  const fresh = cache && Date.now() - cache.fetchedAt < TTL_MS;
  if (!fresh) {
    if (!inflight) {
      inflight = fetchRates()
        .then((next) => {
          cache = next;
        })
        .catch(() => {
          if (!cache) {
            cache = {
              rates: FALLBACK_RATES,
              updatedAt: 0,
              // Retry again soon rather than waiting a full hour on the fallback table.
              fetchedAt: Date.now() - TTL_MS + 60 * 1000,
              source: 'fallback',
            };
          } else {
            cache = { ...cache, fetchedAt: Date.now() - TTL_MS + 5 * 60 * 1000 };
          }
        })
        .finally(() => {
          inflight = null;
        });
    }
    await inflight;
  }
  return {
    rates: cache.rates,
    updatedAt: cache.updatedAt ? new Date(cache.updatedAt).toISOString() : null,
    source: cache.source,
  };
}

/** Convert `amount` between currencies using a USD-based rates table. Unknown codes pass through unchanged. */
export function convert(amount, from, to, rates) {
  const n = Number(amount) || 0;
  const a = String(from || '').toUpperCase();
  const b = String(to || '').toUpperCase();
  if (!a || !b || a === b) return n;
  const ra = rates[a];
  const rb = rates[b];
  if (!ra || !rb) return n;
  return (n / ra) * rb;
}

export function normalizeCurrency(value, fallback = '') {
  const code = typeof value === 'string' ? value.trim().toUpperCase() : '';
  return /^[A-Z]{3}$/.test(code) ? code : fallback;
}
