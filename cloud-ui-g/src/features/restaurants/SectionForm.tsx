import { useEffect, useState } from 'react';
import { CatalogTag } from '../catalog';
import { FloorPlan, RestaurantSection } from '../topology';
import { Warehouse } from '../inventory';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { ApiError, mutationResultUnknown, safeErrorMessage } from '../../shared/api/errors';
import SafeErrorBanner from '../../shared/ui/SafeErrorBanner';
import Field, { fieldControlClass } from '../../shared/ui/Field';
import Button from '../../shared/ui/Button';
import InlineCreateInput from '../../shared/ui/InlineCreateInput';
import { TagModal, type TagDraft } from '../../shared/ui/ReferenceModals';
import SectionPrinters from './SectionPrinters';
import type { SectionMode } from './sectionVisibility';

export type { SectionMode } from './sectionVisibility';

export type SectionDraft = {
  name: string;
  mode: SectionMode;
  floor_plan_id: string;
  warehouse_id: string;
  effective_business_date_local: string;
  access_tag_id: string;
  is_active: boolean;
};

export const defaultSectionDraft: SectionDraft = {
  name: '',
  mode: 'hall_section',
  floor_plan_id: '',
  warehouse_id: '',
  effective_business_date_local: '',
  access_tag_id: '',
  is_active: false,
};

export function toSectionDraft(section: RestaurantSection): SectionDraft {
  return {
    name: section.name,
    mode: section.mode,
    floor_plan_id: section.floor_plan_id,
    warehouse_id: section.warehouse_id,
    effective_business_date_local: '',
    access_tag_id: section.access_tag_id,
    is_active: section.is_active,
  };
}

