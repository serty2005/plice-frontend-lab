import { useEffect, useRef, useState } from 'react';
import { CreditCard, Pencil, Plus } from 'lucide-react';
import { archiveManagedPaymentMethod, createManagedPaymentMethod, listManagedPaymentMethods, listRestaurantPaymentMethods, setRestaurantPaymentMethodEnabled, updateManagedPaymentMethod } from '../payment';
import { createAnalyticsCategory, listAnalyticsCategories } from '../catalog';
import { AnalyticsCategory } from '../catalog';
import { ManagedPaymentMethod } from '../payment';
import { useI18n } from '../../shared/i18n/I18nProvider';
import Badge from '../../shared/ui/Badge';
import Button, { IconButton } from '../../shared/ui/Button';
import ConfirmDialog from '../../shared/ui/ConfirmDialog';
import DataTable, { type DataTableColumn } from '../../shared/ui/DataTable';
import EmptyState from '../../shared/ui/EmptyState';
import Field, { fieldControlClass } from '../../shared/ui/Field';
import InlineCreateInput from '../../shared/ui/InlineCreateInput';
import LoadingSkeleton from '../../shared/ui/LoadingSkeleton';
import Modal from '../../shared/ui/Modal';
import { AnalyticsCategoryModal, type AnalyticsCategoryDraft } from '../../shared/ui/ReferenceModals';
import SafeErrorBanner from '../../shared/ui/SafeErrorBanner';
import StatusBadge from '../../shared/ui/StatusBadge';
import Toast, { useToast } from '../../shared/ui/Toast';

type Draft = {
  code: string;
  name: string;
  kind: 'cash' | 'card' | 'other';
  affects_cash_drawer: boolean;
  requires_provider: boolean;
  provider_id: string;
  accounting_tag: string;
  sort_order: number;
};

type RouteStatus = 'loading' | 'ready' | 'blocked';

const reservedCodes = new Set(['cash', 'card', 'other']);
const managedCodePattern = /^[a-z0-9_]+$/;
const emptyDraft: Draft = {
  code: '',
  name: '',
  kind: 'other',
  affects_cash_drawer: false,
  requires_provider: false,
  provider_id: '',
  accounting_tag: '',
  sort_order: 0,
};

