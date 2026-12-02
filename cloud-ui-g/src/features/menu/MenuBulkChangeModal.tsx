import { useEffect, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { bulkChangeMenuItems, listMenuItems } from './';
import { AvailabilityEditor, CatalogItem } from '../catalog';
import { Currency } from '../reference';
import { MenuItem } from './';
import { indexLinkedMenuItems } from './menuReadModel';
import { Restaurant } from '../organization';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { useDraftGuard, useNavigationGuard } from '../../shared/navigation/DraftGuard';
import Button, { IconButton } from '../../shared/ui/Button';
import Field, { fieldControlClass } from '../../shared/ui/Field';
import Modal from '../../shared/ui/Modal';
import MoneyInput from '../../shared/ui/MoneyInput';
import SafeErrorBanner from '../../shared/ui/SafeErrorBanner';
import { currencySettingsForCode } from '../../shared/utils/format';
import {
  buildBulkChangeMenuItemsPayload,
  createMenuBulkChangeDraft,
  hasMenuBulkChangeDraftErrors,
  removeMenuBulkChangeLine,
  updateMenuBulkChangeAvailability,
  updateMenuBulkChangeLine,
  validateMenuBulkChangeDraft,
  type MenuBulkChangeDraft,
} from './menuBulkChangeModel';

type Props = {
  preselectedRestaurantId: string;
  restaurants: Restaurant[];
  currencies: Currency[];
  catalogItems: CatalogItem[];
  selectedCatalogItemIds: readonly string[];
  onClose: () => void;
  onApplied: () => Promise<void>;
};

// Документ «Изменение меню» (POS-167/POS-172): панель батч-изменения
// цены/статуса выставления на продажу для нескольких позиций каталога,
// выбранных multi-select-ом в CatalogTree — выбор больше не требует
// предварительно выбранного ресторана в сайдбаре (POS-172): ресторан
// выбирается прямо в шапке документа, с подстановкой уже выбранного в
// сайдбаре, если он был. Переиспользует тот же backend-путь, что и
// одиночный MenuItemDialog (RestaurantMenuItemModal) — единственное отличие
// в том, что здесь один HTTP-вызов покрывает весь batch.
export default function MenuBulkChangeModal({
  preselectedRestaurantId,
  restaurants,
  currencies,
  catalogItems,
  selectedCatalogItemIds,
  onClose,
  onApplied,
}: Props) {
  const { t } = useI18n();
  const { requestNavigation } = useNavigationGuard();
  const eligibleRestaurants = restaurants.filter((restaurant) => restaurant.status === 'active');
  const [restaurantId, setRestaurantId] = useState(
    eligibleRestaurants.some((restaurant) => restaurant.id === preselectedRestaurantId) ? preselectedRestaurantId : '',
  );
  const selectedRestaurant = restaurants.find((restaurant) => restaurant.id === restaurantId);
  const currency = currencySettingsForCode(selectedRestaurant?.currency, currencies);
  const [saleByCatalog, setSaleByCatalog] = useState<Map<string, MenuItem>>(new Map());
  const [saleLoading, setSaleLoading] = useState(false);
  const [saleError, setSaleError] = useState<unknown>(null);
  const [draft, setDraft] = useState<MenuBulkChangeDraft>(() =>
    createMenuBulkChangeDraft(restaurantId, selectedRestaurant?.currency ?? '', catalogItems, selectedCatalogItemIds, new Map()),
  );
  const [saving, setSaving] = useState(false);
  const [applied, setApplied] = useState(false);
  const pending = useRef(false);
  const [baseline, setBaseline] = useState(draft);
  useDraftGuard(JSON.stringify(draft) !== JSON.stringify(baseline), () => setDraft(baseline));
  const close = () => { if (!pending.current) requestNavigation(onClose); };
  const [error, setError] = useState<unknown>(null);
  const errors = validateMenuBulkChangeDraft(draft);

  // Ресторан выбирается внутри панели — после подтверждения draft перечитываем,
  // какие из выбранных позиций уже выставлены на продажу в НОВОМ ресторане,
  // и пересобираем черновик заново: цена/статус ресторан-специфичны, поэтому
  // несохранённые правки не теряются при отмене смены контекста.
  useEffect(() => {
    if (!restaurantId) {
      setSaleByCatalog(new Map());
      const next = createMenuBulkChangeDraft('', '', catalogItems, selectedCatalogItemIds, new Map());
      setDraft(next); setBaseline(next); setSaleLoading(false);
      return;
    }
    let cancelled = false;
    setSaleLoading(true);
    setSaleError(null);
    listMenuItems(restaurantId)
      .then((items) => {
        if (cancelled) return;
        const nextSaleByCatalog = indexLinkedMenuItems(items);
        setSaleByCatalog(nextSaleByCatalog);
        const restaurant = restaurants.find((value) => value.id === restaurantId);
        const next = createMenuBulkChangeDraft(restaurantId, restaurant?.currency ?? '', catalogItems, selectedCatalogItemIds, nextSaleByCatalog);
        setDraft(next); setBaseline(next);
        setSaleLoading(false);
      })
      .catch((nextError) => {
        if (cancelled) return;
        setSaleError(nextError);
        setSaleLoading(false);
      });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restaurantId]);

  const submit = async () => {
    if (pending.current || applied || saleLoading || hasMenuBulkChangeDraftErrors(errors)) return;
    pending.current = true;
    setSaving(true);
    setError(null);
    try {
      await bulkChangeMenuItems(buildBulkChangeMenuItemsPayload(draft));
      // Один подтверждённый atomic batch не отправляется повторно из-за failed list refresh.
      setBaseline(draft); setApplied(true);
      await onApplied();
    } catch (nextError) {
      setError(nextError);
    } finally {
      pending.current = false;
      setSaving(false);
    }
  };

  return (
    <Modal
      width="lg"
      open
      onClose={close}
      title={t('catalogMenu.bulkChange.title')}
      closeLabel={t('catalog.shared.cancel')}
      footer={(
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={close} disabled={saving}>{t('catalog.shared.cancel')}</Button>
          <Button type="button" variant="primary" onClick={() => void submit()} disabled={saving || applied || saleLoading || hasMenuBulkChangeDraftErrors(errors)}>
            {t('catalogMenu.bulkChange.submit')}
          </Button>
        </div>
      )}
    >
      <div className="space-y-4">
        <p className="text-sm text-pos-text-secondary">{t('catalogMenu.bulkChange.description')}</p>
        <Field label={t('catalogMenu.workspace.restaurant')} htmlFor="menu-bulk-restaurant" required error={errors.restaurant ? t('catalogMenu.bulkChange.restaurantRequired') : undefined}>
          <select
            id="menu-bulk-restaurant"
            value={restaurantId}
            onChange={(event) => { const next = event.target.value; requestNavigation(() => setRestaurantId(next)); }}
            className={fieldControlClass(Boolean(errors.restaurant))}
            disabled={saving}
          >
            <option value="">{t('catalogMenu.workspace.selectRestaurant')}</option>
            {eligibleRestaurants.map((restaurant) => <option key={restaurant.id} value={restaurant.id}>{restaurant.name} · {restaurant.currency}</option>)}
          </select>
        </Field>
        {restaurantId ? <p className="text-xs font-semibold text-pos-text-muted">{currency.code}</p> : null}
        {saleError ? <SafeErrorBanner error={saleError} /> : null}
        <AvailabilityEditor
          value={draft.availabilityJson}
          onChange={(availabilityJson) => setDraft((current) => updateMenuBulkChangeAvailability(current, availabilityJson))}
          disabled={saving || !restaurantId}
        />
        {!restaurantId ? (
          <p className="text-sm text-pos-text-muted">{t('catalogMenu.bulkChange.selectRestaurantHint')}</p>
        ) : saleLoading ? (
          <p className="text-sm text-pos-text-muted">{t('ui.loading')}</p>
        ) : draft.lines.length === 0 ? (
          <p className="text-sm text-pos-text-muted">{t('catalogMenu.bulkChange.emptySelection')}</p>
        ) : (
          <div className="space-y-2">
            {draft.lines.map((line, index) => (
              <div key={line.key} className="flex flex-wrap items-center gap-3 rounded border border-pos-border bg-pos-surface-raised p-3">
                <span className="min-w-0 flex-1 truncate text-sm font-semibold text-pos-text-primary">{line.catalogItemName}</span>
                <MoneyInput
                  id={`menu-bulk-price-${line.key}`}
                  valueMinor={line.priceMinor}
                  currency={currency}
                  onChangeMinor={(priceMinor) => setDraft((current) => updateMenuBulkChangeLine(current, line.key, { priceMinor }))}
                  disabled={saving}
                />
                <label className="flex items-center gap-2 text-xs font-medium text-pos-text-secondary">
                  <input
                    type="checkbox"
                    checked={line.activeForPOS}
                    disabled={saving}
                    onChange={(event) => setDraft((current) => updateMenuBulkChangeLine(current, line.key, { activeForPOS: event.target.checked }))}
                    className="h-4 w-4 rounded border-pos-border-strong"
                  />
                  {t('catalogMenu.bulkChange.activeLabel')}
                </label>
                <IconButton
                  icon={Trash2}
                  label={t('catalogMenu.bulkChange.removeLine')}
                  disabled={saving}
                  onClick={() => setDraft((current) => removeMenuBulkChangeLine(current, line.key))}
                />
                {errors.lineErrors[index]?.price ? <p className="w-full text-xs text-pos-danger">{errors.lineErrors[index].price}</p> : null}
              </div>
            ))}
          </div>
        )}
        {error ? <SafeErrorBanner error={error} /> : null}
      </div>
    </Modal>
  );
}
