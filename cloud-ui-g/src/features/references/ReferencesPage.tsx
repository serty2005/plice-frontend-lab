import { useDraftGuard, useNavigationGuard } from '../../shared/navigation/DraftGuard';
import { useWorkspaceTab } from '../../shared/navigation/WorkspaceTabs';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Globe2, Hash, Pencil, Plus, Ruler, Tags } from 'lucide-react';
import { createAnalyticsCategory, createCatalogTag, listAnalyticsCategories, listCatalogTags, updateCatalogTag, updateAnalyticsCategory } from '../catalog';
import { createCurrency, createMeasurementUnit, createNumeratorConfig, deactivateCurrency, listCurrencies, listMeasurementUnits, listNumeratorConfigs, previewNumerator, updateCurrency, updateNumeratorConfig } from '../reference';
import { AnalyticsCategory, CatalogTag } from '../catalog';
import { Currency, formatUtcOffset, MeasurementUnit, NumeratorConfig, selectVisibleNumeratorTargets, selectEditableNumeratorTargets, useTimezoneCatalog, type TimezoneEntry } from '../reference';
import { listRestaurants, type Restaurant } from '../organization';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { useUserProfile } from '../../shared/profile/UserProfileProvider';
import { hasEntitlement } from '../../shared/licenseModules';
import { PaymentMethodsPage } from '../payment-methods';
import { FinancePage } from '../finance';
import { DeliveryCancelReasonsPanel } from '../pricing';
import Badge from '../../shared/ui/Badge';
import Button, { IconButton } from '../../shared/ui/Button';
import ConfirmDialog from '../../shared/ui/ConfirmDialog';
import DataTable, { type DataTableColumn } from '../../shared/ui/DataTable';
import EmptyState from '../../shared/ui/EmptyState';
import Field, { fieldControlClass } from '../../shared/ui/Field';
import LoadingSkeleton from '../../shared/ui/LoadingSkeleton';
import Modal from '../../shared/ui/Modal';
import SafeErrorBanner from '../../shared/ui/SafeErrorBanner';
import StatusBadge from '../../shared/ui/StatusBadge';
import Tabs from '../../shared/ui/Tabs';
import Toast, { useToast } from '../../shared/ui/Toast';
import { formatMoneyMinor } from '../../shared/utils/format';
import { AnalyticsCategoryModal, MeasurementUnitModal as SharedMeasurementUnitModal, NumeratorConfigModal, TagModal as SharedTagModal, measurementUnitLabel, type AnalyticsCategoryDraft, type NumeratorConfigDraft, type TagDraft as SharedTagDraft } from '../../shared/ui/ReferenceModals';

type ReferenceTab = 'currencies' | 'measurement-units' | 'tags' | 'analytics-categories' | 'timezones' | 'numerators' | 'payment-methods' | 'delivery-cancel-reasons' | 'legal-entities' | 'expense-categories';
type RouteStatus = 'loading' | 'ready' | 'blocked';

type CurrencyDraft = {
  currency_code: number;
  alpha_code: string;
  display_name: string;
  symbol: string;
  minor_unit_digits: number;
  locale: string;
  curr_basic_name: string;
  curr_add_name: string;
  show_add: boolean;
  show_currency_basic_name: boolean;
  active: boolean;
};

const emptyCurrencyDraft: CurrencyDraft = {
  currency_code: 0,
  alpha_code: '',
  display_name: '',
  symbol: '',
  minor_unit_digits: 0,
  locale: 'en-ID',
  curr_basic_name: '',
  curr_add_name: '',
  show_add: false,
  show_currency_basic_name: true,
  active: true,
};

type Props = {
  onChanged?: () => Promise<void>;
  restaurantId: string;
  entitlements: Record<string, boolean>;
  restaurants?: Restaurant[];
  currencies?: Currency[];
};

/** Новые финансовые справочники монтируются только по выбранной вкладке и действующим правам. */
export default function ReferencesPage(props: Props) {
  const { t } = useI18n();
  const { identity } = useUserProfile();
  const cloud =
    Boolean(identity) &&
    hasEntitlement(props.entitlements, "cloud-subscription");
  const tabs = referenceTabs(cloud, props.entitlements, identity);
  const [selectedTab, setTab] = useWorkspaceTab<ReferenceTab>(
    "currencies",
    tabs.map((item) => item.id),
  );
  const tab = tabs.some((item) => item.id === selectedTab)
    ? selectedTab
    : "currencies";
  if (!identity) return null;
  return (
    <section className="space-y-4 min-w-0">
      <Tabs
        tabs={tabs.map((item) => ({ id: item.id, label: t(item.label) }))}
        activeId={tab}
        onChange={(id) => setTab(id as ReferenceTab)}
      />
      {tab === "legal-entities" || tab === "expense-categories" ? (
        <FinancePage
          directory={tab}
          restaurantId={props.restaurantId}
          restaurants={props.restaurants ?? []}
          currencies={props.currencies ?? []}
        />
      ) : (
        <ReferenceDirectories {...props} tab={tab} />
      )}
    </section>
  );
}

function referenceTabs(
  cloud: boolean,
  entitlements: Record<string, boolean>,
  identity: ReturnType<typeof useUserProfile>["identity"],
) {
  const tabs: { id: ReferenceTab; label: string }[] = [
    { id: "currencies", label: "references.tabs.currencies" },
    { id: "measurement-units", label: "references.tabs.measurementUnits" },
  ];
  if (cloud)
    tabs.push(
      ...(hasEntitlement(entitlements, "kitchen-mode") ? [{ id: "tags" as const, label: "references.tabs.tags" }] : []),
      {
        id: "analytics-categories",
        label: "references.tabs.analyticsCategories",
      },
    );
  tabs.push(
    { id: "numerators", label: "references.tabs.numerators" },
    { id: "timezones", label: "references.tabs.timezones" },
  );
  if (cloud) tabs.push({ id: "payment-methods", label: "nav.paymentMethods" });
  if (cloud && hasEntitlement(entitlements, "delivery"))
    tabs.push({
      id: "delivery-cancel-reasons",
      label: "references.tabs.deliveryCancelReasons",
    });
  return [...tabs, ...financeReferenceTabs(cloud, identity)];
}

