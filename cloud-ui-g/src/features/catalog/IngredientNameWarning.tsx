import type { CatalogItem } from './schemas';
import { useI18n } from '../../shared/i18n/I18nProvider';

export function IngredientNameWarning({ id, items }: { id: string; items: CatalogItem[] }) {
  const { t } = useI18n();
  if (items.length === 0) return null;
  return (
    <div id={id} role="status" className="mt-2 text-sm text-pos-text-secondary">
      <p>{t('catalog.items.fields.duplicateNameWarning')}</p>
      <ul className="mt-1 space-y-1 break-words">
        {items.map(item => <li key={item.id}>{item.name} · {t('catalog.items.fields.sku')}: {item.sku || '—'} · {t('catalog.items.fields.baseUnit')}: {item.base_unit || '—'}</li>)}
      </ul>
    </div>
  );
}