// PaymentMethodsPage — tenant-level справочник способов оплаты (POS-172):
// список/CRUD доступны без выбранного ресторана. Если ресторан выбран в
// сайдбаре, дополнительная колонка позволяет точечно включить/выключить
// каждый метод именно для этого ресторана — enablement хранится отдельно от
// самого справочника и не требуется для базового просмотра/CRUD.
export default function PaymentMethodsPage({ restaurantId }: { restaurantId: string }) {
  const { t } = useI18n();
  const { toastMessage, showToast } = useToast();
  const scopeVersion = useRef(0);
  const [status, setStatus] = useState<RouteStatus>('loading');
  const [methods, setMethods] = useState<ManagedPaymentMethod[]>([]);
  const [restaurantEnabled, setRestaurantEnabledState] = useState<Record<string, boolean>>({});
  const [enablementBusyId, setEnablementBusyId] = useState<string | null>(null);
  const [enablementError, setEnablementError] = useState<unknown>(null);
  const [dialog, setDialog] = useState<ManagedPaymentMethod | 'new' | null>(null);
  const [methodToArchive, setMethodToArchive] = useState<ManagedPaymentMethod | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [mutationError, setMutationError] = useState<unknown>(null);
  const [mutating, setMutating] = useState(false);
  const [analyticsCategories, setAnalyticsCategories] = useState<AnalyticsCategory[]>([]);

  const load = async (version: number) => {
    setStatus('loading');
    setError(null);
    try {
      // Тенант-уровневый справочник — тот же источник значений "Тег", что и в
      // карточке позиции каталога и точке продаж. Включение по ресторану
      // грузится отдельным независимым запросом (см. loadEnablement) — иначе
      // медленный/зависший restaurant-scoped запрос блокировал бы отрисовку
      // всего tenant-wide справочника.
      const [next, nextAnalyticsCategories] = await Promise.all([
        listManagedPaymentMethods().then(managedOnly),
        listAnalyticsCategories().catch(() => []),
      ]);
      if (scopeVersion.current !== version) return;
      setMethods(sortMethods(next));
      setAnalyticsCategories(nextAnalyticsCategories);
      setStatus('ready');
    } catch (nextError) {
      if (scopeVersion.current !== version) return;
      setError(nextError);
      setStatus('blocked');
    }
  };

  const loadEnablement = async (scopeRestaurantId: string, version: number) => {
    if (!scopeRestaurantId) {
      setRestaurantEnabledState({});
      return;
    }
    try {
      const nextEnablement = await listRestaurantPaymentMethods(scopeRestaurantId);
      if (scopeVersion.current !== version) return;
      setRestaurantEnabledState(Object.fromEntries(nextEnablement.map((method) => [method.id, method.restaurant_enabled])));
    } catch (nextError) {
      if (scopeVersion.current === version) setEnablementError(nextError);
    }
  };

  useEffect(() => {
    const version = scopeVersion.current + 1;
    scopeVersion.current = version;
    setDialog(null);
    setMethodToArchive(null);
    setMutationError(null);
    setMutating(false);
    setEnablementError(null);
    setRestaurantEnabledState({});
    void load(version);
    void loadEnablement(restaurantId, version);
  }, [restaurantId]);

  const save = async (draft: Draft) => {
    if (mutating) return;
    const version = scopeVersion.current;
    setMutating(true);
    setMutationError(null);
    try {
      const payload = normalizeDraft(draft);
      const saved = dialog === 'new'
        ? await createManagedPaymentMethod(payload)
        : dialog ? await updateManagedPaymentMethod(dialog.id, withoutCode(payload)) : null;
      if (!saved || scopeVersion.current !== version) return;
      setMethods((current) => sortMethods(managedOnly([...current.filter((item) => item.id !== saved.id), saved])));
      showToast(dialog === 'new' ? t('paymentMethods.toast.created') : t('paymentMethods.toast.updated'));
      setDialog(null);
    } catch (nextError) {
      if (scopeVersion.current === version) setMutationError(nextError);
    } finally {
      if (scopeVersion.current === version) setMutating(false);
    }
  };

  const archive = async () => {
    if (!methodToArchive || mutating) return;
    const version = scopeVersion.current;
    setMutating(true);
    setMutationError(null);
    try {
      const saved = await archiveManagedPaymentMethod(methodToArchive.id);
      if (scopeVersion.current !== version) return;
      setMethods((current) => sortMethods(current.map((item) => item.id === saved.id ? saved : item)));
      setMethodToArchive(null);
      setDialog(null);
      showToast(t('paymentMethods.toast.archived'));
    } catch (nextError) {
      if (scopeVersion.current === version) setMutationError(nextError);
    } finally {
      if (scopeVersion.current === version) setMutating(false);
    }
  };

  const toggleRestaurantEnabled = async (method: ManagedPaymentMethod) => {
    if (!restaurantId || enablementBusyId) return;
    const version = scopeVersion.current;
    const next = !restaurantEnabled[method.id];
    setEnablementBusyId(method.id);
    setEnablementError(null);
    try {
      const saved = await setRestaurantPaymentMethodEnabled(restaurantId, method.id, next);
      if (scopeVersion.current !== version) return;
      setRestaurantEnabledState((current) => ({ ...current, [saved.id]: saved.restaurant_enabled }));
    } catch (nextError) {
      if (scopeVersion.current === version) setEnablementError(nextError);
    } finally {
      if (scopeVersion.current === version) setEnablementBusyId(null);
    }
  };

  return (
    <section className="space-y-5">
      {status === 'loading' ? <LoadingSkeleton cards={3} className="grid gap-3 lg:grid-cols-3" /> : null}
      {status === 'blocked' ? (
        <div className="space-y-3">
          <SafeErrorBanner error={error} />
          <EmptyState title={t('paymentMethods.blockedTitle')} description={t('paymentMethods.blockedDescription')} />
          <Button onClick={() => void load(scopeVersion.current)}>{t('paymentMethods.actions.retry')}</Button>
        </div>
      ) : null}
      {status === 'ready' && mutationError ? <SafeErrorBanner error={mutationError} /> : null}
      {status === 'ready' && enablementError ? <SafeErrorBanner error={enablementError} /> : null}
      {status === 'ready' ? (
        <PaymentMethodsDirectory
          methods={methods}
          restaurantId={restaurantId}
          restaurantEnabled={restaurantEnabled}
          enablementBusyId={enablementBusyId}
          onCreate={() => { setMutationError(null); setDialog('new'); }}
          onEdit={(method) => { setMutationError(null); setDialog(method); }}
          onToggleRestaurantEnabled={(method) => void toggleRestaurantEnabled(method)}
        />
      ) : null}

      <PaymentMethodModal
        method={dialog}
        open={dialog !== null}
        saving={mutating}
        error={mutationError}
        analyticsCategories={analyticsCategories}
        onCreateAnalyticsCategory={async (values) => {
          const created = await createAnalyticsCategory(createAnalyticsCategoryPayload(values));
          setAnalyticsCategories((current) => [...current, created]);
          return created;
        }}
        onClose={() => { if (!mutating) { setMutationError(null); setDialog(null); } }}
        onSave={save}
        onArchive={(method) => setMethodToArchive(method)}
      />
      <ConfirmDialog
        open={methodToArchive !== null}
        onCancel={() => setMethodToArchive(null)}
        onConfirm={() => void archive()}
        title={t('paymentMethods.confirmArchiveTitle')}
        description={t('paymentMethods.confirmArchiveBody')}
        confirmLabel={t('paymentMethods.actions.archive')}
        cancelLabel={t('paymentMethods.actions.cancel')}
        disabled={mutating}
      />
      <Toast message={toastMessage} />
    </section>
  );
}

