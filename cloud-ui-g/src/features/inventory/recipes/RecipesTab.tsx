import { useRequestLifetime } from '../../../shared/hooks/useRequestLifetime';
import { useEffect, useRef, useState } from 'react';

import { approveRecipeVersion, createRecipeVersionDraft, getRecipeVersion, listRecipeFeed, listRecipeVersions, previewRecipeVersion, rejectRecipeVersion, requestChangesRecipeVersion, submitRecipeVersion, updateRecipeVersionDraft } from '../../recipe';
import { createCatalogItem, listCatalogItems } from '../../catalog';
import { getInventoryCalculationState, triggerInventoryFullRebuild } from '..';
import { listEmployees } from '../../staff';
import { listMeasurementUnits } from '../../reference';
import { buildCreateCatalogItemPayload, CatalogItem } from '../../catalog';
import { Employee } from '../../staff';
import { InventoryCalculationState } from '..';
import { MeasurementUnit } from '../../reference';
import { RecipeApprovalResult, RecipeFeedItem, RecipePreviewResult, RecipeVersionView } from '../../recipe';
import { useI18n } from '../../../shared/i18n/I18nProvider';
import { useUserProfile } from '../../../shared/profile/UserProfileProvider';
import { ApiError } from '../../../shared/api/errors';
import Button from '../../../shared/ui/Button';
import EmptyState from '../../../shared/ui/EmptyState';
import ConfirmDialog from '../../../shared/ui/ConfirmDialog';
import RecipeEditorModal, { type RecipeComponentDraft, type RecipeEditorOwner } from './RecipeEditorModal';
import RecipesFeed from './RecipesFeed';
import { draftPayload, type DraftState } from './recipeEditorModel';
import { createUuidV7 } from '../documents/inventoryDocumentModel';

function today() {
  return new Date().toISOString().slice(0, 10);
}

// RecipesTab владеет состоянием ресторанной области техкарт и обращениями к API.
type Props = {
  restaurantId: string;
  // Приход с кнопки "Новая техкарта" в карточке позиции каталога: как только
  // владелец найден в загруженном feed, открывается его draft-редактор.
  initialOwnerCatalogItemId?: string;
  onInitialOwnerConsumed?: () => void;
};

