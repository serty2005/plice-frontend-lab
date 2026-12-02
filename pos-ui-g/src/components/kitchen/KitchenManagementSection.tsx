import { useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCcw } from 'lucide-react';

import { canUsePermission } from '../../context/featureProviderHelpers';
import { useInfoCenter } from '../../context/InfoCenterContext';
import { useAuth } from '../../features/auth/useAuth';
import { useExchange } from '../../features/exchange/useExchange';
import { ApiError, createApiClient } from '../../shared/api/client';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { hasEntitlement } from '../../shared/licenseModules';
import { PosBanner, PosButton, PosSectionHeader, PosTabs } from '../../shared/ui';
import { permissions } from '../../types';
import { KitchenCatalogSuggestionForm } from './KitchenCatalogSuggestionForm';
import { KitchenProposalList } from './KitchenProposalList';
import { KitchenRecipeBoard } from './KitchenRecipeBoard';
import { KitchenRecipeTab } from './KitchenRecipeTab';
import { KitchenStopListBoard } from './KitchenStopListBoard';
import { KitchenStopListTab } from './KitchenStopListTab';
import type {
  BackendCatalogItem,
  BackendKitchenProposal,
  BackendKitchenRecipe,
  BackendKitchenStopListState,
} from '../../shared/api/schemas';
import {
  addRecipeEditLine,
  buildRecipeSuggestionRequestBody,
  catalogKind,
  createInitialRecipeEditDraft,
  diffRecipeEditDraft,
  getRecipeIngredients,
  isRecipeDraftSubmittable,
  localizedError,
  removeRecipeEditLine,
  selectedRecipeVersionId,
  updateRecipeEditLine,
  type CatalogSuggestionState,
  type RecipeEditDraftState,
  type StopListFormState,
} from './kitchenHelpers';

export type KitchenTab = 'recipes' | 'suggestions' | 'stop_list' | 'my_proposals';

const allKitchenTabs: KitchenTab[] = ['recipes', 'suggestions', 'stop_list', 'my_proposals'];

/**
 * Рабочее место шефа отделено от KDS-очереди и складских документов.
 * `tabs` ограничивает внутренние вкладки для раскладки роли; при одной вкладке
 * переключатель скрыт, потому что её выбирает нижняя навигация shell.
 * `layout` — раскладка повара по макету v3: вкладка `stop_list` или `recipes`
 * показывается доской макета, предложения товара и «Мои предложения» входят в техкарты.
 */
