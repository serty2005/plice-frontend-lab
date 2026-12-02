import { useEffect, useState } from 'react';
import { useI18n } from '../i18n/I18nProvider';
import type { LifecycleStatus } from '../types';
import Button from './Button';
import { useSubmitLock } from './useSubmitLock';
import { useDraftGuard, useNavigationGuard } from '../navigation/DraftGuard';
import Field, { fieldControlClass } from './Field';
import Modal from './Modal';
import SafeErrorBanner from './SafeErrorBanner';

type LifecycleRecord = {
  name: string;
  code: string;
  status: LifecycleStatus;
};

type ReferenceMeasurementUnit = {
  code: string;
};

type ReferenceNumeratorConfig = {
  target_type: string;
  restaurant_id: string;
  template: string;
  reset_policy: NumeratorConfigDraft['reset_policy'];
  active: boolean;
  block_size?: number | null;
  block_low_water?: number | null;
};

// Запрос и ответ превью номера: структурные типы, чтобы shared/ui не зависел от feature-слоя.
export type NumberPreviewQuery = { target_type: string; template: string; restaurant_id?: string; order_type?: 'D' | 'P' };
export type NumberPreviewResult = { code: string; short_code: string };

export type TagDraft = {
  name: string;
  code: string;
  status: LifecycleStatus;
};

export type AnalyticsCategoryDraft = {
  name: string;
  code: string;
  status: LifecycleStatus;
};

export function TagModal({ tag, open, saving, error, onClose, onSave }: { tag: LifecycleRecord | TagDraft | 'new' | null; open: boolean; saving: boolean; error: unknown; onClose: () => void; onSave: (draft: TagDraft) => Promise<void> }) {
  const { t } = useI18n();
  const runSave = useSubmitLock();
  const { requestNavigation } = useNavigationGuard();
  const close = () => { if (!saving) requestNavigation(onClose); };
  const isNew = tag === 'new' || (tag !== null && !('id' in tag));
  const [draft, setDraft] = useState<TagDraft>({ name: '', code: '', status: 'published' });
  useEffect(() => {
    setDraft(tag && tag !== 'new' ? { name: tag.name, code: tag.code, status: tag.status } : { name: '', code: '', status: 'published' });
  }, [tag]);
  const snapshot = tag && tag !== 'new' ? { name: tag.name, code: tag.code, status: tag.status } : { name: '', code: '', status: 'published' };
  useDraftGuard(open && JSON.stringify(draft) !== JSON.stringify(snapshot), () => setDraft(snapshot as TagDraft));
  return (
    <Modal open={open} onClose={close} title={isNew ? t('references.tags.modal.createTitle') : t('references.tags.modal.editTitle')} closeLabel={t('references.actions.close')} footer={(
      <>
        <Button disabled={saving} onClick={close}>{t('references.actions.cancel')}</Button>
        <Button variant="primary" disabled={saving || !draft.name.trim() || !draft.code.trim()} onClick={() => void runSave(() => onSave({ ...draft, name: draft.name.trim(), code: draft.code.trim() }))}>{saving ? t('ui.loading') : t('references.actions.save')}</Button>
      </>
    )}>
      {error ? <SafeErrorBanner error={error} /> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('references.tags.form.name')} htmlFor="reference-tag-name" required><input id="reference-tag-name" value={draft.name} disabled={saving} onChange={(event) => setDraft({ ...draft, name: event.target.value })} className={fieldControlClass()} /></Field>
        <Field label={t('references.tags.form.code')} htmlFor="reference-tag-code" required><input id="reference-tag-code" value={draft.code} disabled={saving} onChange={(event) => setDraft({ ...draft, code: event.target.value })} className={fieldControlClass()} /></Field>
        <Field label={t('references.tags.form.status')} htmlFor="reference-tag-status"><select id="reference-tag-status" value={draft.status} disabled={saving} onChange={(event) => setDraft({ ...draft, status: event.target.value as LifecycleStatus })} className={fieldControlClass()}>
          <option value="draft">{t('catalog.statuses.draft')}</option>
          <option value="published">{t('catalog.statuses.published')}</option>
          <option value="archived">{t('catalog.statuses.archived')}</option>
        </select></Field>
      </div>
    </Modal>
  );
}

