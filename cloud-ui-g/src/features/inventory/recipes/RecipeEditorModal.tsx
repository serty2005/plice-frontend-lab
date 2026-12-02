import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Info, Plus, RefreshCw, Save, Send, Trash2, XCircle } from 'lucide-react';

import { CatalogItem, findDuplicateIngredients, IngredientNameWarning, numeratorTargetTypeForCatalogKind, suggestedBaseUnitWeightGrams } from '../../catalog';
import { InventoryCalculationState } from '..';
import { MeasurementUnit } from '../../reference';
import { RecipeApprovalResult, RecipePreviewResult, RecipeVersionView } from '../../recipe';
import { issueNumerator } from '../../reference';
import { useI18n } from '../../../shared/i18n/I18nProvider';
import { useDraftGuard, useNavigationGuard } from '../../../shared/navigation/DraftGuard';
import Badge from '../../../shared/ui/Badge';
import Button, { IconButton } from '../../../shared/ui/Button';
import ConfirmDialog from '../../../shared/ui/ConfirmDialog';
import Field from '../../../shared/ui/Field';
import EntityLookup from '../../../shared/ui/EntityLookup';
import Modal from '../../../shared/ui/Modal';
import StatusBadge from '../../../shared/ui/StatusBadge';
import Tabs from '../../../shared/ui/Tabs';
import UnitSelect from '../../../shared/ui/UnitSelect';
import {
  appendLine,
  blankDraft,
  calculateRecipeOutputWeight,
  componentOptions,
  diffDraft,
  draftFromVersion,
  formatMinor,
  isDirty,
  recipeLineEquivalent,
  recipeLineUnitOptions,
  removeLine,
  updateLine,
  validateDraft,
  versionIsEditable,
  type DraftState,
} from './recipeEditorModel';

const controlClass = 'h-7 w-full rounded border border-pos-border-strong bg-pos-surface px-2.5 text-sm text-pos-text-primary outline-none focus:border-pos-accent focus:ring-2 focus:ring-pos-accent-soft disabled:bg-pos-surface-raised disabled:text-pos-text-secondary';
const numericClass = `${controlClass} text-right [font-variant-numeric:tabular-nums]`;

type EditorTab = 'composition' | 'changes' | 'review';

export type RecipeComponentDraft = {
  kind: 'good' | 'semi_finished';
  name: string;
  sku: string;
  baseUnit: string;
  baseUnitWeightGrams: string;
};

export type RecipeEditorOwner = {
  id: string;
  name: string;
  sku: string;
  kind: string;
  baseUnit: string;
};

type RecipeEditorModalProps = {
  open: boolean;
  restaurantId: string;
  owner: RecipeEditorOwner | null;
  detail: RecipeVersionView | null;
  versions: RecipeVersionView[];
  catalog: CatalogItem[];
  employeeName: (id: string) => string;
  units: MeasurementUnit[];
  preview: RecipePreviewResult | null;
  approval: RecipeApprovalResult | null;
  calculation: InventoryCalculationState | null;
  busy: boolean;
  safeError?: string;
  today: string;
  permissions: { edit: boolean; submit: boolean; review: boolean };
  onClose: () => void;
  onSelectVersion: (versionId: string) => void;
  onStartDraftFrom: (version: RecipeVersionView) => void;
  onSave: (draft: DraftState) => void;
  onPreview: (draft: DraftState) => void;
  onCreateComponent: (draft: RecipeComponentDraft) => Promise<CatalogItem>;
  onSubmit: (reason: string) => void;
  onReview: (action: 'approve' | 'request-changes' | 'reject', reason: string) => void;
};

