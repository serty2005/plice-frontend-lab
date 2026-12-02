import { intlLocale } from '../../shared/dateTime';
import { ApiError, createCommandId, type KitchenTicketAction } from '../../shared/api/client';
import { parseMoneyMajorToMinor, type CurrencySettings } from '../../shared/money';
import type { Locale } from '../../shared/i18n/locales';
import type { Messages } from '../../shared/i18n/ru';
import type { BackendCatalogItem, BackendKitchenRecipe } from '../../shared/api/schemas';

export type CatalogKindFilter = 'all' | 'dish' | 'good' | 'semi_finished' | 'service';
export type StopListAction = 'stop' | 'resume';
export type DocumentTab = 'receipt' | 'count' | 'writeoff' | 'transfer' | 'production';
export type RecipeChangeAction =
  | 'add_ingredient'
  | 'remove_ingredient'
  | 'replace_ingredient'
  | 'change_quantity'
  | 'change_loss_percent';
/** Полный набор действий, которые backend принимает как top-level `action` предложения техкарты. */
export type RecipeSuggestionAction = RecipeChangeAction | 'change_prep_time' | 'update_recipe';

/** Одна строка многострочного складского документа (приемка/ревизия/списание/перемещение). */
export type StockDraftLine = {
  localId: string;
  catalogItemId: string;
  name: string;
  unitCode: string;
  quantity: string;
  /** Только для приемки: цена за единицу в пользовательских (major) единицах валюты. */
  unitCostMajor: string;
};

export type DocumentDraftState = {
  warehouseId: string;
  destinationWarehouseId: string;
  businessDate: string;
  supplierId: string;
  supplierName: string;
  documentNumber: string;
  documentDate: string;
  reasonCode: string;
  reason: string;
  lines: StockDraftLine[];
  /** Приготовление — single-output, не строки массива. */
  productionItemId: string;
  productionItemName: string;
  productionQuantity: string;
  productionUnitCode: string;
};

/** Одно накопленное изменение техкарты в едином draft-предложении. */
export type RecipeChangeDraftLine = {
  localId: string;
  action: RecipeChangeAction;
  lineId: string;
  toCatalogItemId: string;
  quantity: string;
  unitCode: string;
  lossPercent: string;
};

export type RecipeDraftState = {
  prepTimeDeltaMinutes: string;
  changes: RecipeChangeDraftLine[];
  reason: string;
};

/**
 * Одна редактируемая строка полного состава техкарты (POS-172): весь список
 * ингредиентов редактируется разом, как на Cloud, вместо накопления отдельных
 * операций по одной. `originalLineId`/`originalCatalogItemId` фиксируют
 * состояние строки на момент загрузки техкарты — `diffRecipeEditDraft`
 * сравнивает их с текущими значениями, чтобы вычислить add/remove/replace/
 * change_* действия для backend-контракта. Пустой `originalLineId` — строка
 * добавлена в этом сеансе редактирования и ещё не существует на backend.
 */
export type RecipeEditLine = {
  localId: string;
  originalLineId: string;
  catalogItemId: string;
  originalCatalogItemId: string;
  name: string;
  quantity: string;
  unitCode: string;
  lossPercent: string;
};

export type RecipeEditDraftState = {
  lines: RecipeEditLine[];
  prepTimeDeltaMinutes: string;
  reason: string;
};

/** Быстрое предложение товара с кухни — только имя и единица измерения; тип
 * номенклатуры зафиксирован как "товар" (good), остальные типы (блюдо,
 * полуфабрикат, услуга) недоступны для этого упрощённого потока (параметры,
 * устанавливаемые при реальном создании позиции — sku/себестоимость/категория —
 * здесь не задаются). */
export type CatalogSuggestionState = {
  name: string;
  baseUnit: string;
  reason: string;
};

export type StopListFormState = {
  itemId: string;
  action: StopListAction;
  reason: string;
};

export const activeOrderStatuses = ['queued', 'accepted', 'in_progress', 'partially_ready', 'mixed'];
export const readyOrderStatuses = ['ready', 'partially_ready', 'partially_served'];

/** Действия KDS, разрешённые backend из статуса тикета (`kitchen/app.nextStatus`). */
export const kitchenTicketActions: Record<string, KitchenTicketAction[]> = {
  new: ['accept', 'cancel'],
  accepted: ['start', 'hold', 'cancel'],
  in_progress: ['hold', 'ready', 'cancel'],
  hold: ['start', 'cancel'],
  ready: ['serve', 'recall'],
  served: ['recall'],
  recall: ['start', 'cancel'],
};
export const catalogKinds: CatalogKindFilter[] = ['all', 'dish', 'good', 'semi_finished', 'service'];
export const stopListActions: StopListAction[] = ['stop', 'resume'];