function financeReferenceTabs(
  cloud: boolean,
  identity: ReturnType<typeof useUserProfile>["identity"],
) {
  if (!cloud || !identity) return [];
  const tabs: { id: ReferenceTab; label: string }[] = [];
  if (identity.organization_manage || identity.legal_entities_view)
    tabs.push({ id: "legal-entities", label: "finance.legalEntities" });
  if (identity.organization_manage || identity.finance_view)
    tabs.push({ id: "expense-categories", label: "finance.categories" });
  return tabs;
}

function ReferenceDirectories({ onChanged, restaurantId, entitlements, tab }: Props & { tab: ReferenceTab }) {
  const { t } = useI18n();
  const { toastMessage, showToast } = useToast();
  const { identity } = useUserProfile(); const canManage = Boolean(identity?.organization_manage);
  const mutationPending = useRef(false); const generation = useRef(0);
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('active');
  const hasCloud = Boolean(identity) && hasEntitlement(entitlements, 'cloud-subscription');
  const hasKitchen = hasCloud && hasEntitlement(entitlements, 'kitchen-mode');
  const hasKitchenRef = useRef(hasKitchen); hasKitchenRef.current = hasKitchen;
  const hasCloudRef = useRef(hasCloud);
  hasCloudRef.current = hasCloud;
  const showPaymentMethodsTab = hasCloud;
  // Справочник причин отмены доставки нужен только при действующей лицензии delivery.
  const showCancelReasonsTab = hasCloud && hasEntitlement(entitlements, 'delivery');
  const [status, setStatus] = useState<RouteStatus>('loading');
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [measurementUnits, setMeasurementUnits] = useState<MeasurementUnit[]>([]);
  const [tags, setTags] = useState<CatalogTag[]>([]);
  const [analyticsCategories, setAnalyticsCategories] = useState<AnalyticsCategory[]>([]);
  const [numeratorConfigs, setNumeratorConfigs] = useState<NumeratorConfig[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [currencyDialog, setCurrencyDialog] = useState<Currency | 'new' | null>(null);
  const [unitDialogOpen, setUnitDialogOpen] = useState(false);
  const [tagDialog, setTagDialog] = useState<CatalogTag | 'new' | null>(null);
  const tagScope = JSON.stringify([restaurantId, identity?.employee_id, canManage, hasKitchen]);
  const activeTagContext = useRef({ tagScope });
  if (activeTagContext.current.tagScope !== tagScope) activeTagContext.current = { tagScope };
  const tagContext = activeTagContext.current;
  const tagDialogContext = useRef(tagContext);
  useEffect(() => { if (tagDialogContext.current !== tagContext) setTagDialog(null); }, [tagScope]);
  const [analyticsCategoryDialog, setAnalyticsCategoryDialog] = useState<AnalyticsCategory | 'new' | null>(null);
  const [numeratorDialog, setNumeratorDialog] = useState<NumeratorConfig | 'new' | null>(null);
  const financeNumeratorView = Boolean(identity?.organization_manage || identity?.finance_view);
  const visibleNumeratorTargets = useMemo(() => selectVisibleNumeratorTargets(entitlements, financeNumeratorView), [entitlements, financeNumeratorView]);
  const editableNumeratorTargets = selectEditableNumeratorTargets(visibleNumeratorTargets, identity);
  const canEditNumerator = (config: NumeratorConfig) => editableNumeratorTargets.includes(config.target_type);
  const numeratorScope = `${restaurantId}:${identity?.employee_id}:${editableNumeratorTargets.join(',')}:${visibleNumeratorTargets.join(',')}`;
  const activeNumeratorContext = useRef({ numeratorScope });
  if (activeNumeratorContext.current.numeratorScope !== numeratorScope) activeNumeratorContext.current = { numeratorScope };
  const numeratorContext = activeNumeratorContext.current;
  const numeratorDialogContext = useRef(numeratorContext);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => { setNumeratorDialog(null); }, [numeratorScope]);
  const numeratorDialogCurrent = editableNumeratorTargets.length > 0 && numeratorDialogContext.current === numeratorContext
    && (numeratorDialog === 'new' || (numeratorDialog !== null && editableNumeratorTargets.includes(numeratorDialog.target_type)));
  const [currencyToDeactivate, setCurrencyToDeactivate] = useState<Currency | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [mutationError, setMutationError] = useState<unknown>(null);
  const [mutating, setMutating] = useState(false);

  const reload = async (own = ++generation.current) => {
    const cloud = hasCloudRef.current;
    const [nextCurrencies, nextUnits, nextTags, nextAnalyticsCategories, nextNumerators, nextRestaurants] = await Promise.all([listCurrencies(), listMeasurementUnits(), hasKitchenRef.current ? listCatalogTags() : Promise.resolve([]), cloud ? listAnalyticsCategories() : Promise.resolve([]), listNumeratorConfigs(), cloud ? listRestaurants().catch((): Restaurant[] => []) : Promise.resolve([])]);
    if (own !== generation.current) return false;
    setCurrencies(nextCurrencies);
    setMeasurementUnits(nextUnits);
    setTags(nextTags);
    setAnalyticsCategories(nextAnalyticsCategories);
    setNumeratorConfigs(nextNumerators);
    setRestaurants(nextRestaurants);
    return true;
  };

  const loadInitial = async () => {
    const own = ++generation.current;
    setStatus('loading');
    setError(null);
    try {
      if (await reload(own)) setStatus('ready');
    } catch (nextError) {
      if (own !== generation.current) return;
      setError(nextError);
      setStatus('blocked');
    }
  };

  useEffect(() => {
    if (identity) void loadInitial();
    return () => { generation.current++; };
  }, [hasCloud, hasKitchen, identity?.employee_id, financeNumeratorView]);

  const saveCurrency = async (draft: CurrencyDraft) => {
    if (mutationPending.current || !canManage) return;
    mutationPending.current = true; setMutating(true);
    setMutationError(null);
    try {
      if (currencyDialog === 'new') await createCurrency(normalizeCurrencyDraft(draft));
      else if (currencyDialog) await updateCurrency(currencyDialog.alpha_code, currencyUpdatePayload(draft));
      showToast(currencyDialog === 'new' ? t('references.toast.currencyCreated') : t('references.toast.currencyUpdated'));
      setCurrencyDialog(null);
      await reload();
      await onChanged?.();
    } catch (nextError) {
      setMutationError(nextError);
    } finally {
      mutationPending.current = false; setMutating(false);
    }
  };

  const deactivate = async () => {
    if (!currencyToDeactivate || mutationPending.current || !canManage) return;
    mutationPending.current = true; setMutating(true);
    setMutationError(null);
    try {
      await deactivateCurrency(currencyToDeactivate.alpha_code);
      showToast(t('references.toast.currencyDeactivated'));
      setCurrencyToDeactivate(null); setCurrencyDialog(null);
      await reload(); await onChanged?.();
    } catch (nextError) {
      setMutationError(nextError);
    } finally {
      mutationPending.current = false; setMutating(false);
    }
  };

  const createUnit = async (code: string) => {
    if (mutationPending.current || !canManage) return;
    mutationPending.current = true; setMutating(true);
    setMutationError(null);
    try {
      await createMeasurementUnit({ code: code.trim().toLowerCase() });
      showToast(t('references.toast.measurementUnitCreated')); setUnitDialogOpen(false);
      setMeasurementUnits(await listMeasurementUnits());
    } catch (nextError) {
      setMutationError(nextError);
    } finally {
      mutationPending.current = false; setMutating(false);
    }
  };

  const saveTag = async (draft: SharedTagDraft) => {
    const current = () => mounted.current && activeTagContext.current === tagContext;
    if (!hasKitchen || !current() || tagDialogContext.current !== tagContext || mutationPending.current || !canManage || !hasCloudRef.current) return;
    mutationPending.current = true; setMutating(true);
    setMutationError(null);
    try {
      if (tagDialog === 'new') await createCatalogTag(createTagPayload(draft));
      else if (tagDialog) await updateCatalogTag(tagDialog.id, draft);
      if (!current()) return;
      showToast(tagDialog === 'new' ? t('references.toast.tagCreated') : t('references.toast.tagUpdated')); setTagDialog(null);
      await reload();
    } catch (nextError) {
      if (current()) setMutationError(nextError);
    } finally {
      mutationPending.current = false; setMutating(false);
    }
  };

  const saveAnalyticsCategory = async (draft: AnalyticsCategoryDraft) => {
    if (mutationPending.current || !canManage || !hasCloudRef.current) return;
    mutationPending.current = true; setMutating(true);
    setMutationError(null);
    try {
      if (analyticsCategoryDialog === 'new') await createAnalyticsCategory(createAnalyticsCategoryPayload(draft));
      else if (analyticsCategoryDialog) await updateAnalyticsCategory(analyticsCategoryDialog.id, draft);
      if (!hasCloudRef.current) return;
      showToast(analyticsCategoryDialog === 'new' ? t('references.toast.analyticsCategoryCreated') : t('references.toast.analyticsCategoryUpdated')); setAnalyticsCategoryDialog(null);
      setAnalyticsCategories(await listAnalyticsCategories());
    } catch (nextError) {
      setMutationError(nextError);
    } finally {
      mutationPending.current = false; setMutating(false);
    }
  };

  const saveNumeratorConfig = async (draft: NumeratorConfigDraft) => {
    if (mutationPending.current || !numeratorDialogCurrent || !editableNumeratorTargets.includes(draft.target_type) || (draft.target_type === 'finance_expense' && Boolean(draft.restaurant_id))) return;
    mutationPending.current = true; setMutating(true);
    setMutationError(null);
    const current = () => mounted.current && activeNumeratorContext.current === numeratorContext;
    try {
      // Параметры блочной выдачи принадлежат только заказам доставки.
      const blocks = draft.target_type === 'delivery_order' ? { block_size: Number(draft.block_size), block_low_water: Number(draft.block_low_water) } : {};
      if (numeratorDialog === 'new') {
        await createNumeratorConfig({ target_type: draft.target_type, restaurant_id: draft.restaurant_id, template: draft.template, reset_policy: draft.reset_policy, ...blocks });
      } else if (numeratorDialog) {
        await updateNumeratorConfig(numeratorDialog.id, { template: draft.template, reset_policy: draft.reset_policy, active: draft.active, ...blocks, ...financialNumeratorRevision(numeratorDialog) });
      }
      if (!current()) return;
      showToast(numeratorDialog === 'new' ? t('references.toast.numeratorCreated') : t('references.toast.numeratorUpdated')); setNumeratorDialog(null);
      const configs = await listNumeratorConfigs();
      if (current()) setNumeratorConfigs(configs);
    } catch (nextError) {
      if (current()) setMutationError(nextError);
    } finally {
      mutationPending.current = false; setMutating(false);
    }
  };

  if (!identity) return null;
  return (
    <section className="flex flex-col gap-4">
      <h2 className="sr-only">{t('references.pageTitle')}</h2><div className="sr-only" role="status"><RouteStatusBadge status={status} /></div>


      <div className="ui-toolbar"><input className="ui-input max-w-xs" value={query} onChange={(event) => setQuery(event.target.value)} aria-label={t('catalogMenu.search.label')} placeholder={t('catalogMenu.search.placeholder')} />
        {tab === 'currencies' ? <select className="ui-input w-auto" value={activeFilter} onChange={(event) => setActiveFilter(event.target.value)} aria-label={t('references.currency.columns.status')}><option value="">{t('catalogBrowse.allStatuses')}</option><option value="active">{t('references.status.active')}</option><option value="inactive">{t('references.status.inactive')}</option></select> : null}
      </div>
      {status === 'loading' ? <LoadingSkeleton cards={3} className="grid gap-3 lg:grid-cols-3" /> : null}
      {status === 'blocked' ? (
        <div className="space-y-3">
          <SafeErrorBanner error={error} />
          <EmptyState title={t('references.blockedTitle')} description={t('references.blockedDescription')} />
          <Button onClick={() => void loadInitial()}>{t('references.actions.retry')}</Button>
        </div>
      ) : null}
      {status === 'ready' && mutationError ? <SafeErrorBanner error={mutationError} /> : null}
      {status === 'ready' && tab === 'currencies' ? (
        <CurrencyDirectory
          currencies={currencies.filter((currency) => (!activeFilter || currency.active === (activeFilter === 'active')) && `${currency.alpha_code} ${currency.display_name}`.toLocaleLowerCase().includes(query.toLocaleLowerCase()))}
          canManage={canManage}
          onCreate={() => { setMutationError(null); setCurrencyDialog('new'); }}
          onEdit={(currency) => { setMutationError(null); setCurrencyDialog(currency); }}
        />
      ) : null}
      {status === 'ready' && tab === 'measurement-units' ? (
        <MeasurementUnitsDirectory canManage={canManage} units={measurementUnits.filter((unit) => `${unit.code} ${unit.display_name} ${unit.dimension} ${unit.canonical_unit_code}`.toLocaleLowerCase().includes(query.toLocaleLowerCase()))} onCreate={() => { setMutationError(null); setUnitDialogOpen(true); }} />
      ) : null}
      {status === 'ready' && tab === 'tags' ? (
        <TagsDirectory canManage={canManage} tags={tags.filter((tag) => `${tag.name} ${tag.code}`.toLocaleLowerCase().includes(query.toLocaleLowerCase()))} onCreate={() => { tagDialogContext.current = tagContext; setMutationError(null); setTagDialog('new'); }} onEdit={(tag) => { tagDialogContext.current = tagContext; setMutationError(null); setTagDialog(tag); }} />
      ) : null}
      {status === 'ready' && tab === 'analytics-categories' ? <AnalyticsCategoriesDirectory canManage={canManage} categories={analyticsCategories.filter((category) => `${category.name} ${category.code}`.toLocaleLowerCase().includes(query.toLocaleLowerCase()))} onCreate={() => { setMutationError(null); setAnalyticsCategoryDialog('new'); }} onEdit={(category) => { setMutationError(null); setAnalyticsCategoryDialog(category); }} /> : null}
      {status === 'ready' && tab === 'numerators' ? <NumeratorConfigsDirectory canUseBlocks={visibleNumeratorTargets.includes('delivery_order')} canManage={editableNumeratorTargets.length > 0} canEdit={canEditNumerator} restaurants={restaurants} configs={numeratorConfigs.filter((config) => visibleNumeratorTargets.includes(config.target_type) && `${t(`ux.numberingTargets.${config.target_type}`)} ${config.template}`.toLocaleLowerCase().includes(query.toLocaleLowerCase()))} onCreate={() => { numeratorDialogContext.current = numeratorContext; setMutationError(null); setNumeratorDialog('new'); }} onEdit={(config) => { numeratorDialogContext.current = numeratorContext; setMutationError(null); setNumeratorDialog(config); }} /> : null}
      {status === 'ready' && tab === 'timezones' ? <TimezonesDirectory query={query} /> : null}
      {status === 'ready' && tab === 'payment-methods' && showPaymentMethodsTab ? <PaymentMethodsPage restaurantId={restaurantId} /> : null}
      {status === 'ready' && tab === 'delivery-cancel-reasons' && showCancelReasonsTab ? <DeliveryCancelReasonsPanel canManage={canManage} /> : null}

      <CurrencyModal
        currency={currencyDialog}
        open={currencyDialog !== null}
        saving={mutating}
        error={mutationError}
        onClose={() => { if (!mutating) setCurrencyDialog(null); }}
        onSave={saveCurrency}
        onDeactivate={(currency) => setCurrencyToDeactivate(currency)}
      />
      <SharedMeasurementUnitModal
        open={unitDialogOpen}
        saving={mutating}
        error={mutationError}
        onClose={() => { if (!mutating) setUnitDialogOpen(false); }}
        onSave={createUnit}
      />
      {hasKitchen ? <SharedTagModal
        tag={tagDialog}
        open={tagDialog !== null && tagDialogContext.current === tagContext}
        saving={mutating}
        error={mutationError}
        onClose={() => { if (!mutating) setTagDialog(null); }}
        onSave={saveTag}
      /> : null}
      {hasCloud ? <AnalyticsCategoryModal
        category={analyticsCategoryDialog}
        open={analyticsCategoryDialog !== null}
        saving={mutating}
        error={mutationError}
        onClose={() => { if (!mutating) setAnalyticsCategoryDialog(null); }}
        onSave={saveAnalyticsCategory}
      /> : null}
      {numeratorDialogCurrent ? <NumeratorConfigModal
        key={numeratorScope}
        allowedTargetTypes={editableNumeratorTargets}
        restaurants={restaurants}
        config={numeratorDialog}
        open={numeratorDialog !== null}
        saving={mutating}
        error={mutationError}
        onClose={() => { if (!mutating) setNumeratorDialog(null); }}
        onSave={saveNumeratorConfig}
        onPreview={previewNumerator}
      /> : null}
      <ConfirmDialog
        open={currencyToDeactivate !== null}
        onCancel={() => setCurrencyToDeactivate(null)}
        onConfirm={() => void deactivate()}
        title={t('references.currency.confirmDeactivateTitle')}
        description={t('references.currency.confirmDeactivateBody')}
        confirmLabel={t('references.actions.deactivate')}
        cancelLabel={t('references.actions.cancel')}
        disabled={mutating}
      />
      <Toast message={toastMessage} />
    </section>
  );
}

