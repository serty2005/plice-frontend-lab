import { useEffect, useState } from 'react';
import { getOrganization, getOrganizationPage, type Organization, type OrganizationPage, type OrganizationPageQuery } from './api';
import type { LoadState } from './OrganizationsWorkspace';
import { currentSelection } from './directorySelection';

/** useOrganizationDirectory разделяет страницу поиска и exact выбранный scope.
 * Переход по страницам не меняет организацию и не подгружает остальные страницы. */
export function useOrganizationDirectory(enabled: boolean, actorID: string, refresh: number, selectedID: string, selectDefault: (id: string) => void) {
  const paging = useOrganizationPaging();
  const [reload, setReload] = useState(0);
  const page = useOrganizationChoices(enabled, actorID, refresh, reload, paging.query, selectDefault);
  const selected = useSelectedOrganization(enabled, actorID, selectedID, page);
  return {
    ...paging, page, organizations: currentSelection(selectedID, page, selected),
    refresh: () => { paging.search(paging.query.q || ''); setReload((value) => value + 1); },
  };
}

function useOrganizationPaging() {
  const [query, setQuery] = useState<OrganizationPageQuery>({ limit: 25 });
  const [cursors, setCursors] = useState<string[]>([]);
  return {
    query, pageNumber: cursors.length + 1,
    search: (q: string) => { setCursors([]); setQuery({ limit: 25, q: q.trim() }); },
    previous: () => {
      setQuery((current) => ({ ...current, cursor: cursors.at(-1) || undefined }));
      setCursors((current) => current.slice(0, -1));
    },
    next: (cursor: string) => {
      setCursors((current) => [...current, query.cursor || '']);
      setQuery((current) => ({ ...current, cursor }));
    },
  };
}

function useOrganizationChoices(enabled: boolean, actorID: string, refresh: number, reload: number, query: OrganizationPageQuery, selectDefault: (id: string) => void) {
  const [snapshot, setSnapshot] = useState<{ actorID: string; state: LoadState<OrganizationPage> }>({ actorID: '', state: { status: 'loading' } });
  useEffect(() => {
    if (!enabled) return;
    let ignore = false;
    const setPage = (state: LoadState<OrganizationPage>) => setSnapshot({ actorID, state });
    setPage({ status: 'loading' });
    void getOrganizationPage(query).then((value) => {
      if (ignore) return;
      setPage({ status: 'ready', value });
      if (!query.q && !query.cursor && value.organizations[0]) selectDefault(value.organizations[0].id);
    }, () => { if (!ignore) setPage({ status: 'error' }); });
    return () => { ignore = true; };
  }, [enabled, actorID, refresh, reload, query, selectDefault]);
  return snapshot.actorID === actorID ? snapshot.state : { status: 'loading' } as const;
}

function useSelectedOrganization(enabled: boolean, actorID: string, selectedID: string, page: LoadState<OrganizationPage>) {
  const [snapshot, setSnapshot] = useState<{ actorID: string; state: LoadState<Organization[]> }>({ actorID: '', state: { status: 'loading' } });
  useEffect(() => {
    if (!enabled || !selectedID) return;
    const setSelected = (state: LoadState<Organization[]>) => setSnapshot({ actorID, state });
    if (page.status === 'loading') return;
    if (page.status === 'error') { setSelected({ status: 'error' }); return; }
    const item = page.value.organizations.find((organization) => organization.id === selectedID);
    if (item) { setSelected({ status: 'ready', value: [item] }); return; }
    let ignore = false;
    setSelected({ status: 'loading' });
    void getOrganization(selectedID).then(
      (value) => { if (!ignore) setSelected({ status: 'ready', value: [value] }); },
      () => { if (!ignore) setSelected({ status: 'error' }); },
    );
    return () => { ignore = true; };
  }, [enabled, actorID, selectedID, page]);
  return snapshot.actorID === actorID ? snapshot.state : { status: 'loading' } as const;
}

/** OrganizationDirectory — ограниченное состояние picker, не полный registry. */
export type OrganizationDirectory = ReturnType<typeof useOrganizationDirectory>;