export default function RecipesTab({ restaurantId, initialOwnerCatalogItemId = '', onInitialOwnerConsumed }: Props) {
  const isCurrent = useRequestLifetime(restaurantId);
  const { t } = useI18n();
  const { identity } = useUserProfile();
  const [feed, setFeed] = useState<RecipeFeedItem[]>([]);
  const [referencesReady, setReferencesReady] = useState(false);
  const [referencesError, setReferencesError] = useState(false);
  const referencesPending = useRef<{ restaurantId: string } | null>(null);
  const [pendingOwner, setPendingOwner] = useState<RecipeFeedItem | null>(null);
  const savePending = useRef(false);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [units, setUnits] = useState<MeasurementUnit[]>([]);
  const [calculation, setCalculation] = useState<InventoryCalculationState | null>(null);
  const [rebuildConfirmation, setRebuildConfirmation] = useState(false);
  const rebuildPending = useRef(false);
  const [stateFilter, setStateFilter] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [safeError, setSafeError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [owner, setOwner] = useState<RecipeEditorOwner | null>(null);
  const [detail, setDetail] = useState<RecipeVersionView | null>(null);
  const [versions, setVersions] = useState<RecipeVersionView[]>([]);
  const [preview, setPreview] = useState<RecipePreviewResult | null>(null);
  const [approval, setApproval] = useState<RecipeApprovalResult | null>(null);

  const canView = Boolean(identity?.organization_manage || identity?.recipe_view);
  const canRebuild = Boolean(identity?.organization_manage);
  const permissions = {
    edit: Boolean(identity?.organization_manage || identity?.recipe_edit),
    submit: Boolean(identity?.organization_manage || identity?.recipe_submit),
    review: Boolean(identity?.organization_manage || identity?.recipe_review),
  };

  const reloadFeed = async () => {
    if (!isCurrent()) return;
    setLoading(true);
    setSafeError('');
    try {
      const [nextFeed, nextCalculation] = await Promise.all([
        listRecipeFeed(restaurantId, { state: stateFilter, query }),
        // Состояние пересчета — отдельный bounded read: его отсутствие не должно
        // прятать сам список техкарт.
        getInventoryCalculationState(restaurantId).catch(() => null),
      ]);
      if (!isCurrent()) return;
      setFeed(nextFeed);
      setCalculation(nextCalculation);
      return true;
    } catch {
      setSafeError(t('inventory.recipes.loadError'));
      return false;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!canView) {
      setLoading(false);
      return;
    }
    void reloadFeed();
  }, [restaurantId, stateFilter, query, canView]);

  const reloadReferences = async () => {
    if (!isCurrent() || referencesPending.current?.restaurantId === restaurantId) return;
    const request = { restaurantId };
    referencesPending.current = request;
    setReferencesError(false);
    try {
      const [items, measurementUnits, staff] = await Promise.all([
        listCatalogItems(restaurantId),
        listMeasurementUnits(true),
        listEmployees().catch((): Employee[] => []),
      ]);
      if (!isCurrent()) return;
      setCatalog(items);
      setUnits(measurementUnits);
      setEmployees(staff);
      setReferencesReady(true);
    } catch {
      if (isCurrent()) setReferencesError(true);
    } finally {
      if (referencesPending.current === request) referencesPending.current = null;
    }
  };

  useEffect(() => {
    if (!canView) return;
    setReferencesReady(false);
    void reloadReferences();
  }, [restaurantId, canView]);

  const ownerFromFeed = (item: RecipeFeedItem): RecipeEditorOwner => ({
    id: item.owner.id,
    name: item.owner.name,
    sku: item.owner.sku,
    kind: item.owner.kind,
    baseUnit: catalog.find((catalogItem) => catalogItem.id === item.owner.id)?.base_unit ?? '',
  });

  const loadVersions = async (ownerCatalogItemId: string) => {
    if (!isCurrent()) return;
    try {
      const next = await listRecipeVersions(restaurantId, ownerCatalogItemId);
      if (isCurrent()) setVersions(next);
      return true;
    } catch {
      setVersions([]);
      return false;
    }
  };

  const openVersion = async (versionId: string) => {
    if (!isCurrent()) return;
    setBusy(true);
    setSafeError('');
    setPreview(null);
    setApproval(null);
    try {
      const nextDetail = await getRecipeVersion(versionId);
      if (!isCurrent()) return;
      const feedItem = feed.find((item) => item.owner.id === nextDetail.version.owner_catalog_item_id);
      setOwner(feedItem ? ownerFromFeed(feedItem) : {
        id: nextDetail.version.owner_catalog_item_id,
        name: catalog.find((item) => item.id === nextDetail.version.owner_catalog_item_id)?.name ?? nextDetail.version.owner_catalog_item_id,
        sku: '',
        kind: 'dish',
        baseUnit: '',
      });
      setDetail(nextDetail);
      await loadVersions(nextDetail.version.owner_catalog_item_id);
      if (!isCurrent()) return;
      setModalOpen(true);
    } catch {
      setSafeError(t('inventory.recipes.loadError'));
    } finally {
      setBusy(false);
    }
  };

  const startNewDraft = (item: RecipeFeedItem) => {
    setPendingOwner(item);
    if (!referencesReady) void reloadReferences();
  };

  useEffect(() => {
    if (!pendingOwner || !referencesReady) return;
    const item = pendingOwner;
    setPendingOwner(null);
    setSafeError('');
    setPreview(null);
    setApproval(null);
    setDetail(null);
    setOwner(ownerFromFeed(item));
    void loadVersions(item.owner.id).then(() => {
      if (isCurrent()) setModalOpen(true);
    });
  }, [pendingOwner, referencesReady]);

  useEffect(() => {
    if (!initialOwnerCatalogItemId || loading) return;
    const item = feed.find((feedItem) => feedItem.owner.id === initialOwnerCatalogItemId);
    if (item) void startNewDraft(item);
    onInitialOwnerConsumed?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialOwnerCatalogItemId, feed, loading]);

  // startDraftFrom открывает новый draft на основе активной или архивной версии:
  // сама версия остается неизменной, изменение всегда начинается новой версией.
  const startDraftFrom = (source: RecipeVersionView) => {
    setPreview(null);
    setApproval(null);
    setDetail({
      version: {
        ...source.version,
        id: '',
        status: 'draft',
        revision: 0,
        base_version_id: source.version.id,
        effective_business_date_local: today(),
      },
      lines: source.lines,
    });
  };

  const saveDraft = async (draft: DraftState) => {
    if (!owner || savePending.current) return;
    savePending.current = true;
    setBusy(true);
    setSafeError('');
    try {
      const payload = draftPayload(draft, units, owner.name);
      const saved = detail?.version.id
        ? await updateRecipeVersionDraft(detail.version.id, { ...payload, expected_revision: detail.version.revision })
        : await createRecipeVersionDraft({
          ...payload,
          restaurant_id: restaurantId,
          owner_catalog_item_id: owner.id,
          base_version_id: detail?.version.base_version_id ?? '',
          created_by_employee_id: identity?.employee_id ?? '',
        });
      setDetail(saved);
      const refreshed = await Promise.all([loadVersions(owner.id), reloadFeed()]);
      if (refreshed.some((loaded) => !loaded)) setSafeError(t('inventory.recipes.savedRefreshError'));
    } catch (error) {
      setSafeError(t(error instanceof ApiError && error.status === 409
        ? 'inventory.recipes.saveConflict'
        : 'inventory.recipes.actionError'));
    } finally {
      savePending.current = false;
      setBusy(false);
    }
  };

  const runPreview = async (draft: DraftState) => {
    if (!owner) return;
    setBusy(true);
    setSafeError('');
    try {
      setPreview(await previewRecipeVersion({
        ...draftPayload(draft, units, owner.name),
        restaurant_id: restaurantId,
        owner_catalog_item_id: owner.id,
      }));
    } catch {
      setSafeError(t('inventory.recipes.actionError'));
    } finally {
      setBusy(false);
    }
  };

  const createComponent = async (draft: RecipeComponentDraft): Promise<CatalogItem> => {
    setSafeError('');
    const created = await createCatalogItem(buildCreateCatalogItemPayload({
      kind: draft.kind,
      folder_id: '',
      name: draft.name,
      sku: draft.sku,
      base_unit: draft.baseUnit,
      base_unit_weight_grams: draft.baseUnitWeightGrams,
      stock_role: draft.kind === 'good' ? 'stock_leaf' : 'recipe_required',
      stock_base_unit_code: draft.kind === 'good' ? draft.baseUnit.trim().toLowerCase() : '',
      accounting_category: '',
      preparation_tag_id: '',
      qr_confirmation_enabled: false,
      validity_mode: '',
      validity_expires_at: '',
      status: 'published',
    }, false, true));
    setCatalog((current) => [...current.filter((item) => item.id !== created.id), created]);
    void listCatalogItems(restaurantId).then(setCatalog).catch(() => undefined);
    return created;
  };

  const refreshAfterTransition = async (versionId: string) => {
    if (!isCurrent()) return;
    const refreshed = await getRecipeVersion(versionId);
      if (!isCurrent()) return;
    setDetail(refreshed);
    await Promise.all([loadVersions(refreshed.version.owner_catalog_item_id), reloadFeed()]);
      if (!isCurrent()) return;
  };

  const submitDraft = async (reason: string) => {
    if (!detail?.version.id) return;
    setBusy(true);
    setSafeError('');
    try {
      await submitRecipeVersion(detail.version.id, reason);
      await refreshAfterTransition(detail.version.id);
    } catch {
      setSafeError(t('inventory.recipes.actionError'));
    } finally {
      setBusy(false);
    }
  };

  const reviewVersion = async (action: 'approve' | 'request-changes' | 'reject', reason: string) => {
    if (!detail?.version.id) return;
    setBusy(true);
    setSafeError('');
    try {
      // expected_revision/expected_base_version_id — optimistic guard: решение
      // применяется только к той версии, которую оператор видел на экране.
      const payload = {
        expected_revision: detail.version.revision,
        expected_base_version_id: detail.version.base_version_id,
        reason,
      };
      if (action === 'approve') setApproval(await approveRecipeVersion(detail.version.id, payload));
      if (action === 'request-changes') await requestChangesRecipeVersion(detail.version.id, payload);
      if (action === 'reject') await rejectRecipeVersion(detail.version.id, payload);
      await refreshAfterTransition(detail.version.id);
    } catch {
      setSafeError(t('inventory.recipes.actionError'));
    } finally {
      setBusy(false);
    }
  };

  const rebuildCalculation = async () => {
    if (busy || rebuildPending.current) return;
    rebuildPending.current = true;
    setRebuildConfirmation(false);
    setBusy(true);
    setSafeError('');
    try {
      await triggerInventoryFullRebuild(restaurantId, createUuidV7());
      await reloadFeed();
    } catch {
      setSafeError(t('inventory.recipes.actionError'));
    } finally {
      rebuildPending.current = false;
      setBusy(false);
    }
  };

  if (!canView) {
    return <EmptyState title={t('inventory.recipes.noPermission')} description={t('inventory.recipes.noPermissionHint')} />;
  }

  return (
    <div className="space-y-3">
      {(safeError || referencesError) && !modalOpen ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-pos-danger/30 bg-pos-danger-soft p-3 text-sm text-pos-text-primary" role="alert">
          <span>{referencesError ? t('inventory.recipes.referencesError') : safeError}</span>
          <Button size="sm" disabled={busy || loading} onClick={() => { void reloadFeed(); void reloadReferences(); }}>{t('inventory.refresh')}</Button>
        </div>
      ) : null}

      <RecipesFeed
        feed={feed}
        calculation={calculation}
        loading={loading}
        busy={busy}
        canEdit={permissions.edit}
        canRebuild={canRebuild}
        stateFilter={stateFilter}
        query={query}
        onStateFilter={setStateFilter}
        onQuery={setQuery}
        onOpenVersion={(id) => void openVersion(id)}
        onCreateDraft={(item) => void startNewDraft(item)}
        onRebuild={() => setRebuildConfirmation(true)}
      />

      <ConfirmDialog open={rebuildConfirmation} disabled={busy} tone="default"
        title={t('inventory.recipes.fullRebuild')} description={t('inventory.recipes.fullRebuildConfirm')}
        confirmLabel={t('inventory.recipes.fullRebuild')} cancelLabel={t('inventory.recipes.cancel')}
        onCancel={() => setRebuildConfirmation(false)} onConfirm={() => { void rebuildCalculation(); }} />
      <RecipeEditorModal
        open={modalOpen}
        restaurantId={restaurantId}
        owner={owner}
        detail={detail}
        versions={versions}
        catalog={catalog}
        employeeName={(id) => employees.find((employee) => employee.id === id)?.name ?? t('inventory.recipes.employeeUnavailable')}
        units={units}
        preview={preview}
        approval={approval}
        calculation={calculation}
        busy={busy}
        safeError={safeError}
        today={today()}
        permissions={permissions}
        onClose={() => setModalOpen(false)}
        onSelectVersion={(id) => void openVersion(id)}
        onStartDraftFrom={startDraftFrom}
        onSave={(draft) => void saveDraft(draft)}
        onPreview={(draft) => void runPreview(draft)}
        onCreateComponent={createComponent}
        onSubmit={(reason) => void submitDraft(reason)}
        onReview={(action, reason) => void reviewVersion(action, reason)}
      />
    </div>
  );
}
