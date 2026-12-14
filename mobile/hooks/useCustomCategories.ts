import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import api from '@/lib/api';
import type { CustomCategory } from '@/components/CategorySheet';

/** The user's own categories, so lists/charts can show their chosen icon + colour. */
export function useCustomCategories() {
  const [list, setList] = useState<CustomCategory[]>([]);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      api
        .get('/categories')
        .then(({ data }) => {
          if (!cancelled && Array.isArray(data)) setList(data as CustomCategory[]);
        })
        .catch(() => undefined);
      return () => {
        cancelled = true;
      };
    }, [])
  );

  const find = useCallback(
    (name?: string) => {
      const key = (name || '').trim().toLowerCase();
      if (!key) return undefined;
      return list.find((c) => c.name.trim().toLowerCase() === key);
    },
    [list]
  );

  return { list, find };
}