function financialNumeratorRevision(config: NumeratorConfig) {
  return config.target_type === 'finance_expense' ? { expected_revision: config.revision } : {};
}

function createTagPayload(draft: SharedTagDraft) {
  const { status: _status, ...payload } = draft;
  return payload;
}

function createAnalyticsCategoryPayload(draft: AnalyticsCategoryDraft) {
  const { status: _status, ...payload } = draft;
  return payload;
}

function RouteStatusBadge({ status }: { status: RouteStatus }) {
  const { t } = useI18n();
  return (
    <StatusBadge tone={status === 'ready' ? 'success' : status === 'loading' ? 'accent' : 'warning'}>
      {status === 'ready' ? t('status.ready') : status === 'loading' ? t('status.loading') : t('status.blocked')}
    </StatusBadge>
  );
}

function CurrencyDirectory({ canManage, currencies, onCreate, onEdit }: { canManage: boolean; currencies: Currency[]; onCreate: () => void; onEdit: (currency: Currency) => void }) {
  const { t } = useI18n();
  const columns: DataTableColumn<Currency>[] = [
    { key: 'alpha', header: t('references.currency.columns.alphaCode'), render: (currency) => canManage ? <button type="button" className="ui-link font-mono font-semibold" onClick={() => onEdit(currency)}>{currency.alpha_code}</button> : <span className="font-mono font-semibold">{currency.alpha_code}</span> },
    { key: 'numeric', header: t('references.currency.columns.numericCode'), render: (currency) => <span className="font-mono">{currency.currency_code}</span> },
    { key: 'name', header: t('references.currency.columns.name'), render: (currency) => currency.display_name },
    { key: 'locale', header: t('references.currency.columns.locale'), render: (currency) => currency.locale || '—' },
    {
      key: 'preview',
      header: t('references.currency.columns.preview'),
      align: 'right',
      render: (currency) => formatMoneyMinor(100000, {
        code: currency.alpha_code,
        symbol: currency.symbol,
        minorUnitDigits: currency.minor_unit_digits,
        locale: currency.locale,
      }),
    },
    { key: 'status', header: t('references.currency.columns.status'), render: (currency) => <StatusBadge tone={currency.active ? 'success' : 'neutral'}>{currency.active ? t('references.status.active') : t('references.status.inactive')}</StatusBadge> },
    { key: 'actions', header: t('references.columns.actions'), align: 'right', render: (currency) => <IconButton icon={Pencil} label={t('references.currency.actions.edit').replace('{code}', currency.alpha_code)} disabled={!canManage} onClick={() => onEdit(currency)} /> },
  ];
  return (
    <section className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div><h2 className="text-sm font-semibold text-pos-text-primary">{t('references.currency.title')}</h2><p className="mt-1 text-xs text-pos-text-secondary">{t('references.currency.description')}</p></div>
        <Button disabled={!canManage} variant="primary" icon={Plus} onClick={onCreate}>{t('references.currency.actions.create')}</Button>
      </div>
      {currencies.length === 0 ? <EmptyState title={t('references.currency.emptyTitle')} description={t('references.currency.emptyDescription')} /> : (
        <DataTable columns={columns} rows={currencies} rowKey={(currency) => currency.alpha_code} emptyLabel={t('references.currency.emptyTitle')} />
      )}
    </section>
  );
}

