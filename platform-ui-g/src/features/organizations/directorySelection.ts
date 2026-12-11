import type { Organization, OrganizationPage } from './api';
import type { LoadState } from './OrganizationsWorkspace';

/** currentSelection не подставляет прежнюю projection в новый API scope.
 * Пустой результат поиска не является отсутствием выбранной организации. */
export function currentSelection(selectedID: string, page: LoadState<OrganizationPage>, selected: LoadState<Organization[]>): LoadState<Organization[]> {
  if (!selectedID) return page.status === 'ready' ? { status: 'ready', value: [] } : page;
  if (selected.status === 'ready' && selected.value[0]?.id !== selectedID) return { status: 'loading' };
  return selected;
}
