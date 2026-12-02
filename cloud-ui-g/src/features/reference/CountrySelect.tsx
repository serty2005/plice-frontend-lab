import { useMemo } from 'react';
import { useI18n } from '../../shared/i18n/I18nProvider';
import EntityLookup from '../../shared/ui/EntityLookup';

type Props = {
  id: string;
  value: string;
  codes: readonly string[];
  loading: boolean;
  onChange: (code: string) => void;
  disabled?: boolean;
};

type CountryOption = { code: string; label: string };

export default function CountrySelect({ id, value, codes, loading, onChange, disabled = false }: Props) {
  const { t, locale } = useI18n();
  const options = useMemo<CountryOption[]>(() => {
    const names = new Intl.DisplayNames(locale, { type: 'region' });
    const available = value && !codes.includes(value) ? [value, ...codes] : codes;
    return available.map((code) => ({ code, label: `${code} · ${names.of(code) ?? code}` }));
  }, [codes, locale, value]);

  const selected = options.find((o) => o.code === value) ?? null;

  return (
    <EntityLookup<CountryOption>
      id={id}
      value={selected}
      items={options}
      getKey={(o) => o.code}
      getTextValue={(o) => o.label}
      onChange={(o) => { if (o) onChange(o.code); }}
      placeholder={t('restaurants.form.countryPlaceholder')}
      loading={loading}
      maxResults={options.length}
      inputLabel={t('restaurants.form.country')}
      openLabel={t('entityLookup.open')}
      featuredLabel={t('entityLookup.featured')}
      resultsLabel={t('entityLookup.results')}
      loadingLabel={t('entityLookup.loading')}
      emptyLabel={t('entityLookup.empty')}
      disabled={disabled}
    />
  );
}