// RecipeEditorModal — единственная модалка техкарты: она же создает новую
// версию, редактирует draft, показывает раскрытие/изменения и ведет
// согласование. Отдельного read-only просмотра нет: активная и архивная версии
// открываются здесь же, но недоступны для правки.
export default function RecipeEditorModal({
  open,
  restaurantId,
  owner,
  detail,
  versions,
  catalog,
  employeeName,
  units,
  preview,
  approval,
  calculation,
  busy,
  safeError,
  today,
  permissions,
  onClose,
  onSelectVersion,
  onStartDraftFrom,
  onSave,
  onPreview,
  onCreateComponent,
  onSubmit,
  onReview,
}: RecipeEditorModalProps) {
  const { t } = useI18n();
  const { requestNavigation } = useNavigationGuard();
  const [tab, setTab] = useState<EditorTab>('composition');
  const [draft, setDraft] = useState<DraftState | null>(null);
  const [savedDraft, setSavedDraft] = useState<DraftState | null>(null);
  const [reason, setReason] = useState('');
  const [confirmClose, setConfirmClose] = useState(false);
  const [componentDialog, setComponentDialog] = useState<{ lineKey: string; initialName: string } | null>(null);

  const version = detail?.version ?? null;
  const editable = permissions.edit && (!detail || versionIsEditable(version));

  // Draft пересобирается при смене версии или ее ревизии: после сохранения
  // backend возвращает новую ревизию, и форма обязана отражать сохраненное
  // состояние, а не оставаться на старом снимке.
  useEffect(() => {
    if (!open || !owner) return;
    const source = detail ? draftFromVersion(detail) : blankDraft({ name: owner.name, base_unit: owner.baseUnit }, today);
    // Рабочий draft всегда наследует собственную единицу владельца: выбор
    // conversion rule на корне техкарты запрещен складским контрактом.
    const next = !detail || versionIsEditable(detail.version)
      ? { ...source, yieldUnit: owner.baseUnit }
      : source;
    setDraft(next);
    setSavedDraft(next);
    setReason('');
    setTab('composition');
  }, [open, owner?.id, detail?.version.id, detail?.version.revision]);

  const options = useMemo(() => componentOptions(catalog, owner?.id ?? ''), [catalog, owner?.id]);
  const catalogById = useMemo(() => new Map(catalog.map((item) => [item.id, item])), [catalog]);
  const baseVersion = useMemo(
    () => versions.find((item) => item.version.id === version?.base_version_id) ?? null,
    [versions, version?.base_version_id],
  );
  const errors = useMemo(() => (draft ? validateDraft(draft, today, units) : null), [draft, today, units]);
  const diff = useMemo(() => (draft ? diffDraft(baseVersion, draft, units) : null), [baseVersion, draft, units]);
  const outputWeight = useMemo(
    () => (draft ? calculateRecipeOutputWeight(draft, catalog, units) : null),
    [catalog, draft, units],
  );
  const dirty = Boolean(draft && isDirty(draft, savedDraft));
  useDraftGuard(open && dirty, () => setSavedDraft(draft));

  const componentName = (id: string) => catalogById.get(id)?.name ?? id;

  const requestClose = () => {
    if (dirty) {
      setConfirmClose(true);
      return;
    }
    onClose();
  };

  const tabs = [
    { id: 'composition', label: `${t('inventory.recipes.tabs.composition')} (${draft?.lines.length ?? 0})` },
    { id: 'changes', label: t('inventory.recipes.tabs.changes') },
    { id: 'review', label: t('inventory.recipes.tabs.review') },
  ];

  return (
    <>
      <Modal
      width="lg"
        open={open}
        onClose={requestClose}
        closeLabel={t('inventory.recipes.close')}
        title={owner ? `${t('inventory.recipes.editorTitle')} · ${owner.name}` : t('inventory.recipes.editorTitle')}
        footer={(
          <>
            <Button variant="ghost" onClick={requestClose}>{t('inventory.recipes.close')}</Button>
            {editable ? (
              <>
                <Button icon={RefreshCw} disabled={busy || !draft} onClick={() => draft && onPreview(draft)}>
                  {t('inventory.recipes.preview')}
                </Button>
                <Button
                  variant="primary"
                  icon={Save}
                  disabled={busy || !draft || Boolean(errors?.hasBlocking)}
                  onClick={() => draft && onSave(draft)}
                >
                  {t('inventory.recipes.save')}
                </Button>
              </>
            ) : null}
            {/* Отправка появляется только у сохраненной версии: несохраненный
                черновик еще не имеет id и отправлять нечего. */}
            {version?.id && version.status === 'draft' && permissions.submit ? (
              <Button icon={Send} disabled={busy || dirty} onClick={() => onSubmit(reason)}>
                {t('inventory.recipes.submit')}
              </Button>
            ) : null}
            {version && (version.status === 'active' || version.status === 'archived') && permissions.edit ? (
              <Button variant="primary" icon={Plus} disabled={busy} onClick={() => onStartDraftFrom({ version, lines: detail?.lines ?? [] })}>
                {t('inventory.recipes.newDraftFrom')}
              </Button>
            ) : null}
          </>
        )}
      >
        {!owner || !draft ? (
          <p className="text-sm text-pos-text-secondary">{t('inventory.loading')}</p>
        ) : (
          <div className="space-y-4">
            {safeError ? <p role="alert" className="rounded border border-pos-danger/30 bg-pos-danger-soft p-3 text-sm text-pos-text-primary">{safeError}</p> : null}
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-pos-border pb-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate text-sm font-semibold text-pos-text-primary">{owner.name}</span>
                  <Badge tone="neutral">{t(`inventory.recipes.kinds.${owner.kind}`)}</Badge>
                  {version ? (
                    <Badge tone={version.status === 'active' ? 'success' : version.status === 'review_pending' ? 'warning' : 'neutral'}>
                      v{version.version} · {t(`inventory.recipes.status.${version.status}`)}
                    </Badge>
                  ) : <Badge tone="accent">{t('inventory.recipes.statusNew')}</Badge>}
                </div>
                <p className="mt-1 truncate text-xs text-pos-text-secondary">{owner.sku || owner.id}</p>
              </div>
              {versions.length > 0 || version ? (
                <div className="min-w-[14rem]">
                  <label className="block text-xs font-semibold text-pos-text-secondary" htmlFor="recipe-version-selector">
                    {t('inventory.recipes.versionSelector')}
                  </label>
                  <select
                    id="recipe-version-selector"
                    className={`${controlClass} mt-1`}
                    value={version?.id ?? ''}
                    disabled={busy || versions.length === 0}
                    onChange={(event) => requestNavigation(() => onSelectVersion(event.target.value))}
                  >
                    {!version ? <option value="">{t('inventory.recipes.statusNew')}</option> : null}
                    {versions.map((item) => (
                      <option key={item.version.id} value={item.version.id}>
                        v{item.version.version} · {t(`inventory.recipes.status.${item.version.status}`)} · {item.version.effective_business_date_local || '—'}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}
            </div>

            <Tabs tabs={tabs} activeId={tab} onChange={(id) => setTab(id as EditorTab)} />

            {tab === 'composition' ? (
              <CompositionTab
                draft={draft}
                options={options}
                units={units}
                editable={editable}
                errors={errors}
                preview={preview}
                outputWeight={outputWeight}
                onChange={setDraft}
                onCreateComponent={(lineKey, initialName) => setComponentDialog({ lineKey, initialName })}
                componentName={componentName}
              />
            ) : null}

            {tab === 'changes' ? <ChangesTab diff={diff} baseVersion={baseVersion} componentName={componentName} /> : null}

            {tab === 'review' ? (
              <ReviewTab
                draft={draft}
                editable={editable}
                errors={errors}
                today={today}
                detail={detail}
                approval={approval}
                calculation={calculation}
                employeeName={employeeName}
                preview={preview}
                reason={reason}
                dirty={dirty}
                busy={busy}
                permissions={permissions}
                onReason={setReason}
                onDraftChange={setDraft}
                onSubmit={() => onSubmit(reason)}
                onReview={onReview}
                onPreview={() => onPreview(draft)}
              />
            ) : null}
          </div>
        )}
      </Modal>
      <ConfirmDialog
        open={confirmClose}
        title={t('inventory.recipes.confirmCloseTitle')}
        description={t('inventory.recipes.confirmCloseBody')}
        confirmLabel={t('inventory.recipes.confirmCloseAction')}
        cancelLabel={t('inventory.recipes.cancel')}
        tone="danger"
        onCancel={() => setConfirmClose(false)}
        onConfirm={() => {
          setConfirmClose(false);
          setSavedDraft(draft);
          onClose();
        }}
      />
      {draft ? (
        <RecipeComponentModal
          catalog={catalog}
          open={componentDialog !== null}
          restaurantId={restaurantId}
          initialName={componentDialog?.initialName ?? ''}
          units={units}
          busy={busy}
          onClose={() => setComponentDialog(null)}
          onSave={async (componentDraft) => {
            const created = await onCreateComponent(componentDraft);
            if (componentDialog) {
              setDraft(updateLine(draft, componentDialog.lineKey, {
                componentCatalogItemId: created.id,
                unit: created.base_unit,
              }));
            }
            setComponentDialog(null);
          }}
        />
      ) : null}
    </>
  );
}

function RecipeComponentModal({
  open,
  restaurantId,
  initialName,
  catalog,
  units,
  busy,
  onClose,
  onSave,
}: {
  open: boolean;
  restaurantId: string;
  initialName: string;
  catalog: CatalogItem[];
  units: MeasurementUnit[];
  busy: boolean;
  onClose: () => void;
  onSave: (draft: RecipeComponentDraft) => Promise<void>;
}) {
  const { t } = useI18n();
  const defaultUnit = units.find((unit) => unit.active && unit.code.toUpperCase() === 'KG')?.code
    ?? units.find((unit) => unit.active)?.code
    ?? 'KG';
  const [values, setValues] = useState<RecipeComponentDraft>({
    kind: 'good',
    name: initialName,
    sku: '',
    baseUnit: defaultUnit,
    baseUnitWeightGrams: suggestedBaseUnitWeightGrams(defaultUnit),
  });
  const duplicates = findDuplicateIngredients(values.name, catalog);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [skuGenerating, setSkuGenerating] = useState(false);
  const [skuGenerationError, setSkuGenerationError] = useState(false);
  const activeUnits = units.filter((unit) => unit.active);
  const weightValid = values.baseUnitWeightGrams.trim() === '' || /^\d+(?:[.,]\d{1,6})?$/.test(values.baseUnitWeightGrams.trim());

  // SKU выдается нумератором (POS-162), как и в форме позиции каталога:
  // ручной ввод исключен, повторный вызов доступен только по кнопке
  // "обновить" и необратимо расходует счетчик.
  const generateSku = async (kind: RecipeComponentDraft['kind']) => {
    const targetType = numeratorTargetTypeForCatalogKind(kind);
    if (!targetType) return;
    setSkuGenerating(true);
    setSkuGenerationError(false);
    try {
      const code = await issueNumerator(targetType, restaurantId);
      setValues((current) => ({ ...current, sku: code }));
    } catch {
      setSkuGenerationError(true);
    } finally {
      setSkuGenerating(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    setValues({
      kind: 'good',
      name: initialName,
      sku: '',
      baseUnit: defaultUnit,
      baseUnitWeightGrams: suggestedBaseUnitWeightGrams(defaultUnit),
    });
    setError('');
    setSaving(false);
    void generateSku('good');
    // Генерация SKU должна сработать один раз при каждом открытии модалки, а
    // не при каждом пересчете defaultUnit/initialName в рамках уже открытой формы.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const changeKind = (kind: RecipeComponentDraft['kind']) => {
    setValues((current) => ({ ...current, kind }));
    void generateSku(kind);
  };

  const submit = async () => {
    if (!values.name.trim() || !values.sku.trim() || !values.baseUnit.trim() || !weightValid) return;
    setSaving(true);
    setError('');
    try {
      await onSave({
        ...values,
        name: values.name.trim(),
        sku: values.sku.trim(),
        baseUnit: values.baseUnit.trim(),
        baseUnitWeightGrams: values.baseUnitWeightGrams.trim(),
      });
    } catch {
      setError(t('inventory.recipes.createComponentError'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal

      open={open}
      onClose={onClose}
      width="md"
      closeLabel={t('inventory.recipes.close')}
      title={t('inventory.recipes.createComponentTitle')}
      footer={(
        <>
          <Button variant="ghost" disabled={saving} onClick={onClose}>{t('inventory.recipes.cancel')}</Button>
          <Button
            variant="primary"
            icon={Save}
            disabled={busy || saving || skuGenerating || !values.name.trim() || !values.sku.trim() || !values.baseUnit.trim() || !weightValid}
            onClick={() => void submit()}
          >
            {t('inventory.recipes.createComponentSave')}
          </Button>
        </>
      )}
    >
      <div className="space-y-3">
        {error ? <div role="alert" className="rounded border border-pos-danger/30 bg-pos-danger-soft p-2 text-sm text-pos-text-primary">{error}</div> : null}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t('inventory.recipes.createComponentName')} htmlFor="recipe-component-name" required>
            <input
              id="recipe-component-name"
              aria-describedby={duplicates.length ? 'recipe-ingredient-name-warning' : undefined}
              className={controlClass}
              value={values.name}
              disabled={busy || saving}
              onChange={(event) => setValues({ ...values, name: event.target.value })}
            />
            <IngredientNameWarning id="recipe-ingredient-name-warning" items={duplicates} />
          </Field>
          <Field label={t('inventory.recipes.createComponentSku')} htmlFor="recipe-component-sku" required>
            <div className="flex items-center gap-2">
              <input
                id="recipe-component-sku"
                className={`${controlClass} font-mono`}
                value={skuGenerating ? '' : values.sku}
                placeholder={skuGenerating ? t('catalog.items.fields.skuGenerating') : ''}
                readOnly
                disabled={busy || saving}
              />
              <IconButton
                icon={RefreshCw}
                label={t('catalog.items.fields.skuRegenerate')}
                disabled={busy || saving || skuGenerating}
                onClick={() => void generateSku(values.kind)}
              />
            </div>
            <span className={`mt-1.5 block text-xs ${skuGenerationError ? 'text-pos-danger' : 'text-pos-text-muted'}`}>
              {t(skuGenerationError ? 'catalog.items.fields.skuGenerationError' : 'catalog.items.fields.skuGeneratedHint')}
            </span>
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t('inventory.recipes.createComponentKind')} htmlFor="recipe-component-kind" required>
            <select
              id="recipe-component-kind"
              className={controlClass}
              value={values.kind}
              disabled={busy || saving}
              onChange={(event) => changeKind(event.target.value as RecipeComponentDraft['kind'])}
            >
              <option value="good">{t('inventory.recipes.createComponentKindGood')}</option>
              <option value="semi_finished">{t('inventory.recipes.kinds.semi_finished')}</option>
            </select>
          </Field>
          <Field label={t('inventory.recipes.createComponentBaseUnit')} htmlFor="recipe-component-base-unit" required>
            <select
              id="recipe-component-base-unit"
              className={controlClass}
              value={values.baseUnit}
              disabled={busy || saving}
              onChange={(event) => setValues({
                ...values,
                baseUnit: event.target.value,
                baseUnitWeightGrams: suggestedBaseUnitWeightGrams(event.target.value),
              })}
            >
              {activeUnits.length === 0 ? <option value={values.baseUnit}>{values.baseUnit}</option> : null}
              {activeUnits.map((unit) => <option key={unit.code} value={unit.code}>{unit.display_name || unit.code}</option>)}
            </select>
          </Field>
        </div>
        <Field
          label={t('inventory.recipes.createComponentBaseWeight')}
          htmlFor="recipe-component-base-weight"
          error={!weightValid ? t('inventory.recipes.createComponentBaseWeightInvalid') : undefined}
          hint={t('inventory.recipes.createComponentBaseWeightHint')}
        >
          <input
            id="recipe-component-base-weight"
            inputMode="decimal"
            className={numericClass}
            value={values.baseUnitWeightGrams}
            disabled={busy || saving}
            onChange={(event) => setValues({ ...values, baseUnitWeightGrams: event.target.value })}
          />
        </Field>
      </div>
    </Modal>
  );
}

// Доменный wrapper адаптирует варианты техкарты; поиск, ARIA и portal остаются
// исключительно ответственностью shared EntityLookup.
function ComponentSearch({
  id,
  value,
  options,
  disabled,
  onChange,
  onCreate,
}: {
  id: string;
  value: string;
  options: ReturnType<typeof componentOptions>;
  disabled: boolean;
  onChange: (value: string) => void;
  onCreate: (query: string) => void;
}) {
  const { t } = useI18n();
  const selected = options.find((option) => option.item.id === value) ?? null;
  return <EntityLookup
    id={id} value={selected} items={options} getKey={(option) => option.item.id}
    getTextValue={(option) => option.item.name}
    getSearchText={(option) => `${option.item.name} ${option.item.sku} ${option.item.id}`}
    isItemDisabled={(option) => Boolean(option.disabledReasonKey)} disabled={disabled}
    onChange={(option) => onChange(option?.item.id ?? '')}
    onCreate={(query) => onCreate(query.trim() || selected?.item.name || '')}
    renderItem={(option) => <><span className="block truncate font-medium text-pos-text-primary">{option.item.name}</span><span className="block truncate text-pos-text-secondary">{option.disabledReasonKey ? t(option.disabledReasonKey) : `${option.item.sku || option.item.id} · ${t(`catalog.kinds.${option.item.kind}`)}`}</span></>}
    placeholder={t('inventory.recipes.searchComponent')} inputLabel={t('inventory.recipes.component')}
    openLabel={t('entityLookup.open')} createLabel={t('inventory.recipes.createComponent')}
    featuredLabel={t('entityLookup.featured')} resultsLabel={t('entityLookup.results')}
    loadingLabel={t('entityLookup.loading')} emptyLabel={t('inventory.recipes.componentSearchEmpty')}
    maxResults={8} className="min-w-[15rem]"
  />;
}

function CompositionTab({
  draft,
  options,
  units,
  editable,
  errors,
  preview,
  outputWeight,
  onChange,
  onCreateComponent,
  componentName,
}: {
  draft: DraftState;
  options: ReturnType<typeof componentOptions>;
  units: MeasurementUnit[];
  editable: boolean;
  errors: ReturnType<typeof validateDraft> | null;
  preview: RecipePreviewResult | null;
  outputWeight: ReturnType<typeof calculateRecipeOutputWeight> | null;
  onChange: (draft: DraftState) => void;
  onCreateComponent: (lineKey: string, initialName: string) => void;
  componentName: (id: string) => string;
}) {
  const { t } = useI18n();
  const leaves = preview?.explosion?.leaves ?? [];
  const costByComponent = new Map(leaves.map((leaf) => [leaf.catalog_item_id, leaf]));

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t('inventory.recipes.name')} htmlFor="recipe-name" hint={t('inventory.recipes.nameOptionalHint')}>
          <input
            id="recipe-name"
            className={controlClass}
            value={draft.name}
            disabled={!editable}
            onChange={(event) => onChange({ ...draft, name: event.target.value })}
          />
        </Field>
        <Field label={t('inventory.recipes.yield')} htmlFor="recipe-yield" required error={errors?.yield ? t(errors.yield) : undefined}>
          <div className="flex items-center gap-2">
            <input
              id="recipe-yield"
              className={numericClass}
              inputMode="numeric"
              value={draft.yieldQuantity}
              disabled={!editable}
              onChange={(event) => onChange({ ...draft, yieldQuantity: event.target.value })}
            />
            <span className="shrink-0 rounded border border-pos-border bg-pos-surface-raised px-2.5 py-2 text-sm font-medium text-pos-text-secondary">
              {draft.yieldUnit || '—'}
            </span>
          </div>
        </Field>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-3 rounded border border-pos-border bg-pos-surface px-3 py-2.5">
        <div>
          <p className="text-xs font-semibold text-pos-text-secondary">{t('inventory.recipes.outputWeight')}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-pos-text-muted">{t('inventory.recipes.outputWeightHint')}</p>
        </div>
        <div className="text-right">
          <output className="text-base font-semibold [font-variant-numeric:tabular-nums] text-pos-text-primary">
            {outputWeight?.totalGrams ? `${outputWeight.totalGrams} ${t('inventory.recipes.gramsShort')}` : '—'}
          </output>
          {draft.lines.length > 0 && !outputWeight?.complete ? (
            <p className="mt-1 max-w-sm text-xs text-pos-warning">{t('inventory.recipes.outputWeightIncomplete')}</p>
          ) : null}
        </div>
      </div>

      {/* Замечания authoritative-проверки показываются рядом с составом:
          локальная pre-flight валидация их не воспроизводит. */}
      {preview && preview.issues.length > 0 ? (
        <ul className="space-y-1 rounded border border-pos-danger/30 bg-pos-danger-soft p-3 text-xs text-pos-text-primary" role="alert">
          {preview.issues.map((issue, index) => <li key={`${issue.code}-${index}`}>{t(issue.message_key)}</li>)}
        </ul>
      ) : null}
      {preview && preview.valid && preview.issues.length === 0 ? (
        <p className="rounded border border-pos-success/30 bg-pos-success-soft p-3 text-xs text-pos-text-primary">{t('inventory.recipes.previewValid')}</p>
      ) : null}

      <section data-recipe-lines="true" className="rounded border border-pos-border">
          <div className="grid min-w-[680px] grid-cols-[4.5rem_minmax(10rem,1.5fr)_minmax(4.5rem,0.55fr)_minmax(5.5rem,0.65fr)_minmax(4.5rem,0.5fr)_minmax(6.5rem,0.75fr)] items-center gap-2 bg-pos-surface-raised px-2 py-2 text-xs font-semibold text-pos-text-secondary">
            <span className="text-center">{editable ? t('inventory.recipes.rowActions') : '#'}</span>
            <span>{t('inventory.recipes.component')}</span>
            <span className="text-right">{t('inventory.quantity')}</span>
            <span>{t('inventory.unit')}</span>
            <span className="text-right">{t('inventory.recipes.loss')}</span>
            <span className="text-right">{t('inventory.averageCost')} / {t('inventory.recipes.contribution')}</span>
          </div>
          {draft.lines.length === 0 ? (
            <div className="border-t border-pos-border p-6 text-center text-sm text-pos-text-secondary">
              {t('inventory.recipes.emptyLines')}
            </div>
          ) : (
            <div>
              {draft.lines.map((line, index) => {
                const lineError = errors?.lines[line.key];
                const leaf = costByComponent.get(line.componentCatalogItemId);
                const component = options.find((option) => option.item.id === line.componentCatalogItemId)?.item;
                const lineUnits = recipeLineUnitOptions(units, component?.base_unit ?? line.unit, line.unit);
                const equivalent = recipeLineEquivalent(line.quantity, line.unit, units);
                return (
                  <div key={line.key} data-recipe-line="true" className="border-t border-pos-border">
                    <div className="grid min-w-[680px] grid-cols-[4.5rem_minmax(10rem,1.5fr)_minmax(4.5rem,0.55fr)_minmax(5.5rem,0.65fr)_minmax(4.5rem,0.5fr)_minmax(6.5rem,0.75fr)] items-start gap-2 px-2 py-2 text-sm">
                      <div className="flex items-center justify-center gap-1 pt-0.5">
                        <span className="min-w-4 text-center text-xs text-pos-text-secondary [font-variant-numeric:tabular-nums]">{index + 1}</span>
                        {editable ? (
                          <IconButton icon={Trash2} label={t('inventory.recipes.removeLine')} variant="ghost" onClick={() => onChange(removeLine(draft, line.key))} />
                        ) : null}
                      </div>
                      <div>
                        {editable ? (
                          <ComponentSearch
                            id={`recipe-line-component-${line.key}`}
                            value={line.componentCatalogItemId}
                            options={options}
                            disabled={false}
                            onCreate={(initialName) => onCreateComponent(line.key, initialName)}
                            onChange={(value) => {
                              const selected = options.find((option) => option.item.id === value)?.item;
                              onChange(updateLine(draft, line.key, {
                                componentCatalogItemId: value,
                                unit: selected?.base_unit || '',
                              }));
                            }}
                          />
                        ) : (
                          <span className="block pt-2 text-sm text-pos-text-primary">{componentName(line.componentCatalogItemId)}</span>
                        )}
                        {lineError ? <p className="mt-1 text-xs text-pos-danger">{t(lineError)}</p> : null}
                      </div>
                      <div>
                        {editable ? (
                          <input
                            className={numericClass}
                            inputMode="decimal"
                            value={line.quantity}
                            aria-label={t('inventory.quantity')}
                            onChange={(event) => onChange(updateLine(draft, line.key, { quantity: event.target.value }))}
                          />
                        ) : (
                          <span className="block pt-2 text-right [font-variant-numeric:tabular-nums]">{line.quantity}</span>
                        )}
                      </div>
                      <div>
                        {editable ? (
                          <UnitSelect
                            id={`recipe-line-unit-${line.key}`}
                            value={line.unit}
                            units={lineUnits}
                            disabled={false}
                            onChange={(value) => onChange(updateLine(draft, line.key, { unit: value }))}
                          />
                        ) : <span className="block pt-2">{line.unit}</span>}
                        {equivalent ? (
                          <p className="mt-1 whitespace-nowrap text-xs [font-variant-numeric:tabular-nums] text-pos-text-muted" aria-label={t('inventory.recipes.equivalentQuantity')}>
                            {equivalent.multiple} = {equivalent.canonical}
                          </p>
                        ) : null}
                      </div>
                      <div>
                        {editable ? (
                          <input
                            className={numericClass}
                            inputMode="numeric"
                            value={line.lossPercent}
                            aria-label={t('inventory.recipes.loss')}
                            onChange={(event) => onChange(updateLine(draft, line.key, { lossPercent: event.target.value }))}
                          />
                        ) : <span className="block pt-2 text-right [font-variant-numeric:tabular-nums]">{line.lossPercent}</span>}
                      </div>
                      <div className="space-y-1 pt-1.5 text-right text-sm [font-variant-numeric:tabular-nums] text-pos-text-secondary">
                        <div>{leaf?.has_cost_basis ? formatMinor(leaf.average_unit_cost_minor) : t('inventory.costUnknown')}</div>
                        <div className="border-t border-pos-border pt-1 text-pos-text-muted">{leaf?.has_cost_basis ? formatMinor(leaf.cost_minor) : t('inventory.costUnknown')}</div>
                      </div>
                    </div>
                  </div>
                );
              })}
              {preview?.explosion ? (
                <ExplosionTree preview={preview} componentName={componentName} />
              ) : null}
            </div>
          )}
          {editable ? (
            <div className="border-t border-pos-border bg-pos-surface-raised px-2 py-2">
              <Button icon={Plus} onClick={() => onChange(appendLine(draft, undefined))}>{t('inventory.recipes.addLine')}</Button>
            </div>
          ) : null}
      </section>

      {preview?.explosion ? <CostSummary preview={preview} /> : null}
    </div>
  );
}

function ExplosionTree({ preview, componentName }: { preview: RecipePreviewResult; componentName: (id: string) => string }) {
  const { t } = useI18n();
  const explosion = preview.explosion;
  if (!explosion) return null;
  return (
    <div className="border-t border-pos-border bg-pos-surface-raised px-2 py-2">
      {explosion.issues.length > 0 ? (
        <ul className="mb-2 space-y-1 rounded border border-pos-warning/40 bg-pos-warning-soft p-2 text-xs text-pos-text-primary">
          {explosion.issues.map((issue) => <li key={issue.code}>{t(issue.message_key)}</li>)}
        </ul>
      ) : null}
      <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-start gap-2 text-xs">
        <div />
        <div>
          <div className="mb-1.5 flex items-center gap-2 font-semibold text-pos-text-secondary">
            <Info className="h-3.5 w-3.5" aria-hidden="true" />
            {t('inventory.recipes.explosionTree')}
          </div>
          {explosion.nodes.map((node, index) => (
            <div
              key={`${node.catalog_item_id}-${index}`}
              className="grid grid-cols-[minmax(14rem,1fr)_8rem_8rem_8rem] items-center gap-2 border-l border-pos-border py-1 pl-2"
              style={{ marginInlineStart: `${node.depth * 16}px` }}
            >
              <span className="truncate font-medium text-pos-text-primary">{componentName(node.catalog_item_id)}</span>
              <span className="[font-variant-numeric:tabular-nums] text-pos-text-secondary">{node.quantity} {node.unit_code}</span>
              {node.normalized_quantity && node.normalized_unit_code !== node.unit_code ? (
                <span className="[font-variant-numeric:tabular-nums] text-pos-text-muted">→ {node.normalized_quantity} {node.normalized_unit_code}</span>
              ) : <span />}
              {node.role ? <Badge tone="neutral">{t(`inventory.recipes.roles.${node.role}`)}</Badge> : null}
              {node.issue_code ? <Badge tone="danger">{t(node.message_key)}</Badge> : null}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function CostSummary({ preview }: { preview: RecipePreviewResult }) {
  const { t } = useI18n();
  const explosion = preview.explosion;
  if (!explosion) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 ui-section p-3 text-sm">
      <div>
        <div className="text-xs text-pos-text-secondary">{t('inventory.recipes.totalCost')}</div>
        <div className="text-base font-semibold [font-variant-numeric:tabular-nums] text-pos-text-primary">{explosion.cost_basis_complete ? formatMinor(explosion.total_cost_minor) : t('inventory.costUnknown')}</div>
      </div>
      <div className="text-right">
        <div className="text-xs text-pos-text-secondary">{t('inventory.recipes.costPerYield')}</div>
        <div className="text-base font-semibold [font-variant-numeric:tabular-nums] text-pos-text-primary">{explosion.cost_basis_complete ? explosion.cost_per_yield_unit : t('inventory.costUnknown')}</div>
      </div>
      {!explosion.cost_basis_complete ? <Badge tone="warning">{t('inventory.recipes.costBasisIncomplete')}</Badge> : null}
    </div>
  );
}

function ChangesTab({
  diff,
  baseVersion,
  componentName,
}: {
  diff: ReturnType<typeof diffDraft> | null;
  baseVersion: RecipeVersionView | null;
  componentName: (id: string) => string;
}) {
  const { t } = useI18n();
  if (!diff) return null;
  if (!baseVersion) {
    return <p className="ui-section p-3 text-sm text-pos-text-secondary">{t('inventory.recipes.changesNoBase')}</p>;
  }
  if (!diff.hasChanges) {
    return <p className="ui-section p-3 text-sm text-pos-text-secondary">{t('inventory.recipes.changesNone')}</p>;
  }
  return (
    <div className="space-y-3 text-sm">
      <p className="text-xs text-pos-text-secondary">
        {t('inventory.recipes.changesBase')}: v{baseVersion.version.version} · {baseVersion.version.effective_business_date_local || '—'}
      </p>
      <ul className="space-y-1 text-xs">
        {diff.nameChanged ? <li className="rounded border border-pos-border px-2 py-1.5">{t('inventory.recipes.changedName')}</li> : null}
        {diff.yieldChanged ? <li className="rounded border border-pos-border px-2 py-1.5">{t('inventory.recipes.changedYield')}</li> : null}
        {diff.effectiveDateChanged ? <li className="rounded border border-pos-border px-2 py-1.5">{t('inventory.recipes.changedEffectiveDate')}</li> : null}
      </ul>
      <ul className="space-y-1">
        {diff.lines.map((change) => (
          <li key={`${change.kind}-${change.componentCatalogItemId}`} className="flex flex-wrap items-center gap-2 rounded border border-pos-border px-2 py-1.5 text-xs">
            <Badge tone={change.kind === 'added' ? 'success' : change.kind === 'removed' ? 'danger' : 'warning'}>
              {t(`inventory.recipes.diff.${change.kind}`)}
            </Badge>
            <span className="font-medium text-pos-text-primary">{componentName(change.componentCatalogItemId)}</span>
            {change.before ? <span className="[font-variant-numeric:tabular-nums] text-pos-text-secondary">{change.before.quantity} {change.before.unit}</span> : null}
            {change.before && change.after ? <span aria-hidden="true">→</span> : null}
            {change.after ? <span className="[font-variant-numeric:tabular-nums] text-pos-text-primary">{change.after.quantity} {change.after.unit}</span> : null}
            {change.before && change.after && change.before.lossPercent !== change.after.lossPercent ? (
              <span className="text-pos-text-muted">{t('inventory.recipes.diff.lossInformational')}</span>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ReviewTab({
  draft,
  editable,
  errors,
  today,
  detail,
  approval,
  calculation,
  employeeName,
  preview,
  reason,
  dirty,
  busy,
  permissions,
  onReason,
  onDraftChange,
  onSubmit,
  onReview,
  onPreview,
}: {
  draft: DraftState;
  editable: boolean;
  errors: ReturnType<typeof validateDraft> | null;
  today: string;
  detail: RecipeVersionView | null;
  approval: RecipeApprovalResult | null;
  calculation: InventoryCalculationState | null;
  employeeName: (id: string) => string;
  preview: RecipePreviewResult | null;
  reason: string;
  dirty: boolean;
  busy: boolean;
  permissions: { edit: boolean; submit: boolean; review: boolean };
  onReason: (value: string) => void;
  onDraftChange: (draft: DraftState) => void;
  onSubmit: () => void;
  onReview: (action: 'approve' | 'request-changes' | 'reject', reason: string) => void;
  onPreview: () => void;
}) {
  const { t } = useI18n();
  const version = detail?.version ?? null;
  const reasonRequired = !reason.trim();

  return (
    <div className="space-y-3">
      <Field
        label={t('inventory.recipes.effectiveDate')}
        htmlFor="recipe-effective-date"
        required
        error={errors?.effectiveDate ? t(errors.effectiveDate) : undefined}
      >
        <input
          id="recipe-effective-date"
          type="date"
          max={today}
          className={controlClass}
          value={draft.effectiveBusinessDateLocal}
          disabled={!editable}
          onChange={(event) => onDraftChange({ ...draft, effectiveBusinessDateLocal: event.target.value })}
        />
      </Field>

      {!version?.id ? <p className="text-sm text-pos-text-secondary">{t('inventory.recipes.reviewAfterSave')}</p> : null}

      {version?.id ? (
        <dl className="grid gap-3 sm:grid-cols-3 text-xs">
          <Trace label={t('inventory.recipes.statusLabel')} value={t(`inventory.recipes.status.${version.status}`)} />
          <Trace label={t('inventory.recipes.revision')} value={String(version.revision)} />
          <Trace label={t('inventory.recipes.effectiveDate')} value={version.effective_business_date_local || '—'} />
          <Trace label={t('inventory.recipes.submittedBy')} value={version.submitted_by_employee_id ? employeeName(version.submitted_by_employee_id) : '—'} />
          <Trace label={t('inventory.recipes.submittedAt')} value={version.submitted_at?.slice(0, 19).replace('T', ' ') || '—'} />
          <Trace label={t('inventory.recipes.submitReason')} value={version.submit_reason || '—'} />
          {version.decision_reason ? <Trace label={t('inventory.recipes.decisionReason')} value={version.decision_reason} /> : null}
        </dl>
      ) : null}

      <label className="block">
        <span className="text-xs font-semibold text-pos-text-secondary">{t('inventory.recipes.reason')}</span>
        <textarea
          className="mt-1 h-20 w-full rounded border border-pos-border-strong bg-pos-surface p-2 text-sm text-pos-text-primary outline-none focus:border-pos-accent focus:ring-2 focus:ring-pos-accent-soft"
          value={reason}
          onChange={(event) => onReason(event.target.value)}
        />
      </label>

      {version?.id && version.status === 'draft' && permissions.submit ? (
        <div className="space-y-2">
          {dirty ? <p className="text-xs text-pos-warning">{t('inventory.recipes.submitAfterSave')}</p> : null}
          <Button icon={Send} disabled={busy || dirty} onClick={onSubmit}>{t('inventory.recipes.submit')}</Button>
        </div>
      ) : null}

      {version?.status === 'review_pending' && permissions.review ? (
        <div className="space-y-3 ui-section p-3">
          <h3 className="text-xs font-semibold text-pos-text-secondary">{t('inventory.recipes.impactTitle')}</h3>
          <p className="text-xs leading-relaxed text-pos-text-secondary">{t('inventory.recipes.impactBody')}</p>
          <ul className="space-y-1 text-xs text-pos-text-primary">
            <li>{t('inventory.recipes.impactEffectiveDate')}: <span className="[font-variant-numeric:tabular-nums]">{version.effective_business_date_local || '—'}</span></li>
            {calculation ? <li>{t('inventory.recipes.impactCalculation')}: {t(`inventory.recipes.calculation.${calculation.status}`)}</li> : null}
            {preview?.explosion ? <li>{t('inventory.recipes.impactLeaves')}: <span className="[font-variant-numeric:tabular-nums]">{preview.explosion.leaves.length}</span></li> : null}
          </ul>
          {!preview ? (
            <Button icon={RefreshCw} disabled={busy} onClick={onPreview}>{t('inventory.recipes.impactPreview')}</Button>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button icon={CheckCircle2} variant="primary" disabled={busy} onClick={() => onReview('approve', reason)}>{t('inventory.recipes.approve')}</Button>
            <Button disabled={busy || reasonRequired} title={reasonRequired ? t('inventory.recipes.reasonRequired') : undefined} onClick={() => onReview('request-changes', reason)}>
              {t('inventory.recipes.requestChanges')}
            </Button>
            <Button icon={XCircle} variant="destructive" disabled={busy || reasonRequired} title={reasonRequired ? t('inventory.recipes.reasonRequired') : undefined} onClick={() => onReview('reject', reason)}>
              {t('inventory.recipes.reject')}
            </Button>
          </div>
          {reasonRequired ? <p className="text-xs text-pos-text-secondary">{t('inventory.recipes.reasonRequired')}</p> : null}
        </div>
      ) : null}

      {approval ? (
        <div className="space-y-2 rounded border border-pos-border p-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone={approval.inventory_calculation.status === 'failed' ? 'danger' : approval.inventory_calculation.status === 'consistent' ? 'success' : 'warning'}>
              {t(`inventory.recipes.calculation.${approval.inventory_calculation.status}`)}
            </StatusBadge>
            <span className="text-pos-text-secondary">{t('inventory.recipes.approvedHint')}</span>
          </div>
          {approval.replay_job ? (
            <p className="[font-variant-numeric:tabular-nums] text-pos-text-secondary">
              {t('inventory.recipes.replayJob')}: {approval.replay_job.status} · {t('inventory.recipes.dirtyFrom')} {approval.replay_job.dirty_business_date_local || '—'}
            </p>
          ) : null}
          <p className="text-pos-text-secondary">
            {approval.edge_publication_updated ? t('inventory.recipes.edgeUpdated') : t('inventory.recipes.edgeUnchanged')}
          </p>
        </div>
      ) : null}
    </div>
  );
}

function Trace({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-pos-text-secondary">{label}</dt>
      <dd className="mt-0.5 truncate text-pos-text-primary">{value}</dd>
    </div>
  );
}
