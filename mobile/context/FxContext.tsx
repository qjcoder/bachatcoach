import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

const STORAGE_KEY = 'fx:rates:v1';
const REFRESH_MS = 30 * 60 * 1000;

type Rates = Record<string, number>;

type FxContextType = {
  /** True once a rate table (live or cached) is loaded. */
  ready: boolean;
  updatedAt: string | null;
  source: 'live' | 'fallback' | 'cache' | null;
  refresh: () => Promise<void>;
  /** Units of `to` per 1 `from` (null when a rate is unknown). */
  rate: (from?: string, to?: string) => number | null;
  /** Convert `amount` from → to (`to` defaults to the user's currency). Unknown rates pass through. */
  convert: (amount: number, from?: string, to?: string) => number;
};

const FxContext = createContext<FxContextType | null>(null);

export function FxProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const base = (user?.currency || 'PKR').toUpperCase();
  const [rates, setRates] = useState<Rates | null>(null);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [source, setSource] = useState<FxContextType['source']>(null);
  const inflight = useRef<Promise<void> | null>(null);
  const signedIn = Boolean(user);

  // Last known rates render instantly while the network call is in flight.
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const saved = JSON.parse(raw) as { rates?: Rates; updatedAt?: string | null };
        if (saved?.rates) {
          setRates((cur) => cur ?? saved.rates!);
          setUpdatedAt((cur) => cur ?? saved.updatedAt ?? null);
          setSource((cur) => cur ?? 'cache');
        }
      })
      .catch(() => undefined);
  }, []);

  const refresh = useCallback(async () => {
    if (inflight.current) return inflight.current;
    inflight.current = (async () => {
      try {
        const { data } = await api.get('/fx/rates', { headers: { 'X-Bypass-Cache': '1' } });
        if (data?.rates && typeof data.rates === 'object') {
          setRates(data.rates as Rates);
          setUpdatedAt(data.updatedAt ?? null);
          setSource(data.source === 'fallback' ? 'fallback' : 'live');
          AsyncStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({ rates: data.rates, updatedAt: data.updatedAt ?? null })
          ).catch(() => undefined);
        }
      } catch {
        /* keep whatever we have */
      } finally {
        inflight.current = null;
      }
    })();
    return inflight.current;
  }, []);

  useEffect(() => {
    if (!signedIn) return;
    void refresh();
    const timer = setInterval(() => void refresh(), REFRESH_MS);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [signedIn, refresh]);

  const rate = useCallback(
    (from?: string, to?: string) => {
      const a = (from || base).toUpperCase();
      const b = (to || base).toUpperCase();
      if (a === b) return 1;
      if (!rates || !rates[a] || !rates[b]) return null;
      return rates[b] / rates[a];
    },
    [rates, base]
  );

  const convert = useCallback(
    (amount: number, from?: string, to?: string) => {
      const n = Number(amount) || 0;
      const r = rate(from, to);
      return r == null ? n : n * r;
    },
    [rate]
  );

  const value = useMemo<FxContextType>(
    () => ({ ready: Boolean(rates), updatedAt, source, refresh, rate, convert }),
    [rates, updatedAt, source, refresh, rate, convert]
  );

  return <FxContext.Provider value={value}>{children}</FxContext.Provider>;
}

export function useFx() {
  const ctx = useContext(FxContext);
  if (!ctx) throw new Error('useFx must be used within FxProvider');
  return ctx;
}
