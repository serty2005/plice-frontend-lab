import { useState } from 'react';
import type { OrganizationDirectory } from './useOrganizationDirectory';
import { useI18n } from '../../shared/i18n/I18nProvider';

/** OrganizationPicker сохраняет выбранный exact scope вне текущей страницы поиска. */
export function OrganizationPicker({ directory, selectedID, onSelect }: {
  directory: OrganizationDirectory;
  selectedID: string;
  onSelect: (id: string) => void;
}) {
  const { t } = useI18n();
  const [search, setSearch] = useState('');
  const { page, organizations } = directory;
  const selected = organizations.status === 'ready' ? organizations.value[0] : undefined;
  const rows = page.status === 'ready' ? page.value.organizations : [];
  const options = selected && !rows.some((row) => row.id === selected.id) ? [selected, ...rows] : rows;
  return <div className="organization-picker" role="group" aria-label={t('shell.organization')}>
    <form onSubmit={(event) => { event.preventDefault(); directory.search(search); }}>
      <label><span className="organization-picker-label">{t('platformRegistry.search')}</span>
        <input type="search" maxLength={160} value={search} onChange={(event) => setSearch(event.target.value)} />
      </label>
      <button type="submit" className="platform-secondary-action button-sm">{t('platformRegistry.find')}</button>
    </form>
    <label><span className="organization-picker-label">{t('shell.organization')}</span>
      <select value={selectedID} disabled={page.status !== 'ready' || options.length === 0} onChange={(event) => onSelect(event.target.value)}>
        {!options.some((item) => item.id === selectedID) && <option value={selectedID} disabled>{t('organizations.choose')}</option>}
        {options.map((organization) => <option key={organization.id} value={organization.id}>{organization.name}</option>)}
      </select>
    </label>
    <OrganizationPickerState directory={directory} />
    <OrganizationPickerNavigation directory={directory} />
  </div>;
}

function OrganizationPickerState({ directory }: { directory: OrganizationDirectory }) {
  const { t } = useI18n();
  const { page } = directory;
  if (page.status === 'loading') return <p role="status">{t('organizations.loading')}</p>;
  if (page.status === 'error') return <p role="alert">{t('platformRegistry.readError')}</p>;
  return <p role="status">{t('platformRegistry.pageSummary', { count: page.value.organizations.length, total: page.value.total, page: directory.pageNumber })}</p>;
}

function OrganizationPickerNavigation({ directory }: { directory: OrganizationDirectory }) {
  const { t } = useI18n();
  const { page } = directory;
  const busy = page.status === 'loading';
  return (
    <div className="organization-picker-pages">
      <button type="button" aria-label={t('organizations.previousPage')} className="platform-secondary-action button-sm" disabled={busy || directory.pageNumber === 1} onClick={directory.previous}>{t('platformRegistry.previous')}</button>
      <button type="button" aria-label={t('organizations.nextPage')} className="platform-secondary-action button-sm" disabled={page.status !== 'ready' || !page.value.nextCursor} onClick={() => { if (page.status === 'ready') directory.next(page.value.nextCursor); }}>{t('platformRegistry.next')}</button>
      <button type="button" className="platform-secondary-action button-sm" disabled={busy} onClick={directory.refresh}>{t('implementation.reload')}</button>
    </div>
  );
}
