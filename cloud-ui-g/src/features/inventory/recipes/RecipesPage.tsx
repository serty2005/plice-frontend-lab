import RecipesTab from './RecipesTab';
import { useI18n } from '../../../shared/i18n/I18nProvider';
import EmptyState from '../../../shared/ui/EmptyState';

/** Отдельная адресуемая рабочая область техкарт с явным ресторанным scope. */
export default function RecipesPage({ restaurantId, initialRecipeOwnerId, onInitialRecipeOwnerConsumed }: {
  restaurantId: string;
  initialRecipeOwnerId?: string;
  onInitialRecipeOwnerConsumed?: () => void;
}) {
  const { t } = useI18n();
  if (!restaurantId) return <EmptyState title={t('reports.restaurantRequiredTitle')} description={t('reports.restaurantRequiredDescription')} />;
  return <div className="min-w-0 space-y-4">
    <h2 className="sr-only">{t('inventory.tabs.recipes')}</h2>
    <RecipesTab restaurantId={restaurantId} initialOwnerCatalogItemId={initialRecipeOwnerId} onInitialOwnerConsumed={onInitialRecipeOwnerConsumed} />
  </div>;
}
