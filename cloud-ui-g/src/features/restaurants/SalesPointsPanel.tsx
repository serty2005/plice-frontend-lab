import { Plus, Save } from 'lucide-react';
import { useState } from 'react';
import { AnalyticsCategory } from '../catalog';
import { RestaurantEdgeNode } from '../terminal';
import { RestaurantTable } from '../topology';
import { useI18n } from '../../shared/i18n/I18nProvider';
import Button from '../../shared/ui/Button';
import Field, { fieldControlClass } from '../../shared/ui/Field';
import InlineCreateInput from '../../shared/ui/InlineCreateInput';
import { AnalyticsCategoryModal, type AnalyticsCategoryDraft } from '../../shared/ui/ReferenceModals';

export type SalesPointDraft = {
  name: string;
  analytics_tag: string;
  default_table_id: string;
  edge_node_device_id: string;
  is_active: boolean;
};

export const emptySalesPointDraft: SalesPointDraft = {
  name: '',
  analytics_tag: '',
  default_table_id: '',
  edge_node_device_id: '',
  is_active: true,
};

// SalesPointForm — create/edit форма точки продаж, перенесена без изменения логики
// из бывшей вкладки модалки ресторана; теперь открывается из карточной сетки
// OperationalUnitsPanel внутри общего Modal-компонента (Kit).
export default function SalesPointForm({
  draft,
  onChange,
  tables,
  devices,
  analyticsCategories,
  onCreateAnalyticsCategory,
  saving,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  draft: SalesPointDraft;
  onChange: (draft: SalesPointDraft) => void;
  tables: RestaurantTable[];
  devices: RestaurantEdgeNode[];
  analyticsCategories: AnalyticsCategory[];
  onCreateAnalyticsCategory: (values: AnalyticsCategoryDraft) => Promise<AnalyticsCategory>;
  saving: boolean;
  submitLabel: string;
  onSubmit: () => void;
  onCancel?: () => void;
}) {
  const { t } = useI18n();
  const canSubmit = Boolean(draft.name.trim() && draft.analytics_tag.trim() && draft.edge_node_device_id && (tables.length === 0 || draft.default_table_id));
  const [categoryDraft, setCategoryDraft] = useState<AnalyticsCategoryDraft | null>(null);
  const [categorySaving, setCategorySaving] = useState(false);
  const [categoryError, setCategoryError] = useState<unknown>(null);
  const activeCategories = analyticsCategories.filter((category) => category.status !== 'archived');

  const createCategory = async (values: AnalyticsCategoryDraft) => {
    setCategorySaving(true);
    setCategoryError(null);
    try {
      const created = await onCreateAnalyticsCategory(values);
      onChange({ ...draft, analytics_tag: created.code });
      setCategoryDraft(null);
    } catch (nextError) {
      setCategoryError(nextError);
    } finally {
      setCategorySaving(false);
    }
  };

  return (
    <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); onSubmit(); }}>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label={t('restaurants.salesPoints.fields.name')} htmlFor="sales-point-name" required>
          <input id="sales-point-name" value={draft.name} onChange={(event) => onChange({ ...draft, name: event.target.value })} className={fieldControlClass()} />
        </Field>
        <Field label={t('restaurants.salesPoints.fields.analyticsTag')} htmlFor="sales-point-analytics-tag" required>
          <InlineCreateInput
            id="sales-point-analytics-tag"
            value={draft.analytics_tag}
            options={activeCategories.map((category) => ({ value: category.code, label: category.name }))}
            addLabel={t('catalog.items.fields.accountingCategoryCreate')}
            onChange={(value) => onChange({ ...draft, analytics_tag: value })}
            onAdd={() => setCategoryDraft({ name: draft.analytics_tag.trim(), code: tagCodeFromName(draft.analytics_tag), status: 'published' })}
          />
          <AnalyticsCategoryModal category={categoryDraft} open={categoryDraft !== null} saving={categorySaving} error={categoryError} onClose={() => setCategoryDraft(null)} onSave={createCategory} />
        </Field>
        <Field label={t('restaurants.salesPoints.fields.edge')} htmlFor="sales-point-edge" required>
          <select id="sales-point-edge" value={draft.edge_node_device_id} onChange={(event) => onChange({ ...draft, edge_node_device_id: event.target.value })} className={fieldControlClass()}>
            <option value="">{t('restaurants.salesPoints.selectEdge')}</option>
            {devices.map((device) => (
              <option key={device.node_device_id} value={device.node_device_id}>{device.display_name || device.node_device_id}</option>
            ))}
          </select>
        </Field>
        {tables.length > 0 ? (
          <Field label={t('restaurants.salesPoints.fields.table')} htmlFor="sales-point-table" required>
            <select id="sales-point-table" value={draft.default_table_id} onChange={(event) => onChange({ ...draft, default_table_id: event.target.value })} className={fieldControlClass()}>
              <option value="">{t('restaurants.salesPoints.selectTable')}</option>
              {tables.map((table) => (
                <option key={table.id} value={table.id}>{table.name}</option>
              ))}
            </select>
          </Field>
        ) : null}
      </div>
      {onCancel ? (
        <label className="flex items-center gap-2 text-xs font-semibold text-pos-text-secondary">
          <input
            type="checkbox"
            checked={draft.is_active}
            onChange={(event) => onChange({ ...draft, is_active: event.target.checked })}
            className="h-4 w-4 rounded border-pos-border-strong text-pos-accent focus:ring-pos-accent-soft"
          />
          {t('restaurants.salesPoints.fields.active')}
        </label>
      ) : null}
      <div className="flex justify-end gap-2.5 border-t border-pos-border pt-4">
        {onCancel ? <Button variant="secondary" onClick={onCancel} disabled={saving}>{t('restaurants.form.cancel')}</Button> : null}
        <Button type="submit" variant="primary" icon={onCancel ? Save : Plus} disabled={saving || !canSubmit}>{submitLabel}</Button>
      </div>
    </form>
  );
}

export function deviceName(devices: RestaurantEdgeNode[], nodeDeviceId: string) {
  const device = devices.find((item) => item.node_device_id === nodeDeviceId);
  return device ? `${device.display_name || device.node_device_id}` : nodeDeviceId;
}

export function tableName(tables: RestaurantTable[], tableId: string) {
  return tables.find((table) => table.id === tableId)?.name || tableId;
}

function tagCodeFromName(name: string) {
  const code = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return code || `tag-${Date.now()}`;
}
