import { useMemo } from 'react';
import { useI18n } from '../../shared/i18n/I18nProvider';
import EntityLookup from '../../shared/ui/EntityLookup';
import { findTimezoneEntry, formatUtcOffset, useTimezoneCatalog, type TimezoneEntry } from './timezones';

// Пункт списка: запись справочника или сохранённая зона вне справочника,
// которую нельзя выбрать заново, но нужно показать без перезаписи.
type TimezoneOption = { key: string; entry: TimezoneEntry | null; zone: string };

/** Подпись записи справочника: "UTC+07:00 · Asia/Jakarta", для DST — с пометкой. */
export function timezoneEntryLabel(entry: TimezoneEntry, t: (key: string) => string) {
  const base = `${formatUtcOffset(entry.standard_offset_minutes)} · ${entry.primary}`;
  return entry.observes_dst ? `${base} · ${t('timezoneCatalog.dst')}` : base;
}

/** Подпись сохранённой IANA-зоны в общем формате справочника. */
export function timezoneValueLabel(entries: readonly TimezoneEntry[], zone: string, t: (key: string) => string) {
  const entry = findTimezoneEntry(entries, zone);
  return entry ? timezoneEntryLabel(entry, t) : zone;
}

/** Подсказка с дополнительными IANA-именами записи. */
export function timezoneAliasesText(entry: TimezoneEntry, t: (key: string) => string) {
  return entry.aliases.length ? t('timezoneCatalog.aliases').replace('{names}', entry.aliases.join(', ')) : undefined;
}

type Props = {
  id: string;
  label: string;
  value: string;
  onChange: (zone: string) => void;
  disabled?: boolean;
};

/**
 * Выбор часового пояса из серверного справочника. Сохраняется IANA-имя:
 * основное имя выбранной записи. Если текущее значение — дополнительное имя
 * той же записи, оно не перезаписывается.
 */
export default function TimezoneSelect({ id, label, value, onChange, disabled = false }: Props) {
  const { t } = useI18n();
  const { entries, loading, error } = useTimezoneCatalog();
  const options = useMemo<TimezoneOption[]>(() => {
    const list = entries.map((entry) => ({ key: entry.id, entry, zone: entry.primary }));
    const current = value.trim();
    if (current && !loading && !findTimezoneEntry(entries, current)) return [{ key: `current:${current}`, entry: null, zone: current }, ...list];
    return list;
  }, [entries, loading, value]);
  // Без загруженного справочника нельзя утверждать, что зона вне него.
  const outsideLabel = error ? '' : ` · ${t('timezoneCatalog.outside')}`;
  const selected = options.find((option) => option.entry ? option.entry.primary === value || option.entry.aliases.includes(value) : option.zone === value) ?? null;
  const text = (option: TimezoneOption) => option.entry ? timezoneEntryLabel(option.entry, t) : `${option.zone}${outsideLabel}`;

  return (
    <EntityLookup<TimezoneOption>
      id={id}
      value={selected}
      items={options}
      getKey={(option) => option.key}
      getTextValue={text}
      getSearchText={(option) => `${text(option)} ${option.entry?.aliases.join(' ') ?? ''}`}
      getItemDescription={(option) => option.entry ? timezoneAliasesText(option.entry, t) : undefined}
      isItemDisabled={(option) => option.entry === null}
      onChange={(option) => {
        if (!option?.entry) return;
        // Повторный выбор записи текущей зоны сохраняет исходное IANA-имя.
        if (option.entry.primary === value || option.entry.aliases.includes(value)) return;
        onChange(option.entry.primary);
      }}
      maxResults={options.length}
      placeholder={t('timezoneCatalog.placeholder')}
      inputLabel={label}
      openLabel={t('entityLookup.open')}
      featuredLabel={t('entityLookup.featured')}
      resultsLabel={t('entityLookup.results')}
      loadingLabel={t('entityLookup.loading')}
      emptyLabel={t('entityLookup.empty')}
      error={error ? t('timezoneCatalog.loadFailed') : undefined}
      loading={loading}
      disabled={disabled}
    />
  );
}