export function todayLocalDate() {
  return new Date().toISOString().slice(0, 10);
}

export function createInitialDocumentDraft(): DocumentDraftState {
  const today = todayLocalDate();
  return {
    warehouseId: '',
    destinationWarehouseId: '',
    businessDate: today,
    supplierId: '',
    supplierName: '',
    documentNumber: '',
    documentDate: today,
    reasonCode: 'manual',
    reason: '',
    lines: [],
    productionItemId: '',
    productionItemName: '',
    productionQuantity: '1.000',
    productionUnitCode: 'KG',
  };
}

/** Приготовление — single-output: касание позиции заменяет, а не накапливает выбор. */
export function selectProductionItem(draft: DocumentDraftState, item: BackendCatalogItem): DocumentDraftState {
  return { ...draft, productionItemId: item.id, productionItemName: item.name, productionUnitCode: catalogUnit(item) };
}

export function createInitialRecipeDraft(): RecipeDraftState {
  return { prepTimeDeltaMinutes: '0', changes: [], reason: '' };
}

export function catalogKind(item: BackendCatalogItem) {
  return (item.type || item.kind || item.item_type || '').toLowerCase();
}

export function catalogUnit(item: BackendCatalogItem | undefined, fallback = 'KG') {
  return item?.base_unit || fallback;
}

export function catalogKindLabel(messages: Messages, kind: string) {
  switch (kind) {
    case 'dish':
      return messages.kitchen.itemKindDish;
    case 'good':
      return messages.kitchen.itemKindGood;
    case 'semi_finished':
      return messages.kitchen.itemKindSemiFinished;
    case 'service':
      return messages.kitchen.itemKindService;
    default:
      return kind || messages.common.none;
  }
}

export function localizedError(messages: Messages, error: unknown) {
  if (error instanceof Error && error.message === 'validation') return messages.errors.validation;
  if (!(error instanceof ApiError)) return messages.errors.unknown;
  switch (error.messageKey) {
    case 'errors.validation':
      return messages.errors.validation;
    case 'errors.permission':
      return messages.errors.noPermission;
    case 'errors.not_found':
      return messages.errors.notFound;
    case 'errors.conflict':
      return messages.errors.conflict;
    case 'errors.rateLimit':
      return messages.errors.rateLimit;
    case 'errors.server':
      return messages.errors.server;
    case 'errors.session.required':
      return messages.errors.sessionRequired;
    case 'errors.network.unavailable':
      return messages.errors.networkUnavailable;
    case 'errors.network.timeout':
      return messages.errors.networkTimeout;
    case 'errors.response.invalid':
      return messages.errors.invalidResponse;
    default:
      return messages.errors.unknown;
  }
}

export function formatMinutes(messages: Messages, seconds: number) {
  return `${Math.max(0, Math.floor(seconds / 60))} ${messages.kitchen.minutes}`;
}

