import { useEffect, useRef, useState } from 'react';
import { getPOSBehavior, kitchenPrintTimingSchema, updatePOSBehavior, type KitchenPrintTiming, type POSBehavior } from '../organization';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { useDraftGuard } from '../../shared/navigation/DraftGuard';
import Button from '../../shared/ui/Button';
import Field, { fieldControlClass } from '../../shared/ui/Field';
import SafeErrorBanner from '../../shared/ui/SafeErrorBanner';
import LoadingSkeleton from '../../shared/ui/LoadingSkeleton';

type Draft = { timing: KitchenPrintTiming | ''; roleLayouts: boolean };
const timings = kitchenPrintTimingSchema.options;

function toDraft(value: POSBehavior): Draft {
  return { timing: value.kitchen_print_timing ?? '', roleLayouts: value.role_layouts_enabled };
}

// POS-поведение ресторана. kitchen_print_timing синхронизируется с кассами с
// приоритетом кассы, поэтому экран показывает фактический источник значения.
// Флаг раскладки принадлежит Cloud. Сохранение защищено ревизией (CAS).
export default function RestaurantPOSBehaviorSettings({ restaurantId, canManage, canKitchen }: { restaurantId: string; canManage: boolean; canKitchen: boolean }) {
  const { t, locale } = useI18n();
  const mutation = useRef(false);
  const [behavior, setBehavior] = useState<POSBehavior | null>(null);
  const [draft, setDraft] = useState<Draft>({ timing: '', roleLayouts: false });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const dirty = Boolean(behavior && (draft.roleLayouts !== behavior.role_layouts_enabled || (canKitchen && draft.timing && draft.timing !== behavior.kitchen_print_timing)));
  useDraftGuard(dirty, () => { if (behavior) setDraft(toDraft(behavior)); });

  useEffect(() => {
    let current = true;
    setLoading(true); setError(null);
    void getPOSBehavior(restaurantId).then(value => { if (current) { setBehavior(value); setDraft(toDraft(value)); } })
      .catch(cause => { if (current) setError(cause); }).finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [restaurantId]);

  useEffect(() => {
    if (!canKitchen) setDraft(current => ({ ...current, timing: behavior?.kitchen_print_timing ?? '' }));
  }, [canKitchen, behavior]);

  async function save() {
    if (!canManage || !behavior || !dirty || saving || mutation.current) return;
    mutation.current = true; setSaving(true); setError(null);
    try {
      const payload: Parameters<typeof updatePOSBehavior>[1] = { expected_revision: behavior.revision };
      if (canKitchen && draft.timing && draft.timing !== behavior.kitchen_print_timing) payload.kitchen_print_timing = draft.timing;
      if (draft.roleLayouts !== behavior.role_layouts_enabled) payload.role_layouts_enabled = draft.roleLayouts;
      const saved = await updatePOSBehavior(restaurantId, payload);
      setBehavior(saved); setDraft(toDraft(saved));
    } catch (cause) {
      setError(cause);
      // После конфликта ревизии перечитываем фактическое состояние, черновик оператора сохраняется.
      void getPOSBehavior(restaurantId).then(setBehavior).catch(() => undefined);
    } finally { mutation.current = false; setSaving(false); }
  }

  if (loading) return <LoadingSkeleton cards={1} />;
  const changedAt = behavior?.kitchen_print_timing_changed_at ? new Date(behavior.kitchen_print_timing_changed_at).toLocaleString(locale) : '';
  const source = !behavior?.kitchen_print_timing ? t('posBehavior.notReported')
    : behavior.kitchen_print_timing_source === 'edge' ? t('posBehavior.sourceEdge').replace('{node}', behavior.kitchen_print_timing_node_device_id ?? '').replace('{time}', changedAt)
    : t('posBehavior.sourceCloud').replace('{time}', changedAt);
  const disabled = !canManage || saving || !behavior;

  return <section className="ring-section space-y-4" aria-labelledby="pos-behavior-title">
    <div><h3 id="pos-behavior-title">{t('posBehavior.title')}</h3><p className="mt-1 text-xs text-pos-text-secondary">{t('posBehavior.description')}</p></div>
    {error ? <SafeErrorBanner error={error} /> : null}
    {canKitchen ? <><Field label={t('posBehavior.kitchenPrintTiming')} htmlFor="pos-behavior-kitchen-print-timing">
      <select id="pos-behavior-kitchen-print-timing" className={fieldControlClass()} disabled={disabled} value={draft.timing}
        onChange={event => setDraft(value => ({ ...value, timing: event.target.value as KitchenPrintTiming }))}>
        {!draft.timing ? <option value="" disabled>{t('posBehavior.notReported')}</option> : null}
        {timings.map(value => <option key={value} value={value}>{t(`posBehavior.timings.${value}`)}</option>)}
      </select>
    </Field>
    <p className="text-xs text-pos-text-secondary" data-testid="pos-behavior-source">{source}</p>
    <p className="border-l-2 border-pos-accent bg-pos-accent-soft p-3 text-xs text-pos-text-secondary">{t('posBehavior.edgePriority')}</p></> : null}
    <label className="flex items-start gap-2">
      <input type="checkbox" className="mt-1" checked={draft.roleLayouts} disabled={disabled} onChange={event => setDraft(value => ({ ...value, roleLayouts: event.target.checked }))} />
      <span><span className="block text-sm text-pos-text-primary">{t('posBehavior.roleLayouts')}</span><span className="block text-xs text-pos-text-secondary">{t('posBehavior.roleLayoutsHint')}</span></span>
    </label>
    {canManage ? <Button variant="primary" disabled={!dirty || saving} onClick={() => void save()}>{t('posBehavior.save')}</Button>
      : <p className="text-xs text-pos-text-secondary">{t('posBehavior.readOnly')}</p>}
  </section>;
}