export function MeasurementUnitModal({ open, saving, error, onClose, onSave, initialCode = '' }: { open: boolean; saving: boolean; error: unknown; onClose: () => void; onSave: (code: string) => Promise<void>; initialCode?: string }) {
  const { t } = useI18n();
  const runSave = useSubmitLock();
  const { requestNavigation } = useNavigationGuard();
  const close = () => { if (!saving) requestNavigation(onClose); };
  const [code, setCode] = useState('');
  useEffect(() => { if (open) setCode(initialCode); }, [initialCode, open]);
  useDraftGuard(open && code !== initialCode, () => setCode(initialCode));
  return (
    <Modal open={open} onClose={close} title={t('references.measurementUnits.modal.createTitle')} closeLabel={t('references.actions.close')} footer={<><Button disabled={saving} onClick={close}>{t('references.actions.cancel')}</Button><Button variant="primary" disabled={saving || !code.trim()} onClick={() => void runSave(() => onSave(code))}>{saving ? t('ui.loading') : t('references.actions.create')}</Button></>}>
      {error ? <SafeErrorBanner error={error} /> : null}
      <Field label={t('references.measurementUnits.form.code')} htmlFor="reference-unit-code" required hint={t('references.measurementUnits.form.codeHint')}><input id="reference-unit-code" value={code} disabled={saving} onChange={(event) => setCode(event.target.value.toLowerCase())} className={fieldControlClass()} /></Field>
    </Modal>
  );
}

export function AnalyticsCategoryModal({ category, open, saving, error, onClose, onSave }: { category: LifecycleRecord | AnalyticsCategoryDraft | 'new' | null; open: boolean; saving: boolean; error: unknown; onClose: () => void; onSave: (draft: AnalyticsCategoryDraft) => Promise<void> }) {
  const { t } = useI18n();
  const runSave = useSubmitLock();
  const { requestNavigation } = useNavigationGuard();
  const close = () => { if (!saving) requestNavigation(onClose); };
  const isNew = category === 'new' || (category !== null && !('id' in category));
  const [draft, setDraft] = useState<AnalyticsCategoryDraft>({ name: '', code: '', status: 'published' });
  useEffect(() => {
    setDraft(category && category !== 'new' ? { name: category.name, code: category.code, status: category.status } : { name: '', code: '', status: 'published' });
  }, [category]);
  const snapshot = category && category !== 'new' ? { name: category.name, code: category.code, status: category.status } : { name: '', code: '', status: 'published' };
  useDraftGuard(open && JSON.stringify(draft) !== JSON.stringify(snapshot), () => setDraft(snapshot as AnalyticsCategoryDraft));
  return (
    <Modal open={open} onClose={close} title={isNew ? t('references.analyticsCategories.modal.createTitle') : t('references.analyticsCategories.modal.editTitle')} closeLabel={t('references.actions.close')} footer={(
      <>
        <Button disabled={saving} onClick={close}>{t('references.actions.cancel')}</Button>
        <Button variant="primary" disabled={saving || !draft.name.trim() || !draft.code.trim()} onClick={() => void runSave(() => onSave({ ...draft, name: draft.name.trim(), code: draft.code.trim() }))}>{saving ? t('ui.loading') : t('references.actions.save')}</Button>
      </>
    )}>
      {error ? <SafeErrorBanner error={error} /> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('references.analyticsCategories.form.name')} htmlFor="reference-analytics-category-name" required><input id="reference-analytics-category-name" value={draft.name} disabled={saving} onChange={(event) => setDraft({ ...draft, name: event.target.value })} className={fieldControlClass()} /></Field>
        <Field label={t('references.analyticsCategories.form.code')} htmlFor="reference-analytics-category-code" required><input id="reference-analytics-category-code" value={draft.code} disabled={saving} onChange={(event) => setDraft({ ...draft, code: event.target.value.toLowerCase() })} className={fieldControlClass()} /></Field>
        <Field label={t('references.analyticsCategories.form.status')} htmlFor="reference-analytics-category-status"><select id="reference-analytics-category-status" value={draft.status} disabled={saving} onChange={(event) => setDraft({ ...draft, status: event.target.value as LifecycleStatus })} className={fieldControlClass()}>
          <option value="draft">{t('catalog.statuses.draft')}</option>
          <option value="published">{t('catalog.statuses.published')}</option>
          <option value="archived">{t('catalog.statuses.archived')}</option>
        </select></Field>
      </div>
    </Modal>
  );
}

export type NumeratorConfigDraft = {
  target_type: string;
  restaurant_id: string;
  template: string;
  reset_policy: 'never' | 'yearly' | 'monthly';
  active: boolean;
  // Параметры блочной выдачи (только delivery_order); строки полей ввода, пусто — не задано.
  block_size: string;
  block_low_water: string;
};