function MeasurementUnitsDirectory({ canManage, units, onCreate }: { canManage: boolean; units: MeasurementUnit[]; onCreate: () => void }) {
  const { t } = useI18n();
  const columns: DataTableColumn<MeasurementUnit>[] = [
    { key: 'code', header: t('references.measurementUnits.columns.code'), render: (unit) => <div><span className="font-mono font-semibold">{unit.code}</span><p className="text-xs text-pos-text-muted">{measurementUnitLabel(unit, t)}</p></div> },
    { key: 'source', header: t('references.measurementUnits.columns.source'), render: (unit) => unit.is_system ? t('references.measurementUnits.system') : t('references.measurementUnits.custom') },
    { key: 'status', header: t('references.measurementUnits.columns.status'), render: (unit) => <StatusBadge tone={unit.active ? 'success' : 'neutral'}>{unit.active ? t('references.status.active') : t('references.status.inactive')}</StatusBadge> },
    { key: 'dimension', header: t('referenceBrowse.family'), render: (unit) => t(`referenceBrowse.dimensions.${unit.dimension || 'other'}`) },
    { key: 'canonical', header: t('referenceBrowse.canonical'), render: (unit) => unit.canonical_unit_code || '—' },
    { key: 'precision', header: t('referenceBrowse.precision'), align: 'right', render: (unit) => unit.precision_digits },
  ];
  return (
    <section className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3"><Ruler className="mt-0.5 h-4 w-4 text-pos-text-muted" /><div><h2 className="text-sm font-semibold text-pos-text-primary">{t('references.measurementUnits.title')}</h2><p className="mt-1 text-xs text-pos-text-secondary">{t('references.measurementUnits.description')}</p></div></div>
        <Button disabled={!canManage} variant="primary" icon={Plus} onClick={onCreate}>{t('references.measurementUnits.actions.create')}</Button>
      </div>
      {units.length === 0 ? <EmptyState title={t('references.measurementUnits.emptyTitle')} description={t('references.measurementUnits.emptyDescription')} /> : (
        <DataTable columns={columns} rows={units} rowKey={(unit) => unit.code} emptyLabel={t('references.measurementUnits.emptyTitle')} />
      )}
    </section>
  );
}