export function KitchenManagementSection({ tabs = allKitchenTabs, layout = false }: { tabs?: KitchenTab[]; layout?: boolean } = {}) {
  const { t, messages } = useI18n();
  const { authSnapshot, currentOperator, entitlements } = useAuth();
  const { subscribeInvalidation } = useExchange();
  const { pushNotification, acknowledgeNotification } = useInfoCenter();
  const api = useMemo(() => createApiClient(() => authSnapshot), [authSnapshot]);
  const [selectedKitchenTab, setKitchenTab] = useState<KitchenTab>(tabs[0]);
  const [catalog, setCatalog] = useState<BackendCatalogItem[]>([]);
  const [recipe, setRecipe] = useState<BackendKitchenRecipe | null>(null);
  const [proposals, setProposals] = useState<BackendKitchenProposal[]>([]);
  const [stopList, setStopList] = useState<BackendKitchenStopListState[]>([]);
  const [recipeItemId, setRecipeItemId] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [safeError, setSafeError] = useState('');
  const [catalogSuggestion, setCatalogSuggestion] = useState<CatalogSuggestionState>({
    name: '', baseUnit: 'KG', reason: '',
  });
  const [recipeDraft, setRecipeDraft] = useState<RecipeEditDraftState>(() => createInitialRecipeEditDraft(null));
  const [stopListForm, setStopListForm] = useState<StopListFormState>({ itemId: '', action: 'stop', reason: '' });
  const operatorPermissions = currentOperator?.permissions ?? [];
  const kitchenModeEnabled = hasEntitlement(entitlements, 'kitchen-mode');
  const canViewKitchen = kitchenModeEnabled && canUsePermission(operatorPermissions, permissions.KITCHEN_VIEW);
  const canViewKitchenCatalog = kitchenModeEnabled && canUsePermission(operatorPermissions, permissions.CATALOG_VIEW);
  const canViewRecipe = kitchenModeEnabled && canUsePermission(operatorPermissions, permissions.KITCHEN_RECIPE_VIEW);
  const canSuggestRecipe = kitchenModeEnabled && canUsePermission(operatorPermissions, permissions.KITCHEN_RECIPE_SUGGEST);
  const canSuggestCatalog = kitchenModeEnabled && canUsePermission(operatorPermissions, permissions.KITCHEN_CATALOG_SUGGEST);
  const canViewStopList = kitchenModeEnabled && canUsePermission(operatorPermissions, permissions.INVENTORY_STOP_LIST_VIEW);
  const canUpdateStopList = kitchenModeEnabled && canUsePermission(operatorPermissions, permissions.INVENTORY_STOP_LIST_UPDATE);
  // Выбор вкладки пересчитывается синхронно, чтобы отзыв права не оставлял старый экран.
  const allowedTabs = tabs.filter((tab) => canViewKitchenCatalog && (tab === 'recipes' ? canViewRecipe : tab === 'suggestions' ? canSuggestCatalog : tab === 'stop_list' ? canViewStopList : canViewKitchen));
  const kitchenTab = allowedTabs.includes(selectedKitchenTab) ? selectedKitchenTab : allowedTabs[0];

  const activeCatalog = useMemo(() => catalog.filter((item) => item.active !== false), [catalog]);
  const dishCatalog = useMemo(() => activeCatalog.filter((item) => ['dish', 'semi_finished'].includes(catalogKind(item))), [activeCatalog]);
  const ingredientCatalog = useMemo(() => activeCatalog.filter((item) => ['good', 'semi_finished'].includes(catalogKind(item))), [activeCatalog]);
  const stopListCatalog = useMemo(() => activeCatalog.filter((item) => catalogKind(item) !== 'service'), [activeCatalog]);
  const selectedStopListItem = useMemo(() => catalog.find((item) => item.id === stopListForm.itemId), [catalog, stopListForm.itemId]);
  const stopListByCatalogItem = useMemo(() => new Map(stopList.map((item) => [item.catalog_item_id, item])), [stopList]);
  const itemNames = useMemo(() => new Map(catalog.map((item) => [item.id, item.name])), [catalog]);
  const recipeRequest = useRef<object | null>(null);
  const canUseManagement = allowedTabs.length > 0;
  const canLoadProposals = allowedTabs.includes('my_proposals');
  const canLoadStopList = allowedTabs.includes('stop_list');
  // Ответы и продолжения команд принадлежат текущему сотруднику, терминалу и набору прав.
  const accessKey = JSON.stringify([authSnapshot.actorEmployeeId, authSnapshot.sessionId, authSnapshot.nodeDeviceId, authSnapshot.clientDeviceId, authSnapshot.restaurantId, allowedTabs, canViewKitchen, canViewKitchenCatalog, canViewRecipe, canSuggestRecipe, canSuggestCatalog, canViewStopList, canUpdateStopList]);
  const accessRef = useRef({ key: accessKey, active: true, generation: 0 });
  if (accessRef.current.key !== accessKey) accessRef.current = { key: accessKey, active: true, generation: 0 };
  const access = accessRef.current;
  const dataAccess = useRef(access);
  const isCurrentAccess = (generation: number) => accessRef.current === access && access.active && access.generation === generation;

  const pushKitchenNotification = (level: 'success' | 'danger', message: string, id: string, error?: unknown) => {
    pushNotification({
      id, level, scope: 'shell', page: 'kitchen', title: t('kitchen.title'), message, source: 'kitchen',
      errorCode: level === 'danger' ? (id.endsWith('-load-error') ? 'KITCHEN_READ_FAILED' : 'KITCHEN_OPERATION_FAILED') : undefined,
      supportDetails: error instanceof ApiError && error.correlationId ? { correlation_id: error.correlationId } : undefined,
    });
  };

  const loadCatalog = async () => {
    const generation = access.generation;
    if (!canUseManagement || !isCurrentAccess(generation)) return;
    const result = await api.listCatalogItems();
    if (isCurrentAccess(generation)) setCatalog(result);
  };
  const loadProposals = async () => {
    const generation = access.generation;
    if (!canLoadProposals || !isCurrentAccess(generation)) return;
    const result = await api.listKitchenProposals({ limit: 100 });
    if (isCurrentAccess(generation)) setProposals(result);
  };
  const loadStopList = async () => {
    const generation = access.generation;
    if (!canLoadStopList || !isCurrentAccess(generation)) return;
    const result = await api.listKitchenStopList();
    if (isCurrentAccess(generation)) setStopList(result);
  };
  const refresh = async () => {
    const generation = access.generation;
    if (!isCurrentAccess(generation)) return;
    setSafeError('');
    setLoading(true);
    try {
      const tasks: Array<Promise<void>> = [];
      if (canUseManagement) tasks.push(loadCatalog());
      if (canLoadProposals) tasks.push(loadProposals());
      if (canLoadStopList) tasks.push(loadStopList());
      if (tasks.length === 0) setSafeError(t('errors.noPermission'));
      await Promise.all(tasks);
      if (isCurrentAccess(generation)) acknowledgeNotification('kitchen-management-load-error');
    } catch (error) {
      if (isCurrentAccess(generation)) pushKitchenNotification('danger', localizedError(messages, error), 'kitchen-management-load-error', error);
    } finally {
      if (isCurrentAccess(generation)) setLoading(false);
    }
  };

  useEffect(() => {
    access.active = true;
    access.generation += 1;
    if (dataAccess.current !== access) {
      dataAccess.current = access;
      recipeRequest.current = null;
      setCatalog([]); setRecipe(null); setRecipeItemId(''); setRecipeDraft(createInitialRecipeEditDraft(null));
      setProposals([]); setStopList([]); setBusy(false); setSafeError('');
      setCatalogSuggestion({ name: '', baseUnit: 'KG', reason: '' });
      setStopListForm({ itemId: '', action: 'stop', reason: '' });
    }
    void refresh();
    return () => { access.active = false; };
  }, [access]);
  useEffect(() => subscribeInvalidation(['kitchen', 'menu', 'all'], () => { void refresh(); }), [subscribeInvalidation, access]);

  /** Возвращает успех, чтобы диалоги раскладки закрывались только после записи на Edge. */
  const runSafe = async (operation: () => Promise<void>): Promise<boolean> => {
    const generation = access.generation;
    setSafeError('');
    setBusy(true);
    try {
      await operation();
      if (!isCurrentAccess(generation)) return false;
      acknowledgeNotification('kitchen-management-error');
      pushKitchenNotification('success', t('kitchen.submitted'), 'kitchen-management-submitted');
      return true;
    } catch (error) {
      if (!isCurrentAccess(generation)) return false;
      const message = localizedError(messages, error);
      if (error instanceof Error && error.message === 'validation') setSafeError(message);
      else pushKitchenNotification('danger', message, 'kitchen-management-error', error);
      return false;
    } finally {
      if (isCurrentAccess(generation)) setBusy(false);
    }
  };

  const handleRecipeItemChange = (itemId: string) => {
    setRecipeItemId(itemId);
    setRecipe(null);
    setRecipeDraft(createInitialRecipeEditDraft(null));
  };
  const loadRecipe = () => {
    const generation = access.generation;
    if (!canViewRecipe) return setSafeError(t('errors.noPermission'));
    void runSafe(async () => {
      if (!recipeItemId) throw new Error('validation');
      const data = await api.getKitchenRecipe(recipeItemId);
      if (!isCurrentAccess(generation)) return;
      setRecipe(data);
      setRecipeDraft(createInitialRecipeEditDraft(data));
    });
  };
  /** Выбор блюда в техкартах раскладки сразу читает техкарту; ответ на старый выбор отбрасывается. */
  const selectRecipeItem = (itemId: string) => {
    const generation = access.generation;
    handleRecipeItemChange(itemId);
    if (!canViewRecipe) return setSafeError(t('errors.noPermission'));
    const request = {};
    recipeRequest.current = request;
    api.getKitchenRecipe(itemId)
      .then((data) => {
        if (!isCurrentAccess(generation) || recipeRequest.current !== request) return;
        setRecipe(data);
        setRecipeDraft(createInitialRecipeEditDraft(data));
        acknowledgeNotification('kitchen-management-error');
      })
      .catch((error) => { if (isCurrentAccess(generation)) pushKitchenNotification('danger', localizedError(messages, error), 'kitchen-management-error', error); });
  };
  const submitCatalogSuggestion = () => {
    const generation = access.generation;
    if (!canSuggestCatalog) { setSafeError(t('errors.noPermission')); return Promise.resolve(false); }
    return runSafe(async () => {
      if (!catalogSuggestion.name.trim() || !catalogSuggestion.baseUnit.trim() || !catalogSuggestion.reason.trim()) throw new Error('validation');
      await api.submitCatalogSuggestion({
        command_id: `cmd-pos-ui-g-${Date.now()}-catalog-suggest`, action: 'create', kind: 'good', name: catalogSuggestion.name,
        base_unit: catalogSuggestion.baseUnit, reason: catalogSuggestion.reason,
      });
      if (!isCurrentAccess(generation)) return;
      setCatalogSuggestion({ name: '', baseUnit: 'KG', reason: '' });
      await loadProposals();
    });
  };
  const submitRecipeSuggestion = () => {
    const generation = access.generation;
    if (!canSuggestRecipe) { setSafeError(t('errors.noPermission')); return Promise.resolve(false); }
    return runSafe(async () => {
      if (!recipeItemId) throw new Error('validation');
      const diff = diffRecipeEditDraft(getRecipeIngredients(recipe), recipeDraft.lines);
      const wireDraft = { prepTimeDeltaMinutes: recipeDraft.prepTimeDeltaMinutes, changes: diff, reason: recipeDraft.reason };
      if (!isRecipeDraftSubmittable(wireDraft)) throw new Error('validation');
      await api.submitRecipeSuggestion({
        command_id: `cmd-pos-ui-g-${Date.now()}-recipe-suggest`, recipe_version_id: selectedRecipeVersionId(recipe), owner_catalog_item_id: recipeItemId,
        ...buildRecipeSuggestionRequestBody(wireDraft),
      });
      if (!isCurrentAccess(generation) || !canViewRecipe) return;
      const [nextRecipe] = await Promise.all([api.getKitchenRecipe(recipeItemId), loadProposals()]);
      if (!isCurrentAccess(generation)) return;
      setRecipe(nextRecipe);
      setRecipeDraft(createInitialRecipeEditDraft(nextRecipe));
    });
  };
  const submitStopListUpdate = () => {
    const generation = access.generation;
    if (!canUpdateStopList) return setSafeError(t('errors.noPermission'));
    void runSafe(async () => {
      if (!stopListForm.itemId || !stopListForm.reason.trim()) throw new Error('validation');
      const existing = stopListByCatalogItem.get(stopListForm.itemId);
      await api.submitKitchenStopListUpdate({
        stop_list_id: existing?.id, catalog_item_id: stopListForm.itemId, available_quantity: stopListForm.action === 'stop' ? 0 : undefined,
        active: stopListForm.action === 'stop', reason: stopListForm.reason.trim(),
      });
      if (!isCurrentAccess(generation)) return;
      setStopListForm({ itemId: '', action: 'stop', reason: '' });
      if (!isCurrentAccess(generation)) return;
      await Promise.all([loadStopList(), loadCatalog()]);
    });
  };
  /** Стоп-лист раскладки: команда та же, что у формы, причина при возврате в продажу не нужна. */
  const changeStopList = (itemId: string, active: boolean, reason: string) => {
    const generation = access.generation;
    if (!canUpdateStopList) { setSafeError(t('errors.noPermission')); return Promise.resolve(false); }
    return runSafe(async () => {
      await api.submitKitchenStopListUpdate({
        stop_list_id: stopListByCatalogItem.get(itemId)?.id, catalog_item_id: itemId, available_quantity: active ? 0 : undefined,
        active, reason: reason.trim(),
      });
      if (!isCurrentAccess(generation)) return;
      await Promise.all([loadStopList(), loadCatalog()]);
    });
  };

  if (dataAccess.current !== access) return null;

  if (layout) {
    return (
      <div className="flex min-w-0 min-h-0 flex-1 flex-col bg-[var(--pos-bg)]">
        {safeError && <div className="px-4 pt-4"><PosBanner type="danger" message={safeError} /></div>}
        {!canUseManagement && <div className="px-4 pt-4"><PosBanner type="warning" message={t('errors.noPermission')} /></div>}
        {canUseManagement && kitchenTab === 'stop_list' && (
          <KitchenStopListBoard
            catalog={stopListCatalog}
            stopList={stopList}
            busy={busy || loading}
            canUpdate={canUpdateStopList}
            onStop={(itemId, reason) => changeStopList(itemId, true, reason)}
            onResume={(itemId) => { void changeStopList(itemId, false, ''); }}
          />
        )}
        {canUseManagement && kitchenTab && kitchenTab !== 'stop_list' && (
          <KitchenRecipeBoard
            catalog={dishCatalog}
            ingredientCatalog={ingredientCatalog}
            itemNames={itemNames}
            recipe={recipe}
            recipeItemId={recipeItemId}
            proposals={proposals}
            draft={recipeDraft}
            catalogSuggestion={catalogSuggestion}
            busy={busy}
            canViewRecipe={canViewRecipe}
            canViewProposals={canLoadProposals}
            canSuggestRecipe={canSuggestRecipe}
            canSuggestCatalog={canSuggestCatalog}
            onSelect={selectRecipeItem}
            onDraftChange={(patch) => setRecipeDraft((current) => ({ ...current, ...patch }))}
            onDraftReset={() => setRecipeDraft(createInitialRecipeEditDraft(recipe))}
            onUpdateLine={(localId, patch) => setRecipeDraft((current) => updateRecipeEditLine(current, localId, patch))}
            onRemoveLine={(localId) => setRecipeDraft((current) => removeRecipeEditLine(current, localId))}
            onAddLine={() => setRecipeDraft((current) => addRecipeEditLine(current))}
            onSubmitSuggestion={submitRecipeSuggestion}
            onCatalogSuggestionChange={(patch) => setCatalogSuggestion((current) => ({ ...current, ...patch }))}
            onSubmitCatalogSuggestion={submitCatalogSuggestion}
          />
        )}
      </div>
    );
  }

  return (
    <div className="flex min-w-0 min-h-0 flex-1 flex-col bg-[var(--pos-bg)]">
      <PosSectionHeader title={t('kitchen.title')} badge={t('kitchen.navKitchen')} actions={(
        <PosButton size="sm" onClick={() => void refresh()} disabled={busy || loading || !canUseManagement} icon={<RefreshCcw className="h-5 w-5" />}>
          {t('kitchen.refresh')}
        </PosButton>
      )} />
      {safeError && <div className="px-4 pt-4"><PosBanner type="danger" message={safeError} /></div>}
      {!canUseManagement && <div className="px-4 pt-4"><PosBanner type="warning" message={t('errors.noPermission')} /></div>}
      {canUseManagement && <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        {allowedTabs.length > 1 && <PosTabs id="kitchen-tabs" activeId={kitchenTab} onChange={(id) => setKitchenTab(id as KitchenTab)} items={[
          { id: 'recipes', label: t('kitchen.tabRecipes') },
          { id: 'suggestions', label: t('kitchen.tabSuggestions') },
          { id: 'stop_list', label: t('kitchen.tabStopList'), count: stopList.filter((item) => item.active).length },
          { id: 'my_proposals', label: t('kitchen.tabMyProposals'), count: proposals.length },
        ].filter((item) => allowedTabs.includes(item.id as KitchenTab))} />}
        <div className="pos-scrollbar-thin min-h-[240px] shrink-0 flex-1 overflow-auto p-4">
          {kitchenTab === 'recipes' && <KitchenRecipeTab catalog={dishCatalog} ingredientCatalog={ingredientCatalog} recipe={recipe} recipeItemId={recipeItemId} draft={recipeDraft} busy={busy} canLoadRecipe={canViewRecipe} canSubmitSuggestion={canSuggestRecipe} onRecipeItemChange={handleRecipeItemChange} onLoadRecipe={loadRecipe} onDraftChange={(patch) => setRecipeDraft((current) => ({ ...current, ...patch }))} onUpdateLine={(localId, patch) => setRecipeDraft((current) => updateRecipeEditLine(current, localId, patch))} onRemoveLine={(localId) => setRecipeDraft((current) => removeRecipeEditLine(current, localId))} onAddLine={() => setRecipeDraft((current) => addRecipeEditLine(current))} onSubmitSuggestion={submitRecipeSuggestion} />}
          {kitchenTab === 'suggestions' && <div className="max-w-4xl"><KitchenCatalogSuggestionForm form={catalogSuggestion} busy={busy || !canSuggestCatalog} onChange={(patch) => setCatalogSuggestion((current) => ({ ...current, ...patch }))} onSubmit={submitCatalogSuggestion} /></div>}
          {kitchenTab === 'stop_list' && <KitchenStopListTab catalog={stopListCatalog} stopList={stopList} selectedItem={selectedStopListItem} form={stopListForm} busy={busy || !canUpdateStopList} onChange={(patch) => setStopListForm((current) => ({ ...current, ...patch }))} onSubmit={submitStopListUpdate} />}
          {kitchenTab === 'my_proposals' && <KitchenProposalList proposals={proposals} />}
        </div>
      </div>}
    </div>
  );
}