const emptyNumeratorConfigDraft: NumeratorConfigDraft = {
  target_type: 'catalog_item_dish',
  restaurant_id: '',
  template: '',
  reset_policy: 'never',
  active: true,
  block_size: '',
  block_low_water: '',
};

const blocksTarget = 'delivery_order';

// numeratorDraftIssues — подсказки до отправки; авторитетна проверка Cloud. Счётчик {SEQ:N}
// обязателен; заказ доставки требует ровно один счётчик и параметры блоков.
export function numeratorDraftIssues(draft: NumeratorConfigDraft): string[] {
  const issues: string[] = [];
  const counters = (draft.template.match(/\{SEQ:\d{1,9}\}/g) ?? []).length;
  if (!draft.template.includes('{SEQ:')) issues.push('counter');
  else if (draft.target_type === blocksTarget && counters !== 1) issues.push('singleCounter');
  if (draft.target_type === blocksTarget) {
    const size = Number(draft.block_size);
    const low = Number(draft.block_low_water);
    if (!/^\d+$/.test(draft.block_size) || size < 1 || size > 100000) issues.push('blockSize');
    if (!/^\d+$/.test(draft.block_low_water) || low > size) issues.push('lowWater');
  }
  return [...issues, ...financeNumeratorIssues(draft)];
}

