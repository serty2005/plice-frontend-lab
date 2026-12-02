import { useEffect, useState } from 'react';

interface CursorQuery {
  cursor?: string;
}

/** CursorPageState не сохраняет старые rows при новом query или ошибке чтения. */
export type CursorPageState<T> = { status: 'loading' } | { status: 'ready'; value: T } | { status: 'error' };

/** useCursorPage хранит только посещённые cursor и игнорирует late responses.
 * Load должен быть stable; target change требует key/remount у scoped consumer. */
export function useCursorPage<Q extends CursorQuery, P extends { nextCursor: string }>(loadPage: (query: Q) => Promise<P>, initialQuery: Q, enabled = true) {
  const [query, setQuery] = useState<Q>(() => ({ ...initialQuery }));
  const [search, setSearch] = useState('');
  const [cursors, setCursors] = useState<string[]>([]);
  const [refreshCount, setRefreshCount] = useState(0);
  const [state, setState] = useState<CursorPageState<P>>({ status: 'loading' });
  useEffect(() => {
    if (!enabled) return;
    let ignore = false;
    setState({ status: 'loading' });
    // Cleanup StrictMode успевает отменить чтение до отправки запроса.
    queueMicrotask(() => {
      if (ignore) return;
      void loadPage(query).then(
        (value) => { if (!ignore) setState({ status: 'ready', value }); },
        () => { if (!ignore) setState({ status: 'error' }); },
      );
    });
    return () => { ignore = true; };
  }, [enabled, loadPage, query, refreshCount]);
  const reset = (update: Partial<Q>) => {
    setCursors([]);
    setQuery((current) => ({ ...current, ...update, cursor: undefined }));
  };
  const refresh = () => { reset({}); setRefreshCount((value) => value + 1); };
  const previous = () => {
    setQuery((current) => ({ ...current, cursor: cursors.at(-1) || undefined }));
    setCursors((current) => current.slice(0, -1));
  };
  const next = () => {
    if (state.status !== 'ready' || !state.value.nextCursor) return;
    setCursors((current) => [...current, query.cursor || '']);
    setQuery((current) => ({ ...current, cursor: state.value.nextCursor }));
  };
  return { state, query, search, setSearch, reset, refresh, previous, next, page: cursors.length + 1, busy: state.status === 'loading' };
}
