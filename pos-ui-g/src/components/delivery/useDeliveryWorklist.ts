import { useCallback, useEffect, useRef, useState } from 'react';

import type { createApiClient, POSInvalidationEvent, POSInvalidationScope } from '../../shared/api/client';
import type { DeliverySettings, WorklistItem, WorklistPage, WorklistQuery } from '../../shared/api/deliverySchemas';
import { chipQuery, type Chip } from './worklistLogic';

type Api = Pick<ReturnType<typeof createApiClient>, 'getDeliveryWorklist' | 'getDeliverySettings'>;
type Subscribe = (scopes: POSInvalidationScope[], handler: (event: POSInvalidationEvent) => void) => () => void;

// Транспортные интервалы обмена с Edge, а не бизнес-пороги: размер страницы, сглаживание всплеска
// invalidation-событий, ввод поиска и резервный опрос при потере SSE.
const PAGE_SIZE = 30;
const PAGE_LIMIT = 100;
const SEARCH_DEBOUNCE_MS = 300;
const REFRESH_DEBOUNCE_MS = 250;
const FALLBACK_REFRESH_MS = 30_000;

export type WorklistFilters = {
  chip: Chip;
  mode: '' | 'delivery' | 'pickup';
  search: string;
  // Учётная дата навигации; null — по умолчанию (активные и сегодняшние закрытые).
  day: string | null;
  dateFrom?: string;
  dateTo?: string;
};

export const defaultFilters: WorklistFilters = { chip: 'all', mode: '', search: '', day: null };

/** queryFor строит запрос очереди из фильтров экрана; поиск уходит только в запросе и нигде не сохраняется. */
export function queryFor(filters: WorklistFilters, search: string, extra: Partial<WorklistQuery> = {}): WorklistQuery {
  const chip = chipQuery(filters.chip);
  return {
    states: chip.states, includeClosed: chip.includeClosed, mode: filters.mode || undefined, q: search || undefined,
    dateFrom: filters.dateFrom || filters.day || undefined, dateTo: filters.dateTo || filters.day || undefined, ...extra,
  };
}

const keyOf = (item: WorklistItem) => `${item.kind}:${item.id}`;

/**
 * useDeliveryWorklist держит очередь доставки: первую страницу, догрузку по курсору, счётчики чипов,
 * серверное время и пороги публикации. Перечитывает очередь по SSE-scope delivery/orders и резервному
 * опросу; ответы устаревших запросов отбрасываются.
 */
export function useDeliveryWorklist(api: Api, subscribe: Subscribe, enabled: boolean) {
  const [filters, setFilters] = useState<WorklistFilters>(defaultFilters);
  const [search, setSearch] = useState('');
  const [items, setItems] = useState<WorklistItem[]>([]);
  const [page, setPage] = useState<Pick<WorklistPage, 'counters' | 'business_date' | 'next_cursor'> | null>(null);
  const [settings, setSettings] = useState<DeliverySettings | null>(null);
  const [offsetMs, setOffsetMs] = useState(0);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<unknown>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const epoch = useRef(0);
  const loadedCount = useRef(0);
  const searchRef = useRef('');

  // Поиск применяется после паузы ввода, чтобы не слать запрос на каждую букву.
  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(filters.search.trim()), SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [filters.search]);

  const fetchFirst = useCallback(async (keepLoaded: boolean) => {
    const mine = ++epoch.current;
    try {
      const limit = keepLoaded ? Math.min(PAGE_LIMIT, Math.max(PAGE_SIZE, loadedCount.current)) : PAGE_SIZE;
      const result = await api.getDeliveryWorklist(queryFor(filters, searchRef.current, { limit }));
      if (mine !== epoch.current) return;
      loadedCount.current = result.items.length;
      setItems(result.items);
      setPage({ counters: result.counters, business_date: result.business_date, next_cursor: result.next_cursor });
      setOffsetMs(Date.parse(result.server_now) - Date.now());
      setStatus('ready');
      setError(null);
    } catch (cause) {
      if (mine !== epoch.current) return;
      setStatus('error');
      setError(cause);
    }
  }, [api, filters]);

  // Смена фильтров начинает список заново; ввод поиска учитывается через search.
  useEffect(() => {
    searchRef.current = search;
    if (!enabled) return;
    loadedCount.current = 0;
    setStatus((current) => (current === 'ready' ? current : 'loading'));
    void fetchFirst(false);
  }, [enabled, fetchFirst, search]);

  const refresh = useCallback(() => fetchFirst(true), [fetchFirst]);

  const loadMore = useCallback(async () => {
    const cursor = page?.next_cursor;
    if (!cursor || loadingMore) return;
    const mine = epoch.current;
    setLoadingMore(true);
    try {
      const result = await api.getDeliveryWorklist(queryFor(filters, searchRef.current, { limit: PAGE_SIZE, cursor }));
      if (mine !== epoch.current) return;
      setItems((current) => {
        const known = new Set(current.map(keyOf));
        const next = [...current, ...result.items.filter((item) => !known.has(keyOf(item)))];
        loadedCount.current = next.length;
        return next;
      });
      setPage({ counters: result.counters, business_date: result.business_date, next_cursor: result.next_cursor });
      setOffsetMs(Date.parse(result.server_now) - Date.now());
    } catch (cause) {
      if (mine === epoch.current) { setStatus('error'); setError(cause); }
    } finally {
      setLoadingMore(false);
    }
  }, [api, filters, loadingMore, page?.next_cursor]);

  // Пороги и серверное время берутся из публикации Cloud; запасных значений в UI нет.
  const loadSettings = useCallback(async () => {
    try { const result = await api.getDeliverySettings(); setSettings(result); if (result.server_now) setOffsetMs(Date.parse(result.server_now) - Date.now()); } catch { setSettings(null); }
  }, [api]);
  useEffect(() => {
    void loadSettings();
    const unsubscribe = subscribe(['delivery', 'menu', 'all'], () => { void loadSettings(); });
    const timer = window.setInterval(() => { if (document.visibilityState !== 'hidden') void loadSettings(); }, FALLBACK_REFRESH_MS);
    return () => { unsubscribe(); window.clearInterval(timer); };
  }, [loadSettings, subscribe]);

  // SSE-инвалидации и резервный опрос: оба пути ведут к одному перечитыванию первой страницы.
  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;
  useEffect(() => {
    if (!enabled) return undefined;
    let timer: number | null = null;
    const schedule = () => {
      if (timer !== null) return;
      timer = window.setTimeout(() => { timer = null; void refreshRef.current(); }, REFRESH_DEBOUNCE_MS);
    };
    const unsubscribe = subscribe(['delivery', 'orders', 'all'], schedule);
    const fallback = window.setInterval(() => { if (document.visibilityState !== 'hidden') schedule(); }, FALLBACK_REFRESH_MS);
    return () => {
      unsubscribe();
      window.clearInterval(fallback);
      if (timer !== null) window.clearTimeout(timer);
    };
  }, [enabled, loadSettings, subscribe]);

  return {
    filters, setFilters, items, counters: page?.counters ?? null, businessDate: page?.business_date ?? null,
    hasMore: Boolean(page?.next_cursor), loadingMore, loadMore, refresh,
    settings, loadSettings, alerts: settings?.alerts ?? null, offsetMs, status, error, live: status === 'ready',
  };
}