function PaymentMethodsDirectory({ methods, restaurantId, restaurantEnabled, enablementBusyId, onCreate, onEdit, onToggleRestaurantEnabled }: {
  methods: ManagedPaymentMethod[];
  restaurantId: string;
  restaurantEnabled: Record<string, boolean>;
  enablementBusyId: string | null;
  onCreate: () => void;
  onEdit: (method: ManagedPaymentMethod) => void;
  onToggleRestaurantEnabled: (method: ManagedPaymentMethod) => void;
}) {
  const { t } = useI18n();
  const columns: DataTableColumn<ManagedPaymentMethod>[] = [
    { key: 'name', header: t('paymentMethods.columns.name'), render: (method) => <span className="font-medium">{method.name}</span> },
    { key: 'code', header: t('paymentMethods.columns.code'), render: (method) => <span className="font-mono">{method.code}</span> },
    { key: 'kind', header: t('paymentMethods.columns.kind'), render: (method) => t(`paymentMethods.kinds.${method.kind}`) },
    { key: 'cashDrawer', header: t('paymentMethods.columns.cashDrawer'), render: (method) => method.affects_cash_drawer ? t('paymentMethods.labels.yes') : t('paymentMethods.labels.no') },
    { key: 'provider', header: t('paymentMethods.columns.provider'), render: (method) => method.requires_provider ? <Badge tone="warning" title={t('paymentMethods.providerUnavailable')}>{t('paymentMethods.providerRequired')}</Badge> : '—' },
    { key: 'status', header: t('paymentMethods.columns.status'), render: (method) => <StatusBadge tone={method.status === 'archived' ? 'neutral' : 'success'}>{method.status === 'archived' ? t('paymentMethods.disabled') : t('paymentMethods.enabled')}</StatusBadge> },
  ];
  if (restaurantId) {
    columns.push({
      key: 'restaurantEnabled',
      header: t('paymentMethods.columns.restaurantEnabled'),
      render: (method) => (
        <label className="flex items-center justify-end gap-2">
          <input
            type="checkbox"
            checked={Boolean(restaurantEnabled[method.id])}
            disabled={method.status === 'archived' || enablementBusyId === method.id}
            onChange={() => onToggleRestaurantEnabled(method)}
            className="h-4 w-4 accent-pos-accent"
          />
        </label>
      ),
      align: 'right',
    });
  }
  columns.push({ key: 'actions', header: t('paymentMethods.columns.actions'), align: 'right', render: (method) => <IconButton icon={Pencil} label={t('paymentMethods.actions.edit').replace('{name}', method.name)} onClick={() => onEdit(method)} /> });
  return (
    <section className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3"><CreditCard className="mt-0.5 h-4 w-4 text-pos-text-muted" /><div><h2 className="text-sm font-semibold text-pos-text-primary">{t('paymentMethods.directoryTitle')}</h2><p className="mt-1 text-xs text-pos-text-secondary">{restaurantId ? t('paymentMethods.directoryDescriptionWithRestaurant') : t('paymentMethods.directoryDescription')}</p></div></div>
        <Button variant="primary" icon={Plus} onClick={onCreate}>{t('paymentMethods.actions.create')}</Button>
      </div>
      {methods.length === 0 ? <EmptyState title={t('paymentMethods.emptyTitle')} description={t('paymentMethods.emptyDescription')} /> : (
        <DataTable columns={columns} rows={methods} rowKey={(method) => method.id} emptyLabel={t('paymentMethods.emptyTitle')} />
      )}
    </section>
  );
}