export function formatDateTime(messages: Messages, locale: Locale, value = '') {
  if (!value) return messages.common.none;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(intlLocale(locale), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

export function proposalStatusLabel(messages: Messages, status: string) {
  return messages.kitchen.proposalStatus[status as keyof typeof messages.kitchen.proposalStatus] ?? status;
}

export function proposalKindLabel(messages: Messages, kind: string) {
  return messages.kitchen.proposalKind[kind as keyof typeof messages.kitchen.proposalKind] ?? kind;
}

export function ticketStatusLabel(messages: Messages, status: string) {
  return messages.kitchen.ticketStatus[status as keyof typeof messages.kitchen.ticketStatus] ?? status;
}

export function orderStatusLabel(messages: Messages, status: string) {
  return messages.kitchen.orderStatus[status as keyof typeof messages.kitchen.orderStatus] ?? status;
}

export function actionLabel(messages: Messages, action: KitchenTicketAction) {
  return messages.kitchen.actions[action];
}

export function recipeActionLabel(messages: Messages, action: RecipeSuggestionAction) {
  return messages.kitchen.recipeActions[action];
}

export function stopListActionLabel(messages: Messages, action: StopListAction) {
  return messages.kitchen.stopListActions[action];
}

export function stopListSyncLabel(messages: Messages, state: string) {
  return messages.kitchen.stopListSync[state as keyof typeof messages.kitchen.stopListSync] ?? state;
}

export function safeNumber(value: string) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function isPositiveDecimal(value: string) {
  return Number.parseFloat(value) > 0;
}

export function getRecipeIngredients(recipe: BackendKitchenRecipe | null) {
  if (!recipe) return [];
  return recipe.ingredients.length > 0 ? recipe.ingredients : recipe.lines;
}

export function selectedRecipeVersionId(recipe: BackendKitchenRecipe | null) {
  return recipe?.recipe_version_id || recipe?.recipe_version?.id || '';
}

function recipeEditLineFromIngredient(line: ReturnType<typeof getRecipeIngredients>[number]): RecipeEditLine {
  const catalogItemId = line.catalog_item_id || '';
  return {
    localId: createCommandId('recipe-edit-line'),
    originalLineId: line.line_id || '',
    catalogItemId,
    originalCatalogItemId: catalogItemId,
    name: line.catalog_item_name || line.ingredient_name || '',
    quantity: line.quantity || '0',
    unitCode: line.unit_code || '',
    lossPercent: line.loss_percent || '0',
  };
}

export function createEmptyRecipeEditLine(): RecipeEditLine {
  return { localId: createCommandId('recipe-edit-line'), originalLineId: '', catalogItemId: '', originalCatalogItemId: '', name: '', quantity: '1.000', unitCode: 'KG', lossPercent: '0' };
}

/** Сидирует полную редактируемую форму состава из загруженной техкарты (или пустую, если техкарта ещё не загружена). */
export function createInitialRecipeEditDraft(recipe: BackendKitchenRecipe | null): RecipeEditDraftState {
  return { lines: getRecipeIngredients(recipe).map(recipeEditLineFromIngredient), prepTimeDeltaMinutes: '0', reason: '' };
}

export function updateRecipeEditLine(draft: RecipeEditDraftState, localId: string, patch: Partial<RecipeEditLine>): RecipeEditDraftState {
  return { ...draft, lines: draft.lines.map((line) => (line.localId === localId ? { ...line, ...patch } : line)) };
}

export function removeRecipeEditLine(draft: RecipeEditDraftState, localId: string): RecipeEditDraftState {
  return { ...draft, lines: draft.lines.filter((line) => line.localId !== localId) };
}

export function addRecipeEditLine(draft: RecipeEditDraftState): RecipeEditDraftState {
  return { ...draft, lines: [...draft.lines, createEmptyRecipeEditLine()] };
}

/**
 * Сравнивает исходный состав техкарты с отредактированным draft и вычисляет
 * массив построчных операций для существующего backend-контракта
 * recipe-suggestions (add_ingredient/remove_ingredient/replace_ingredient/
 * change_quantity/change_loss_percent) — сам контракт и workflow
 * proposal → Cloud approval не меняются, меняется только то, что на вход
 * подаётся derived diff вместо вручную накопленного списка.
 *
 * `originalLineId` — стабильный якорь строки на протяжении редактирования:
 * замена ингредиента через пикер внутри существующей строки даёт один
 * `replace_ingredient` (originalLineId сохраняется), а удаление строки и
 * добавление отдельной новой даёт `remove_ingredient` + `add_ingredient`
 * (originalLineId у новой строки пуст). Одна строка может дать несколько
 * change-записей, если изменилось количество и % потерь одновременно —
 * backend применяет `changes[]` как упорядоченный список.
 */
export function diffRecipeEditDraft(
  original: ReturnType<typeof getRecipeIngredients>,
  lines: RecipeEditLine[],
): RecipeChangeDraftLine[] {
  const originalById = new Map(original.map((line) => [line.line_id || '', line]));
  const keptOriginalIds = new Set(lines.map((line) => line.originalLineId).filter(Boolean));
  const changes: RecipeChangeDraftLine[] = [];
  const pushChange = (patch: Partial<RecipeChangeDraftLine> & { action: RecipeChangeAction }) => {
    changes.push({ localId: createCommandId('recipe-change'), lineId: '', toCatalogItemId: '', quantity: '', unitCode: '', lossPercent: '', ...patch });
  };

  for (const [lineId] of originalById) {
    if (lineId && !keptOriginalIds.has(lineId)) pushChange({ action: 'remove_ingredient', lineId });
  }

  for (const line of lines) {
    if (!line.originalLineId) {
      if (line.catalogItemId) pushChange({ action: 'add_ingredient', toCatalogItemId: line.catalogItemId, quantity: line.quantity, unitCode: line.unitCode });
      continue;
    }
    const originalLine = originalById.get(line.originalLineId);
    if (line.catalogItemId !== line.originalCatalogItemId) {
      pushChange({ action: 'replace_ingredient', lineId: line.originalLineId, toCatalogItemId: line.catalogItemId });
    }
    if (originalLine && line.quantity !== (originalLine.quantity || '')) {
      pushChange({ action: 'change_quantity', lineId: line.originalLineId, quantity: line.quantity, unitCode: line.unitCode });
    }
    if (originalLine && line.lossPercent !== (originalLine.loss_percent || '')) {
      pushChange({ action: 'change_loss_percent', lineId: line.originalLineId, lossPercent: line.lossPercent });
    }
  }

  return changes;
}

// --- Складской документ: черновик из нескольких строк ---

function incrementQuantity(value: string) {
  const next = (Number.parseFloat(value) || 0) + 1;
  return next.toFixed(3);
}

/**
 * Повторное касание уже добавленной позиции увеличивает её количество на 1,
 * а не открывает вторую строку с той же позицией — предсказуемое поведение,
 * зафиксированное design-планом (раздел «Многострочный ввод»).
 */
export function addOrIncrementDraftLine(draft: DocumentDraftState, item: BackendCatalogItem): DocumentDraftState {
  const existing = draft.lines.find((line) => line.catalogItemId === item.id);
  if (existing) {
    return {
      ...draft,
      lines: draft.lines.map((line) => (line.localId === existing.localId ? { ...line, quantity: incrementQuantity(line.quantity) } : line)),
    };
  }
  const line: StockDraftLine = {
    localId: createCommandId('doc-line'),
    catalogItemId: item.id,
    name: item.name,
    unitCode: catalogUnit(item),
    quantity: '1.000',
    unitCostMajor: '',
  };
  return { ...draft, lines: [...draft.lines, line] };
}

export function updateDraftLine(draft: DocumentDraftState, localId: string, patch: Partial<StockDraftLine>): DocumentDraftState {
  return { ...draft, lines: draft.lines.map((line) => (line.localId === localId ? { ...line, ...patch } : line)) };
}

export function removeDraftLine(draft: DocumentDraftState, localId: string): DocumentDraftState {
  return { ...draft, lines: draft.lines.filter((line) => line.localId !== localId) };
}

export function isDocumentDraftDirty(tab: DocumentTab, draft: DocumentDraftState) {
  return tab === 'production' ? Boolean(draft.productionItemId) : draft.lines.length > 0;
}

export type DocumentDraftErrorCode =
  | 'no-item'
  | 'no-lines'
  | 'no-warehouse'
  | 'no-destination'
  | 'same-warehouse'
  | 'invalid-quantity'
  | 'no-business-date'
  | 'no-supplier'
  | 'no-document-date'
  | 'invalid-line-total'
  | 'no-reason';

/** Чистая валидация черновика документа перед отправкой — без побочных эффектов. */
export function validateDocumentDraft(tab: DocumentTab, draft: DocumentDraftState): DocumentDraftErrorCode | null {
  if (!draft.businessDate) return 'no-business-date';
  if (!draft.warehouseId) return 'no-warehouse';
  if (tab === 'production') {
    if (!draft.productionItemId) return 'no-item';
    if (!isPositiveDecimal(draft.productionQuantity)) return 'invalid-quantity';
    return null;
  }
  if (draft.lines.length === 0) return 'no-lines';
  if (draft.lines.some((line) => !isPositiveDecimal(line.quantity))) return 'invalid-quantity';
  if (tab === 'transfer') {
    if (!draft.destinationWarehouseId) return 'no-destination';
    if (draft.destinationWarehouseId === draft.warehouseId) return 'same-warehouse';
  }
  if (tab === 'writeoff' && !draft.reasonCode.trim() && !draft.reason.trim()) return 'no-reason';
  if (tab === 'receipt') {
    if (!draft.supplierId) return 'no-supplier';
    if (!draft.documentDate) return 'no-document-date';
    // Currency-agnostic: положительность unit_cost (при уже проверенном quantity > 0)
    // гарантирует положительный line_total независимо от minorUnitDigits конкретной валюты.
    if (draft.lines.some((line) => !(Number.parseFloat(line.unitCostMajor.trim().replace(',', '.')) > 0))) {
      return 'invalid-line-total';
    }
  }
  return null;
}

export function documentDraftErrorMessage(messages: Messages, code: DocumentDraftErrorCode | null) {
  if (!code) return '';
  return messages.documents.validation[code];
}

export type StockLineItemPayload = Record<string, unknown>;

export function buildDocumentLinePayloads(tab: DocumentTab, draft: DocumentDraftState, currencySettings: CurrencySettings): StockLineItemPayload[] {
  if (tab === 'receipt') {
    return draft.lines.map((line) => {
      const unitCostMinor = parseMoneyMajorToMinor(line.unitCostMajor, currencySettings);
      const lineTotalMinor = Math.round(unitCostMinor * (Number.parseFloat(line.quantity) || 0));
      return {
        catalog_item_id: line.catalogItemId,
        name_snapshot: line.name,
        quantity: line.quantity,
        unit_code: line.unitCode,
        unit_cost_minor: unitCostMinor,
        line_total_minor: lineTotalMinor,
        currency: currencySettings.code,
      };
    });
  }
  if (tab === 'count') {
    return draft.lines.map((line) => ({ catalog_item_id: line.catalogItemId, counted_quantity: line.quantity, unit_code: line.unitCode }));
  }
  return draft.lines.map((line) => ({ catalog_item_id: line.catalogItemId, quantity: line.quantity, unit_code: line.unitCode }));
}

export function lineTotalMinorPreview(line: StockDraftLine, currencySettings: CurrencySettings) {
  const unitCostMinor = parseMoneyMajorToMinor(line.unitCostMajor, currencySettings);
  return Math.round(unitCostMinor * (Number.parseFloat(line.quantity) || 0));
}

// --- Техкарта: сериализация derived diff в backend-контракт recipe-suggestions ---

export function toRecipeSuggestionChangePayload(line: RecipeChangeDraftLine): Record<string, string> {
  const change: Record<string, string> = { action: line.action };
  if (line.lineId) change.line_id = line.lineId;
  if ((line.action === 'add_ingredient' || line.action === 'replace_ingredient') && line.toCatalogItemId) change.to_catalog_item_id = line.toCatalogItemId;
  if ((line.action === 'add_ingredient' || line.action === 'change_quantity') && line.quantity) change.quantity = line.quantity;
  if ((line.action === 'add_ingredient' || line.action === 'change_quantity') && line.unitCode) change.unit_code = line.unitCode;
  if (line.action === 'change_loss_percent' && line.lossPercent) change.loss_percent = line.lossPercent;
  return change;
}

/**
 * Один вызов `recipe-suggestions` с накопленным draft: если есть line-изменения,
 * top-level action — агрегирующий `update_recipe` (backend принимает per-line action
 * внутри changes[] независимо от top-level action); если изменений нет и задана только
 * дельта времени приготовления — top-level action остаётся `change_prep_time`.
 */
export function buildRecipeSuggestionRequestBody(draft: RecipeDraftState) {
  const prepDelta = safeNumber(draft.prepTimeDeltaMinutes);
  const hasChanges = draft.changes.length > 0;
  return {
    action: hasChanges ? 'update_recipe' : 'change_prep_time',
    prep_time_delta_minutes: prepDelta !== 0 ? prepDelta : undefined,
    changes: draft.changes.map(toRecipeSuggestionChangePayload),
    reason: draft.reason,
  };
}

export function isRecipeDraftSubmittable(draft: RecipeDraftState) {
  const prepDelta = safeNumber(draft.prepTimeDeltaMinutes);
  return (draft.changes.length > 0 || prepDelta !== 0) && draft.reason.trim().length > 0;
}

export function recipeChangeSummary(
  messages: Messages,
  change: RecipeChangeDraftLine,
  ingredients: ReturnType<typeof getRecipeIngredients>,
  catalog: BackendCatalogItem[],
) {
  const ingredientName = (lineId: string) => {
    const line = ingredients.find((candidate) => candidate.line_id === lineId);
    return line?.catalog_item_name || line?.ingredient_name || lineId || messages.common.none;
  };
  const catalogName = (catalogItemId: string) => catalog.find((item) => item.id === catalogItemId)?.name || catalogItemId || messages.common.none;
  const label = recipeActionLabel(messages, change.action);
  switch (change.action) {
    case 'add_ingredient':
      return `${label}: ${catalogName(change.toCatalogItemId)} · ${change.quantity} ${change.unitCode}`;
    case 'remove_ingredient':
      return `${label}: ${ingredientName(change.lineId)}`;
    case 'replace_ingredient':
      return `${label}: ${ingredientName(change.lineId)} → ${catalogName(change.toCatalogItemId)}`;
    case 'change_quantity':
      return `${label}: ${ingredientName(change.lineId)} → ${change.quantity} ${change.unitCode}`;
    case 'change_loss_percent':
      return `${label}: ${ingredientName(change.lineId)} → ${change.lossPercent}%`;
    default:
      return label;
  }
}