function TagsDirectory({ canManage, tags, onCreate, onEdit }: { canManage: boolean; tags: CatalogTag[]; onCreate: () => void; onEdit: (tag: CatalogTag) => void }) {
  const { t } = useI18n();
  const columns: DataTableColumn<CatalogTag>[] = [
    { key: 'name', header: t('references.tags.columns.name'), render: (tag) => canManage ? <button type="button" className="ui-link text-left font-semibold" onClick={() => onEdit(tag)}>{tag.name}</button> : <span className="font-semibold">{tag.name}</span> },
    { key: 'code', header: t('references.tags.columns.code'), render: (tag) => <span className="font-mono text-xs">{tag.code}</span> },
    { key: 'status', header: t('references.tags.columns.status'), render: (tag) => <StatusBadge tone={tag.status === 'published' ? 'success' : tag.status === 'draft' ? 'warning' : 'neutral'}>{t(`catalog.statuses.${tag.status}`)}</StatusBadge> },
    { key: 'actions', header: t('references.columns.actions'), align: 'right', render: (tag) => <IconButton icon={Pencil} label={t('references.tags.actions.edit').replace('{name}', tag.name)} disabled={!canManage} onClick={() => onEdit(tag)} /> },
  ];
  return (
    <section className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3"><Tags className="mt-0.5 h-4 w-4 text-pos-text-muted" /><div><h2 className="text-sm font-semibold text-pos-text-primary">{t('references.tags.title')}</h2><p className="mt-1 text-xs text-pos-text-secondary">{t('references.tags.description')}</p></div></div>
        <Button disabled={!canManage} variant="primary" icon={Plus} onClick={onCreate}>{t('references.tags.actions.create')}</Button>
      </div>
      {tags.length === 0 ? <EmptyState title={t('references.tags.emptyTitle')} description={t('references.tags.emptyDescription')} /> : (
        <DataTable columns={columns} rows={tags} rowKey={(tag) => tag.id} emptyLabel={t('references.tags.emptyTitle')} />
      )}
    </section>
  );
}