// SectionForm — create/edit форма секции ресторана (hall_section/kitchen_workshop/entrance).
// Активация выполняется отдельной кнопкой на карточке: форма отвечает только за свойства
// секции, а карточка показывает все backend-gates до отправки команды is_active=true.
export default function SectionForm({
  draft,
  onChange,
  sections = [],
  sectionId,
  error,
  floorPlans,
  tags,
  warehouses,
  canManageWarehouses,
  modeOptions,
  saving,
  onCreateTag,
  onCreateWarehouse,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  draft: SectionDraft;
  onChange: (draft: SectionDraft) => void;
  sections?: RestaurantSection[];
  sectionId?: string;
  error?: unknown;
  floorPlans: FloorPlan[];
  tags: CatalogTag[];
  warehouses: Warehouse[];
  canManageWarehouses: boolean;
  modeOptions: SectionMode[];
  saving: boolean;
  onCreateTag: (draft: TagDraft) => Promise<CatalogTag>;
  onCreateWarehouse: (name: string) => Promise<Warehouse>;
  submitLabel: string;
  onSubmit: () => void;
  onCancel?: () => void;
}) {
  const { t } = useI18n();
  // Все секции ресторана участвуют в занятости, включая скрытые режимы и черновики.
  const tagOwner = (tagId: string) => sections.find(section => Boolean(tagId) && section.id !== sectionId && section.access_tag_id === tagId);
  const occupied = tagOwner(draft.access_tag_id);
  const placeError = occupied
    ? `${t('errors.sectionPreparationPlaceInUse')} ${t('errors.sectionOwner')}: ${occupied.name}`
    : error instanceof ApiError && error.code === 'SECTION_PREPARATION_PLACE_IN_USE'
      ? `${safeErrorMessage(error, t)}${error.details.owner_section_name ? ` ${t('errors.sectionOwner')}: ${error.details.owner_section_name}` : ''}` : '';
  const floorPlanFieldError = error instanceof ApiError && ['FLOOR_PLAN_SECTIONS_REQUIRED', 'FLOOR_PLAN_SECTION_INVALID', 'FLOOR_PLAN_SECTION_IN_USE'].includes(error.code) ? safeErrorMessage(error, t) : '';
  const originalFloorPlanId = sections.find(section => section.id === sectionId)?.floor_plan_id ?? '';
  const warehouseFieldError = error instanceof ApiError && error.code === 'SECTION_WAREHOUSE_REQUIRED' ? safeErrorMessage(error, t) : '';
  const canSubmit = Boolean(draft.name.trim()) && !occupied;
  const activeFloorPlans = floorPlans.filter((floorPlan) => floorPlan.status !== 'archived');
  const publishedTags = tags.filter((tag) => tag.status === 'published');
  const activeWarehouses = warehouses.filter((warehouse) => warehouse.is_active);
  const [tagInput, setTagInput] = useState(() => publishedTags.find((tag) => tag.id === draft.access_tag_id)?.name ?? '');
  const [tagSaving, setTagSaving] = useState(false);
  const [tagError, setTagError] = useState('');
  const [tagDraft, setTagDraft] = useState<TagDraft | 'new' | null>(null);
  const [warehouseName, setWarehouseName] = useState('');
  const [warehouseSaving, setWarehouseSaving] = useState(false);
  const [warehouseError, setWarehouseError] = useState<unknown>(null);
  const [warehouseErrorKey, setWarehouseErrorKey] = useState<string | undefined>();

  useEffect(() => {
    setTagInput(tags.find((tag) => tag.status === 'published' && tag.id === draft.access_tag_id)?.name ?? '');
  }, [draft.access_tag_id, tags]);

  const createTag = async (nextTag: TagDraft) => {
    setTagSaving(true);
    setTagError('');
    try {
      const tag = await onCreateTag(nextTag);
      onChange({ ...draft, access_tag_id: tag.id });
      setTagInput(tag.name);
      setTagDraft(null);
    } catch {
      setTagError(t(draft.mode === 'kitchen_workshop' ? 'restaurants.sections.form.preparationPlaceCreateFailed' : 'restaurants.sections.form.entranceCreateFailed'));
    } finally {
      setTagSaving(false);
    }
  };

  const createFirstWarehouse = async () => {
    const name = warehouseName.trim();
    if (!name || warehouseSaving) return;
    setWarehouseSaving(true);
    setWarehouseError(null);
    setWarehouseErrorKey(undefined);
    try {
      const warehouse = await onCreateWarehouse(name);
      onChange({ ...draft, warehouse_id: warehouse.id });
      setWarehouseName('');
    } catch (nextError) {
      setWarehouseError(nextError);
      setWarehouseErrorKey(mutationResultUnknown(nextError) ? 'errors.mutationResultUnknown'
        : nextError instanceof ApiError && (nextError.status >= 500 || nextError.code === 'VALIDATION_FAILED') ? 'errors.warehouseCreateApplicationFailed' : undefined);
    } finally {
      setWarehouseSaving(false);
    }
  };

  return (
    <div className="space-y-3.5">
      {sectionId && draft.mode !== 'entrance' && sections.find(section => section.id === sectionId)?.restaurant_id ? <SectionPrinters restaurantId={sections.find(section => section.id === sectionId)!.restaurant_id} sectionId={sectionId} /> : null}
      <Field label={t('restaurants.sections.form.name')} htmlFor="section-name" required>
        <input
          id="section-name"
          value={draft.name}
          onChange={(event) => onChange({ ...draft, name: event.target.value })}
          className={fieldControlClass()}
        />
      </Field>

      <Field label={t('restaurants.sections.form.mode')} htmlFor="section-mode">
        <select
          id="section-mode"
          value={draft.mode}
          onChange={(event) => onChange({ ...draft, mode: event.target.value as SectionMode })}
          className={fieldControlClass()}
        >
          {modeOptions.map((mode) => (
            <option key={mode} value={mode}>{t(`restaurants.sections.modes.${mode}`)}</option>
          ))}
        </select>
      </Field>

      {draft.mode === 'hall_section' ? (
        <Field label={t('restaurants.sections.form.floorPlan')} htmlFor="section-floorPlan" hint={t('restaurants.sections.form.floorPlanHint')} error={floorPlanFieldError}>
          <select
            id="section-floorPlan"
            disabled={saving}
            aria-invalid={Boolean(floorPlanFieldError)}
            value={draft.floor_plan_id}
            onChange={(event) => onChange({ ...draft, floor_plan_id: event.target.value })}
            className={fieldControlClass()}
          >
            <option value="">{t('restaurants.sections.form.selectFloorPlan')}</option>
            {activeFloorPlans.map((floorPlan) => (
              <option key={floorPlan.id} value={floorPlan.id}>{floorPlan.name}</option>
            ))}
          </select>
          {originalFloorPlanId && draft.floor_plan_id !== originalFloorPlanId ? <p role="status" className="mt-2 text-xs text-pos-warning">{t('floor.floorPlans.moveHint')}</p> : null}
        </Field>
      ) : null}

      {draft.mode === 'kitchen_workshop' ? (
        <>
        <Field label={t('restaurants.sections.form.warehouse')} htmlFor="section-warehouse" hint={t('restaurants.sections.form.warehouseHint')} error={warehouseFieldError}>
          <select
            id="section-warehouse"
            aria-invalid={Boolean(warehouseFieldError)}
            value={draft.warehouse_id}
            onChange={(event) => onChange({ ...draft, warehouse_id: event.target.value })}
            className={fieldControlClass()}
            disabled={saving || warehouseSaving || activeWarehouses.length === 0}
          >
            <option value="">{activeWarehouses.length === 0 ? t('restaurants.sections.form.noWarehouses') : t('restaurants.sections.form.selectWarehouse')}</option>
            {activeWarehouses.map((warehouse) => (
              <option key={warehouse.id} value={warehouse.id}>
                {warehouse.name}{warehouse.is_default ? ` · ${t('restaurants.sections.form.defaultWarehouse')}` : ''}
              </option>
            ))}
          </select>
          {activeWarehouses.length === 0 ? (
            <div className="mt-2 rounded border border-pos-border bg-pos-surface-raised p-3">
              <p className="text-xs text-pos-text-secondary">
                {t(canManageWarehouses ? 'restaurants.sections.form.noWarehousesHint' : 'restaurants.sections.form.noWarehousesNoPermission')}
              </p>
              {canManageWarehouses ? (
                <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                  <input
                    id="section-warehouse-name"
                    value={warehouseName}
                    onChange={(event) => setWarehouseName(event.target.value)}
                    className={fieldControlClass()}
                    placeholder={t('restaurants.sections.form.warehouseNamePlaceholder')}
                    disabled={saving || warehouseSaving}
                  />
                  <Button
                    variant="secondary"
                    onClick={() => void createFirstWarehouse()}
                    disabled={saving || warehouseSaving || !warehouseName.trim()}
                  >
                    {warehouseSaving ? t('ui.loading') : t('restaurants.sections.form.createWarehouse')}
                  </Button>
                </div>
              ) : null}
              {warehouseError ? <SafeErrorBanner error={warehouseError} messageKey={warehouseErrorKey} /> : null}
            </div>
          ) : null}
        </Field>
        <Field label={t('restaurants.sections.form.effectiveDate')} htmlFor="section-effective-date" hint={t('restaurants.sections.form.effectiveDateHint')}>
          <input id="section-effective-date" type="date" value={draft.effective_business_date_local} onChange={(event) => onChange({ ...draft, effective_business_date_local: event.target.value })} className={fieldControlClass()} disabled={saving} />
        </Field>
        {draft.effective_business_date_local && draft.effective_business_date_local < new Date().toISOString().slice(0, 10) ? <p className="text-xs text-pos-warning">{t('restaurants.sections.form.retroactiveWarning')}</p> : null}
        </>
      ) : null}

      {draft.mode === 'entrance' || draft.mode === 'kitchen_workshop' ? (
        <Field
          label={t(draft.mode === 'kitchen_workshop' ? 'restaurants.sections.form.preparationPlace' : 'restaurants.sections.form.entrance')}
          error={placeError}
          htmlFor="section-tag"
          hint={t(draft.mode === 'kitchen_workshop' ? 'restaurants.sections.form.preparationPlaceHint' : 'restaurants.sections.form.entranceHint')}
        >
          <InlineCreateInput
            id="section-tag"
            value={tagInput}
            options={publishedTags.map((tag) => {
              const owner = tagOwner(tag.id);
              return { value: tag.name, label: owner ? `${tag.name} · ${t('errors.sectionOwner')}: ${owner.name}` : tag.code, disabled: Boolean(owner) };
            })}
            addLabel={t(draft.mode === 'kitchen_workshop' ? 'restaurants.sections.form.preparationPlaceCreate' : 'restaurants.sections.form.entranceCreate')}
            disabled={saving}
            saving={tagSaving}
            error={tagError}
            invalid={Boolean(placeError)}
            onChange={(name) => {
              setTagInput(name);
              const tag = publishedTags.find((tag) => tag.name.toLocaleLowerCase() === name.trim().toLocaleLowerCase());
              onChange({ ...draft, access_tag_id: tag?.id ?? '' });
            }}
            onAdd={() => setTagDraft({ name: tagInput.trim(), code: tagCodeFromName(tagInput), status: 'published' })}
          />
          <TagModal tag={tagDraft} open={tagDraft !== null} saving={tagSaving} error={tagError || null} onClose={() => setTagDraft(null)} onSave={createTag} />
        </Field>
      ) : null}

      <div className="flex justify-end gap-2.5">
        {onCancel ? <Button variant="secondary" onClick={onCancel} disabled={saving}>{t('restaurants.form.cancel')}</Button> : null}
        <Button variant="primary" onClick={onSubmit} disabled={saving || !canSubmit}>{submitLabel}</Button>
      </div>
    </div>
  );
}

function tagCodeFromName(name: string) {
  const code = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return code || `tag-${Date.now()}`;
}
