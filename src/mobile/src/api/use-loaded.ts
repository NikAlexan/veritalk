import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import type { ApiResult } from '@/api/client';
import type { Page } from '@/api/types';

type Loaded<Data> = { data: Data | null; problem: string | null; reload: () => void };

/**
 * Loads something each time the screen comes into view, and on `reload`. `load` must stay the same
 * function between renders.
 */
export function useLoaded<Data>(load: () => Promise<ApiResult<Data>>): Loaded<Data> {
  const [data, setData] = useState<Data | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  // Only the newest request may change the state.
  const newest = useRef(0);

  const reload = useCallback(async () => {
    const number = ++newest.current;
    const result = await load();
    if (number !== newest.current) return;
    if (result.ok) setData(result.data);
    setProblem(result.ok ? null : result.code);
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      void reload();
      return () => {
        newest.current += 1;
      };
    }, [reload]),
  );

  return { data, problem, reload: () => void reload() };
}

type Paged<Item> = {
  /** Null until the first page is there. */
  items: Item[] | null;
  problem: string | null;
  loading: boolean;
  /** The user asked for the newest list. */
  refreshing: boolean;
  hasMore: boolean;
  loadMore: () => void;
  reload: () => void;
};

/** A list that loads page by page, and from the start each time the screen comes into view. */
export function usePages<Item>(
  loadPage: (cursor: string | null) => Promise<ApiResult<Page<Item>>>,
): Paged<Item> {
  const [items, setItems] = useState<Item[] | null>(null);
  const [next, setNext] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  // Only the newest request may change the list.
  const newest = useRef(0);

  const load = useCallback(
    async (cursor: string | null) => {
      const number = ++newest.current;
      setLoading(true);
      const result = await loadPage(cursor);
      if (number !== newest.current) return;
      setLoading(false);
      setRefreshing(false);
      setProblem(result.ok ? null : result.code);
      if (!result.ok) return;
      const page = result.data;
      setItems((shown) => (cursor === null ? page.items : [...(shown ?? []), ...page.items]));
      setNext(page.next);
    },
    [loadPage],
  );

  useFocusEffect(
    useCallback(() => {
      void load(null);
      return () => {
        newest.current += 1;
      };
    }, [load]),
  );

  return {
    items,
    problem,
    loading,
    refreshing,
    hasMore: next !== null,
    loadMore: () => {
      if (next !== null && !loading) void load(next);
    },
    reload: () => {
      setRefreshing(true);
      void load(null);
    },
  };
}