function PaymentMethodModal({ method, open, saving, error, analyticsCategories, onCreateAnalyticsCategory, onClose, onSave, onArchive }: {
  method: ManagedPaymentMethod | 'new' | null;
  open: boolean;
  saving: boolean;
  error: unknown;
  analyticsCategories: AnalyticsCategory[];
  onCreateAnalyticsCategory: (values: AnalyticsCategoryDraft) => Promise<AnalyticsCategory>;
  onClose: () => void;
  onSave: (draft: Draft) => Promise<void>;
  onArchive: (method: ManagedPaymentMethod) => void;
}) {
  const { t } = useI18n();
  const isNew = method === 'new';
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  useEffect(() => setDraft(method && method !== 'new' ? toDraft(method) : emptyDraft), [method]);
  const [categoryDraft, setCategoryDraft] = useState<AnalyticsCategoryDraft | null>(null);
  const [categorySaving, setCategorySaving] = useState(false);
  const [categoryError, setCategoryError] = useState<unknown>(null);
  const activeCategories = analyticsCategories.filter((category) => category.status !== 'archived');
  const codeError = isNew && draft.code && (!managedCodePattern.test(draft.code) || reservedCodes.has(draft.code))
    ? reservedCodes.has(draft.code) ? t('paymentMethods.validation.reservedCode') : t('paymentMethods.validation.invalidCode')
    : '';
  const valid = Boolean(draft.name.trim()) && (!isNew || Boolean(draft.code.trim()) && !codeError);
  const createCategory = async (values: AnalyticsCategoryDraft) => {
    setCategorySaving(true);
    setCategoryError(null);
    try {
      const created = await onCreateAnalyticsCategory(values);
      setDraft((current) => ({ ...current, accounting_tag: created.code }));
      setCategoryDraft(null);
    } catch (nextError) {
      setCategoryError(nextError);
    } finally {
      setCategorySaving(false);
    }
  };
  return (
    <Modal open={open} onClose={onClose} title={isNew ? t('paymentMethods.modal.createTitle') : t('paymentMethods.modal.editTitle')} closeLabel={t('paymentMethods.actions.close')} width="lg" footer={(
      <>
        {!isNew && method && method.status !== 'archived' ? <Button variant="destructive" className="mr-auto" disabled={saving} onClick={() => onArchive(method)}>{t('paymentMethods.actions.archive')}</Button> : null}
        <Button disabled={saving} onClick={onClose}>{t('paymentMethods.actions.cancel')}</Button>
        <Button variant="primary" disabled={saving || !valid} onClick={() => void onSave(draft)}>{saving ? t('ui.loading') : t('paymentMethods.actions.save')}</Button>
      </>
    )}>
      {error ? <SafeErrorBanner error={error} /> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('paymentMethods.form.code')} htmlFor="payment-method-code" required error={codeError} hint={!isNew ? t('paymentMethods.codeImmutable') : t('paymentMethods.codeHint')}><input id="payment-method-code" value={draft.code} maxLength={64} disabled={saving || !isNew} onChange={(event) => setDraft({ ...draft, code: event.target.value.toLowerCase() })} className={fieldControlClass(Boolean(codeError))} /></Field>
        <Field label={t('paymentMethods.form.name')} htmlFor="payment-method-name" required><input id="payment-method-name" value={draft.name} disabled={saving} onChange={(event) => setDraft({ ...draft, name: event.target.value })} className={fieldControlClass()} /></Field>
        <Field label={t('paymentMethods.form.kind')} htmlFor="payment-method-kind"><select id="payment-method-kind" value={draft.kind} disabled={saving} onChange={(event) => setDraft({ ...draft, kind: event.target.value as Draft['kind'] })} className={fieldControlClass()}><option value="cash">{t('paymentMethods.kinds.cash')}</option><option value="card">{t('paymentMethods.kinds.card')}</option><option value="other">{t('paymentMethods.kinds.other')}</option></select></Field>
        <Field label={t('paymentMethods.form.sortOrder')} htmlFor="payment-method-sort"><input id="payment-method-sort" type="number" value={draft.sort_order} disabled={saving} onChange={(event) => setDraft({ ...draft, sort_order: Number(event.target.value) })} className={fieldControlClass()} /></Field>
        <Field label={t('paymentMethods.form.accountingTag')} htmlFor="payment-method-accounting">
          <InlineCreateInput
            id="payment-method-accounting"
            value={draft.accounting_tag}
            options={activeCategories.map((category) => ({ value: category.code, label: category.name }))}
            addLabel={t('catalog.items.fields.accountingCategoryCreate')}
            disabled={saving}
            onChange={(value) => setDraft({ ...draft, accounting_tag: value })}
            onAdd={() => setCategoryDraft({ name: draft.accounting_tag.trim(), code: tagCodeFromName(draft.accounting_tag), status: 'published' })}
          />
          <AnalyticsCategoryModal category={categoryDraft} open={categoryDraft !== null} saving={categorySaving} error={categoryError} onClose={() => setCategoryDraft(null)} onSave={createCategory} />
        </Field>
        <Field label={t('paymentMethods.form.providerId')} htmlFor="payment-method-provider"><input id="payment-method-provider" value={draft.provider_id} disabled={saving || !draft.requires_provider} onChange={(event) => setDraft({ ...draft, provider_id: event.target.value })} className={fieldControlClass()} /></Field>
        <Field label={t('paymentMethods.form.affectsCashDrawer')} htmlFor="payment-method-cash-drawer"><input id="payment-method-cash-drawer" type="checkbox" checked={draft.affects_cash_drawer} disabled={saving} onChange={(event) => setDraft({ ...draft, affects_cash_drawer: event.target.checked })} className="h-4 w-4 accent-pos-accent" /></Field>
        <Field label={t('paymentMethods.form.requiresProvider')} htmlFor="payment-method-requires-provider"><input id="payment-method-requires-provider" type="checkbox" checked={draft.requires_provider} disabled={saving} onChange={(event) => setDraft({ ...draft, requires_provider: event.target.checked })} className="h-4 w-4 accent-pos-accent" /></Field>
      </div>
      {draft.requires_provider ? <div className="rounded-xl border border-pos-warning/30 bg-pos-warning-soft p-3 text-xs text-pos-warning"><StatusBadge tone="warning">{t('paymentMethods.providerRequired')}</StatusBadge><p className="mt-2">{t('paymentMethods.providerUnavailable')}</p></div> : null}
    </Modal>
  );
}