function AnalyticsCategoriesDirectory({ canManage, categories, onCreate, onEdit }: { canManage: boolean; categories: AnalyticsCategory[]; onCreate: () => void; onEdit: (category: AnalyticsCategory) => void }) {
  const { t } = useI18n();
  const columns: DataTableColumn<AnalyticsCategory>[] = [
    { key: 'name', header: t('references.analyticsCategories.columns.name'), render: (category) => canManage ? <button type="button" className="ui-link text-left font-semibold" onClick={() => onEdit(category)}>{category.name}</button> : <span className="font-semibold">{category.name}</span> },
    { key: 'code', header: t('references.analyticsCategories.columns.code'), render: (category) => <span className="font-mono text-xs">{category.code}</span> },
    { key: 'status', header: t('references.analyticsCategories.columns.status'), render: (category) => <StatusBadge tone={category.status === 'published' ? 'success' : category.status === 'draft' ? 'warning' : 'neutral'}>{t(`catalog.statuses.${category.status}`)}</StatusBadge> },
    { key: 'actions', header: t('references.columns.actions'), align: 'right', render: (category) => <IconButton icon={Pencil} label={t('references.analyticsCategories.actions.edit').replace('{name}', category.name)} disabled={!canManage} onClick={() => onEdit(category)} /> },
  ];
  return (
    <section className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3"><BookOpen className="mt-0.5 h-4 w-4 text-pos-text-muted" /><div><h2 className="text-sm font-semibold text-pos-text-primary">{t('references.analyticsCategories.title')}</h2><p className="mt-1 text-xs text-pos-text-secondary">{t('references.analyticsCategories.description')}</p></div></div>
        <Button disabled={!canManage} variant="primary" icon={Plus} onClick={onCreate}>{t('references.analyticsCategories.actions.create')}</Button>
      </div>
      {categories.length === 0 ? <EmptyState title={t('references.analyticsCategories.emptyTitle')} description={t('references.analyticsCategories.emptyDescription')} /> : (
        <DataTable columns={columns} rows={categories} rowKey={(category) => category.id} emptyLabel={t('references.analyticsCategories.emptyTitle')} />
      )}
    </section>
  );
}