function financeNumeratorIssues(draft: NumeratorConfigDraft): string[] {
  if (draft.target_type !== "finance_expense") return [];
  const issues: string[] = [];
  if (
    draft.restaurant_id ||
    /\{(?:RID2|TYPE|RESTAURANT)\}/.test(draft.template)
  )
    issues.push("globalOnly");
  if (draft.reset_policy !== "never" && !draft.template.includes("{YYYY}"))
    issues.push("period");
  if (draft.reset_policy === "monthly" && !draft.template.includes("{MM}"))
    issues.push("period");
  return [...issues, ...financeCounterIssues(draft.template)];
}
function financeCounterIssues(template: string): string[] {
  const counters = template.match(/\{SEQ:/g) ?? [];
  return counters.length === 1 && /\{SEQ:[1-9]\}/.test(template) && new TextEncoder().encode(template).length <= 128 ? [] : ["financeCounter"];
}
function numeratorTemplateMaxLength(target: string): number | undefined { return target === "finance_expense" ? 128 : undefined; }
function newNumeratorDraft(target: string): NumeratorConfigDraft {
  return {
    ...emptyNumeratorConfigDraft,
    target_type: target,
    template: target === "finance_expense" ? "EXP-{SEQ:6}" : "",
  };
}

function changeNumeratorTarget(
  draft: NumeratorConfigDraft,
  target: string,
): NumeratorConfigDraft {
  return target === "finance_expense"
    ? newNumeratorDraft(target)
    : { ...draft, target_type: target };
}
function numeratorScopeLocked(
  target: string,
  saving: boolean,
  isNew: boolean,
): boolean {
  return saving || !isNew || target === "finance_expense";
}
function numeratorScopeOptions<T>(target: string, restaurants: T[]): T[] {
  return target === "finance_expense" ? [] : restaurants;
}
function numeratorTemplateError(
  draft: NumeratorConfigDraft,
  issues: string[],
  t: (key: string) => string,
): string | undefined {
  if (issues.includes("financeCounter")) return t("references.numerators.form.financeCounter");
  if (issues.includes("period") || issues.includes("globalOnly"))
    return t("references.numerators.form.financeTemplate");
  return draft.template !== "" && issues.includes("singleCounter")
    ? t("references.numerators.form.singleCounter")
    : undefined;
}

export function NumeratorConfigModal({ config, open, saving, error, onClose, onSave, restaurants = [], onPreview, allowedTargetTypes }: {
  config: ReferenceNumeratorConfig | 'new' | null;
  allowedTargetTypes: readonly string[];
  open: boolean;
  saving: boolean;
  error: unknown;
  onClose: () => void;
  onSave: (draft: NumeratorConfigDraft) => Promise<void>;
  restaurants?: { id: string; name: string }[];
  // Пример номера по текущему шаблону; сервер форматирует тем же кодом, что и Edge.
  onPreview?: (query: NumberPreviewQuery) => Promise<NumberPreviewResult>;
}) {
  const { t } = useI18n();
  const runSave = useSubmitLock();
  const { requestNavigation } = useNavigationGuard();
  const close = () => { if (!saving) requestNavigation(onClose); };
  const isNew = config === 'new';
  const [draft, setDraft] = useState<NumeratorConfigDraft>(emptyNumeratorConfigDraft);
  useEffect(() => {
    setDraft(config && config !== 'new' ? {
      target_type: config.target_type,
      restaurant_id: config.restaurant_id ?? '',
      template: config.template,
      reset_policy: config.reset_policy,
      active: config.active,
      block_size: config.block_size == null ? '' : String(config.block_size),
      block_low_water: config.block_low_water == null ? '' : String(config.block_low_water),
    } : newNumeratorDraft(allowedTargetTypes[0] ?? ''));
  }, [config]);
  const snapshot: NumeratorConfigDraft = config && config !== 'new' ? { target_type: config.target_type, restaurant_id: config.restaurant_id, template: config.template, reset_policy: config.reset_policy, active: config.active, block_size: config.block_size == null ? '' : String(config.block_size), block_low_water: config.block_low_water == null ? '' : String(config.block_low_water) } : newNumeratorDraft(allowedTargetTypes[0] ?? '');
  useDraftGuard(open && JSON.stringify(draft) !== JSON.stringify(snapshot), () => setDraft(snapshot));
  const issues = numeratorDraftIssues(draft);
  const valid = allowedTargetTypes.includes(draft.target_type) && issues.length === 0;
  const isBlocks = draft.target_type === blocksTarget;
  const [previewType, setPreviewType] = useState<'D' | 'P'>('D');
  const [preview, setPreview] = useState<NumberPreviewResult | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);
  // Для блочного нумератора пример зависит от ресторана (RID2 и часовой пояс): без выбора пример не строится.
  const [previewRestaurantId, setPreviewRestaurantId] = useState('');
  const previewRestaurant = draft.restaurant_id || previewRestaurantId;
  // Превью обновляется с небольшой задержкой после правки шаблона, показывая результат сервера.
  useEffect(() => {
    if (!open || !allowedTargetTypes.includes(draft.target_type) || !onPreview || !draft.template.includes('{SEQ:') || (isBlocks && (issues.includes('singleCounter') || !previewRestaurant))) { setPreview(null); setPreviewFailed(false); return; }
    let current = true;
    const timer = setTimeout(() => {
      onPreview({ target_type: draft.target_type, template: draft.template.trim(), restaurant_id: isBlocks ? previewRestaurant : undefined, order_type: isBlocks ? previewType : undefined })
        .then((result) => { if (current) { setPreview(result); setPreviewFailed(false); } })
        .catch(() => { if (current) { setPreview(null); setPreviewFailed(true); } });
    }, 350);
    return () => { current = false; clearTimeout(timer); };
  }, [open, onPreview, allowedTargetTypes, draft.target_type, draft.template, isBlocks, previewRestaurant, previewType]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Modal open={open} onClose={close} title={isNew ? t('references.numerators.modal.createTitle') : t('references.numerators.modal.editTitle')} closeLabel={t('references.actions.close')} footer={(
      <>
        <Button disabled={saving} onClick={close}>{t('references.actions.cancel')}</Button>
        <Button variant="primary" disabled={saving || !valid} onClick={() => void runSave(() => onSave({ ...draft, template: draft.template.trim(), restaurant_id: draft.restaurant_id.trim() }))}>{saving ? t('ui.loading') : t('references.actions.save')}</Button>
      </>
    )}>
      {error ? <SafeErrorBanner error={error} /> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('references.numerators.form.targetType')} htmlFor="reference-numerator-target-type" required hint={!isNew ? t('references.currency.identityImmutable') : undefined}>
          <select id="reference-numerator-target-type" value={draft.target_type} disabled={saving || !isNew} onChange={(event) => setDraft(changeNumeratorTarget(draft, event.target.value))} className={fieldControlClass()}>
            {allowedTargetTypes.map((type) => <option key={type} value={type}>{t(`ux.numberingTargets.${type}`)}</option>)}
          </select>
        </Field>
        <Field label={t('references.numerators.columns.scope')} htmlFor="reference-numerator-restaurant-id" hint={!isNew ? t('references.currency.identityImmutable') : undefined}>
          <select id="reference-numerator-restaurant-id" value={draft.restaurant_id} disabled={numeratorScopeLocked(draft.target_type, saving, isNew)} onChange={(event) => setDraft({ ...draft, restaurant_id: event.target.value })} className={fieldControlClass()}>
            <option value="">{t('references.numerators.globalScope')}</option>
            {draft.restaurant_id && !restaurants.some(item => item.id === draft.restaurant_id) ? <option value={draft.restaurant_id}>{t('ux.restaurantUnavailable')}</option> : null}
            {numeratorScopeOptions(draft.target_type, restaurants).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </Field>
        <Field label={t('references.numerators.form.template')} htmlFor="reference-numerator-template" required info={t(isBlocks ? 'references.numerators.form.templateHintDelivery' : 'references.numerators.form.templateHint')} error={numeratorTemplateError(draft, issues, t)}>
          <input id="reference-numerator-template" maxLength={numeratorTemplateMaxLength(draft.target_type)} value={draft.template} disabled={saving} onChange={(event) => setDraft({ ...draft, template: event.target.value })} className={fieldControlClass()} />
        </Field>
        <Field label={t('references.numerators.form.resetPolicy')} htmlFor="reference-numerator-reset-policy">
          <select id="reference-numerator-reset-policy" value={draft.reset_policy} disabled={saving} onChange={(event) => setDraft({ ...draft, reset_policy: event.target.value as NumeratorConfigDraft['reset_policy'] })} className={fieldControlClass()}>
            <option value="never">{t('references.numerators.resetPolicies.never')}</option>
            <option value="yearly">{t('references.numerators.resetPolicies.yearly')}</option>
            <option value="monthly">{t('references.numerators.resetPolicies.monthly')}</option>
          </select>
        </Field>
        {isBlocks ? (
          <>
            <Field label={t('references.numerators.form.blockSize')} htmlFor="reference-numerator-block-size" required info={t('references.numerators.form.blockSizeHint')} error={draft.block_size !== '' && issues.includes('blockSize') ? t('references.numerators.form.blockSizeInvalid') : undefined}>
              <input id="reference-numerator-block-size" inputMode="numeric" value={draft.block_size} disabled={saving} onChange={(event) => setDraft({ ...draft, block_size: event.target.value })} className={fieldControlClass()} />
            </Field>
            <Field label={t('references.numerators.form.blockLowWater')} htmlFor="reference-numerator-block-low-water" required info={t('references.numerators.form.blockLowWaterHint')} error={draft.block_low_water !== '' && issues.includes('lowWater') ? t('references.numerators.form.lowWaterInvalid') : undefined}>
              <input id="reference-numerator-block-low-water" inputMode="numeric" value={draft.block_low_water} disabled={saving} onChange={(event) => setDraft({ ...draft, block_low_water: event.target.value })} className={fieldControlClass()} />
            </Field>
          </>
        ) : null}
        {onPreview ? (
          <div className="sm:col-span-2 space-y-2 rounded-lg border border-pos-border p-3 text-sm" data-testid="numerator-preview">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-medium">{t('references.numerators.preview.title')}</span>
              {isBlocks && !draft.restaurant_id ? (
                <select aria-label={t('references.numerators.preview.restaurant')} value={previewRestaurantId} onChange={(event) => setPreviewRestaurantId(event.target.value)} className={fieldControlClass()}>
                  <option value="">{t('references.numerators.preview.pickRestaurant')}</option>
                  {restaurants.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              ) : null}
              {isBlocks ? (
                <select aria-label={t('references.numerators.preview.orderType')} value={previewType} onChange={(event) => setPreviewType(event.target.value as 'D' | 'P')} className={fieldControlClass()}>
                  <option value="D">{t('references.numerators.preview.typeDelivery')}</option>
                  <option value="P">{t('references.numerators.preview.typePickup')}</option>
                </select>
              ) : null}
            </div>
            {preview ? (
              <p>
                <span className="font-mono">{preview.code}</span>
                {isBlocks ? <span className="ml-2 text-pos-text-secondary">{t('references.numerators.preview.short')}: <span className="font-mono">{preview.short_code}</span></span> : null}
              </p>
            ) : <p className="text-pos-text-secondary">{t(previewFailed ? 'references.numerators.preview.failed' : isBlocks && !previewRestaurant ? 'references.numerators.preview.restaurantRequired' : 'references.numerators.preview.empty')}</p>}
            {isBlocks ? <p className="text-xs text-pos-text-secondary">{t('references.numerators.preview.note')}</p> : null}
          </div>
        ) : null}
        {!isNew ? (
          <Field label={t('references.numerators.form.active')} htmlFor="reference-numerator-active">
            <input id="reference-numerator-active" type="checkbox" checked={draft.active} disabled={saving} onChange={(event) => setDraft({ ...draft, active: event.target.checked })} className="h-4 w-4 accent-pos-accent" />
          </Field>
        ) : null}
      </div>
    </Modal>
  );
}

export function measurementUnitLabel(unit: ReferenceMeasurementUnit, t: (key: string) => string) {
  const key = `technical.measurementUnits.${unit.code}`;
  const translated = t(key);
  return translated === key ? unit.code : translated;
}
