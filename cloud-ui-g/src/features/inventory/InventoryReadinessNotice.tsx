import { AlertTriangle, CheckCircle2, Circle } from 'lucide-react';

import { RestaurantSection } from '../topology';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { inventoryReadiness } from './inventoryReadiness';

export default function InventoryReadinessNotice({
  sections,
}: {
  sections: RestaurantSection[];
}) {
  const { t } = useI18n();
  const readiness = inventoryReadiness(sections);

  if (readiness.ready) return null;

  const checks = [
    {
      ready: readiness.hasActiveWorkshop,
      label: t('inventory.readiness.workshop'),
    },
    {
      ready: readiness.hasWarehouse,
      label: t('inventory.readiness.warehouse'),
    },
    {
      ready: readiness.hasRoutingTag,
      label: t('inventory.readiness.preparationPlace'),
    },
  ];

  return (
    <section
      role="status"
      aria-label={t('inventory.readiness.title')}
      className="rounded border border-pos-warning bg-pos-warning-soft p-4 text-pos-warning"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-pos-warning" aria-hidden="true" />
        <div className="min-w-0">
          <h2 className="text-sm font-semibold">{t('inventory.readiness.title')}</h2>
          <p className="mt-1 text-sm text-pos-warning">{t('inventory.readiness.description')}</p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-3">
            {checks.map((check) => (
              <li key={check.label} className="flex items-start gap-2 text-xs font-medium">
                {check.ready ? (
                  <CheckCircle2 className="mt-px h-4 w-4 shrink-0 text-pos-success" aria-hidden="true" />
                ) : (
                  <Circle className="mt-px h-4 w-4 shrink-0 text-pos-warning" aria-hidden="true" />
                )}
                <span>{check.label}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-pos-warning">{t('inventory.readiness.hint')}</p>
        </div>
      </div>
    </section>
  );
}