function NumeratorConfigsDirectory({ canManage, canEdit, canUseBlocks, configs, restaurants, onCreate, onEdit }: { canManage: boolean; canUseBlocks: boolean; canEdit: (config: NumeratorConfig) => boolean; configs: NumeratorConfig[]; restaurants: Restaurant[]; onCreate: () => void; onEdit: (config: NumeratorConfig) => void }) {
  const { t } = useI18n();
  const columns: DataTableColumn<NumeratorConfig>[] = [
    { key: 'target_type', header: t('references.numerators.columns.targetType'), render: (config) => canEdit(config) ? <button type="button" className="ui-link text-left" onClick={() => onEdit(config)}>{t(`ux.numberingTargets.${config.target_type}`)}</button> : t(`ux.numberingTargets.${config.target_type}`) },
    { key: 'restaurant', header: t('references.numerators.columns.scope'), render: (config) => config.restaurant_id ? restaurants.find(item => item.id === config.restaurant_id)?.name ?? t('ux.restaurantUnavailable') : t('references.numerators.globalScope') },
    { key: 'template', header: t('references.numerators.columns.template'), render: (config) => <span className="font-mono text-xs">{config.template}</span> },
    { key: 'reset_policy', header: t('references.numerators.columns.resetPolicy'), render: (config) => t(`references.numerators.resetPolicies.${config.reset_policy}`) },
    { key: 'blocks', header: t('references.numerators.columns.blocks'), render: (config) => config.block_size == null ? '—' : t('references.numerators.blocksValue').replace('{size}', String(config.block_size)).replace('{low}', String(config.block_low_water ?? 0)) },
    { key: 'status', header: t('references.numerators.columns.status'), render: (config) => <StatusBadge tone={config.active ? 'success' : 'neutral'}>{config.active ? t('references.status.active') : t('references.status.inactive')}</StatusBadge> },
    { key: 'actions', header: t('references.columns.actions'), align: 'right', render: (config) => <IconButton icon={Pencil} label={t('references.numerators.actions.edit').replace('{targetType}', t(`ux.numberingTargets.${config.target_type}`))} disabled={!canEdit(config)} onClick={() => onEdit(config)} /> },
  ];
  return (
    <section className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3"><Hash className="mt-0.5 h-4 w-4 text-pos-text-muted" /><div><h2 className="text-sm font-semibold text-pos-text-primary">{t('references.numerators.title')}</h2><p className="mt-1 text-xs text-pos-text-secondary">{t('references.numerators.description')}</p></div></div>
        <Button disabled={!canManage} variant="primary" icon={Plus} onClick={onCreate}>{t('references.numerators.actions.create')}</Button>
      </div>
      {configs.length === 0 ? <EmptyState title={t('references.numerators.emptyTitle')} description={t('references.numerators.emptyDescription')} /> : (
        <DataTable columns={columns.filter(column => canUseBlocks || column.key !== 'blocks')} rows={configs} rowKey={(config) => config.id} emptyLabel={t('references.numerators.emptyTitle')} />
      )}
    </section>
  );
}

// Справочник часовых поясов приходит с сервера и только просматривается:
// записи статические и генерируются из tzdata вместе со сборкой Cloud.
function TimezonesDirectory({ query }: { query: string }) {
  const { t } = useI18n();
  const { entries, loading, error } = useTimezoneCatalog();
  const needle = query.trim().toLocaleLowerCase();
  const rows = needle ? entries.filter((entry) => `${formatUtcOffset(entry.standard_offset_minutes)} ${entry.primary} ${entry.aliases.join(' ')}`.toLocaleLowerCase().includes(needle)) : entries;
  const columns: DataTableColumn<TimezoneEntry>[] = [
    { key: 'offset', header: t('references.timezones.columns.offset'), render: (entry) => <span className="font-mono whitespace-nowrap">{formatUtcOffset(entry.standard_offset_minutes)}</span> },
    { key: 'dst', header: t('references.timezones.columns.dst'), render: (entry) => entry.observes_dst ? <Badge tone="accent">{t('timezoneCatalog.dst')}</Badge> : <span className="text-pos-text-muted">{t('references.timezones.noDst')}</span> },
    { key: 'primary', header: t('references.timezones.columns.primary'), render: (entry) => <span className="font-mono">{entry.primary}</span> },
    { key: 'aliases', header: t('references.timezones.columns.aliases'), render: (entry) => entry.aliases.length ? <span className="font-mono text-xs text-pos-text-secondary">{entry.aliases.join(', ')}</span> : <span className="text-pos-text-muted">—</span> },
  ];
  return (
    <section className="space-y-3">
      <div className="flex items-start gap-3"><Globe2 className="mt-0.5 h-4 w-4 text-pos-text-muted" /><div><h2 className="text-sm font-semibold text-pos-text-primary">{t('references.timezones.title')}</h2><p className="mt-1 text-xs text-pos-text-secondary">{t('references.timezones.description')}</p></div></div>
      {loading ? <LoadingSkeleton cards={1} /> : error ? <SafeErrorBanner error={error} /> : (
        <DataTable columns={columns} rows={rows} rowKey={(entry) => entry.id} emptyLabel={t('references.timezones.empty')} />
      )}
    </section>
  );
}