function tagCodeFromName(name: string) {
  const code = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return code || `tag-${Date.now()}`;
}

function createAnalyticsCategoryPayload(draft: AnalyticsCategoryDraft) {
  const { status: _status, ...payload } = draft;
  return payload;
}


function managedOnly(methods: ManagedPaymentMethod[]) {
  return methods.filter((method) => !reservedCodes.has(method.code.toLowerCase()));
}

function sortMethods(methods: ManagedPaymentMethod[]) {
  return [...methods].sort((left, right) => left.sort_order - right.sort_order || left.code.localeCompare(right.code));
}

function toDraft(method: ManagedPaymentMethod): Draft {
  return {
    code: method.code,
    name: method.name,
    kind: method.kind,
    affects_cash_drawer: method.affects_cash_drawer,
    requires_provider: method.requires_provider,
    provider_id: method.provider_id,
    accounting_tag: method.accounting_tag,
    sort_order: method.sort_order,
  };
}

function normalizeDraft(draft: Draft): Draft {
  return {
    ...draft,
    code: draft.code.trim().toLowerCase(),
    name: draft.name.trim(),
    provider_id: draft.provider_id.trim(),
    accounting_tag: draft.accounting_tag.trim(),
  };
}

function withoutCode({ code: _code, ...payload }: Draft) {
  return payload;
}