function CurrencyModal({ currency, open, saving, error, onClose, onSave, onDeactivate }: {
  currency: Currency | 'new' | null;
  open: boolean;
  saving: boolean;
  error: unknown;
  onClose: () => void;
  onSave: (draft: CurrencyDraft) => Promise<void>;
  onDeactivate: (currency: Currency) => void;
}) {
  const { t } = useI18n();
  const isNew = currency === 'new';
  const [draft, setDraft] = useState<CurrencyDraft>(emptyCurrencyDraft);
  useEffect(() => {
    setDraft(currency && currency !== 'new' ? toCurrencyDraft(currency) : emptyCurrencyDraft);
  }, [currency]);
  const { requestNavigation } = useNavigationGuard();
  const snapshot = currency && currency !== 'new' ? toCurrencyDraft(currency) : emptyCurrencyDraft;
  useDraftGuard(open && JSON.stringify(draft) !== JSON.stringify(snapshot), () => setDraft(snapshot));
  const close = () => { if (!saving) requestNavigation(onClose); };
  const valid = /^[A-Z]{3}$/.test(draft.alpha_code.trim()) && Number.isInteger(draft.currency_code) && draft.currency_code > 0 && Number.isInteger(draft.minor_unit_digits) && draft.minor_unit_digits >= 0 && draft.minor_unit_digits <= 4 && Boolean(draft.display_name.trim() && draft.symbol.trim()) && validLocale(draft.locale);
  return (
    <Modal open={open} onClose={close} title={isNew ? t('references.currency.modal.createTitle') : t('references.currency.modal.editTitle')} closeLabel={t('references.actions.close')} width="lg" footer={(
      <>
        {!isNew && currency && currency.active ? <Button variant="destructive" className="mr-auto" disabled={saving} onClick={() => onDeactivate(currency)}>{t('references.actions.deactivate')}</Button> : null}
        <Button disabled={saving} onClick={close}>{t('references.actions.cancel')}</Button>
        <Button variant="primary" disabled={saving || !valid} onClick={() => void onSave(draft)}>{saving ? t('ui.loading') : t('references.actions.save')}</Button>
      </>
    )}>
      {error ? <SafeErrorBanner error={error} /> : null}
      <label className="flex items-center gap-2"><input type="checkbox" checked={draft.active} disabled={saving} onChange={(event) => setDraft({ ...draft, active: event.target.checked })} />{t('references.status.active')}</label>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('references.currency.form.alphaCode')} htmlFor="reference-currency-alpha" required hint={!isNew ? t('references.currency.identityImmutable') : undefined}><input id="reference-currency-alpha" value={draft.alpha_code} maxLength={3} disabled={saving || !isNew} onChange={(event) => setDraft({ ...draft, alpha_code: event.target.value.toUpperCase() })} className={fieldControlClass()} /></Field>
        <Field label={t('references.currency.form.numericCode')} htmlFor="reference-currency-numeric" required hint={!isNew ? t('references.currency.identityImmutable') : undefined}><input id="reference-currency-numeric" type="number" min="1" value={draft.currency_code || ''} disabled={saving || !isNew} onChange={(event) => setDraft({ ...draft, currency_code: Number(event.target.value) })} className={fieldControlClass()} /></Field>
        <Field label={t('references.currency.form.displayName')} htmlFor="reference-currency-name" required><input id="reference-currency-name" value={draft.display_name} disabled={saving} onChange={(event) => setDraft({ ...draft, display_name: event.target.value })} className={fieldControlClass()} /></Field>
        <Field label={t('references.currency.form.symbol')} htmlFor="reference-currency-symbol" required><input id="reference-currency-symbol" value={draft.symbol} disabled={saving} onChange={(event) => setDraft({ ...draft, symbol: event.target.value })} className={fieldControlClass()} /></Field>
        <Field label={t('references.currency.form.minorUnitDigits')} htmlFor="reference-currency-digits"><input id="reference-currency-digits" type="number" min="0" max="4" value={draft.minor_unit_digits} disabled={saving} onChange={(event) => setDraft({ ...draft, minor_unit_digits: Number(event.target.value) })} className={fieldControlClass()} /></Field>
        <Field label={t('references.currency.form.locale')} htmlFor="reference-currency-locale"><input id="reference-currency-locale" value={draft.locale} disabled={saving} onChange={(event) => setDraft({ ...draft, locale: event.target.value })} className={fieldControlClass()} /></Field>
        <Field label={t('references.currency.form.currBasicName')} htmlFor="reference-currency-basic"><input id="reference-currency-basic" value={draft.curr_basic_name} disabled={saving} onChange={(event) => setDraft({ ...draft, curr_basic_name: event.target.value })} className={fieldControlClass()} /></Field>
        <Field label={t('references.currency.form.currAddName')} htmlFor="reference-currency-add"><input id="reference-currency-add" value={draft.curr_add_name} disabled={saving} onChange={(event) => setDraft({ ...draft, curr_add_name: event.target.value })} className={fieldControlClass()} /></Field>
        <Field label={t('references.currency.form.showAdd')} htmlFor="reference-currency-show-add"><input id="reference-currency-show-add" type="checkbox" checked={draft.show_add} disabled={saving} onChange={(event) => setDraft({ ...draft, show_add: event.target.checked })} className="h-4 w-4 accent-pos-accent" /></Field>
        <Field label={t('references.currency.form.showCurrencyBasicName')} htmlFor="reference-currency-show-basic"><input id="reference-currency-show-basic" type="checkbox" checked={draft.show_currency_basic_name} disabled={saving} onChange={(event) => setDraft({ ...draft, show_currency_basic_name: event.target.checked })} className="h-4 w-4 accent-pos-accent" /></Field>
      </div>
      <div className="rounded border border-pos-border bg-pos-surface-raised p-3 text-sm text-pos-text-primary [font-variant-numeric:tabular-nums]">{t('references.currency.preview')}: {formatMoneyMinor(100000, { code: draft.alpha_code || 'IDR', symbol: draft.symbol, minorUnitDigits: draft.minor_unit_digits, locale: validLocale(draft.locale) ? draft.locale : 'en-ID' })}</div>
    </Modal>
  );
}

function validLocale(value: string) { try { new Intl.NumberFormat(value || 'en-ID'); return true; } catch { return false; } }

function toCurrencyDraft(currency: Currency): CurrencyDraft {
  return {
    currency_code: currency.currency_code,
    alpha_code: currency.alpha_code,
    display_name: currency.display_name,
    symbol: currency.symbol,
    minor_unit_digits: currency.minor_unit_digits,
    locale: currency.locale,
    curr_basic_name: currency.curr_basic_name,
    curr_add_name: currency.curr_add_name,
    show_add: currency.show_add,
    show_currency_basic_name: currency.show_currency_basic_name,
    active: currency.active,
  };
}

function normalizeCurrencyDraft(draft: CurrencyDraft) {
  return {
    ...draft,
    alpha_code: draft.alpha_code.trim().toUpperCase(),
    display_name: draft.display_name.trim(),
    symbol: draft.symbol.trim(),
    locale: draft.locale.trim(),
    curr_basic_name: draft.curr_basic_name.trim(),
    curr_add_name: draft.curr_add_name.trim(),
  };
}

function currencyUpdatePayload(draft: CurrencyDraft) {
  const { alpha_code: _alphaCode, currency_code: _currencyCode, ...payload } = normalizeCurrencyDraft(draft);
  return payload;
}
