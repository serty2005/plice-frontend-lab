import { CatalogItem } from '../catalog';
import { MenuItem } from './';

// Черновик документа «Изменение меню» (POS-167): batch выставления на
// продажу/изменения цены нескольких позиций каталога одним действием.
// Строка ссылается на существующий menu item (обновление) либо на его
// отсутствие (создание) — решение принимается один раз при построении
// черновика по snapshot saleByCatalog на момент открытия панели.
export type MenuBulkChangeLineDraft = {
  key: string;
  catalogItemId: string;
  catalogItemName: string;
  existingMenuItemId: string | null;
  priceMinor: number;
  activeForPOS: boolean;
};

export type MenuBulkChangeDraft = {
  restaurantId: string;
  // currencyCode всегда read-only — валюта ресторана (POS-165 принцип),
  // используется только для money-форматирования строк.
  currencyCode: string;
  // availabilityJson — единый период доступности (weekly windows) для всего
  // документа целиком (POS-172): применяется ко всем строкам batch при
  // отправке, переопределяя текущий availability_json каждой позиции.
  availabilityJson: string;
  lines: MenuBulkChangeLineDraft[];
};

export type MenuBulkChangeLineErrors = {
  price?: string;
};

export type MenuBulkChangeDraftErrors = {
  restaurant?: string;
  lines?: string;
  lineErrors: MenuBulkChangeLineErrors[];
};

// createMenuBulkChangeDraft строит черновик из multi-select выделения на
// дереве каталога: уже выставленные на продажу позиции подставляют текущую
// цену/статус для редактирования, остальные стартуют с price=0/published.
export function createMenuBulkChangeDraft(
  restaurantId: string,
  currencyCode: string,
  catalogItems: CatalogItem[],
  selectedCatalogItemIds: readonly string[],
  saleByCatalog: ReadonlyMap<string, MenuItem>,
): MenuBulkChangeDraft {
  const catalogItemById = new Map(catalogItems.map((item) => [item.id, item]));
  return {
    restaurantId,
    currencyCode,
    availabilityJson: '{}',
    lines: selectedCatalogItemIds.map((catalogItemId) => {
      const existing = saleByCatalog.get(catalogItemId) ?? null;
      return {
        key: crypto.randomUUID(),
        catalogItemId,
        catalogItemName: catalogItemById.get(catalogItemId)?.name ?? catalogItemId,
        existingMenuItemId: existing?.id ?? null,
        priceMinor: existing?.price ?? 0,
        activeForPOS: existing ? existing.status === 'published' : true,
      };
    }),
  };
}

export function updateMenuBulkChangeLine(
  draft: MenuBulkChangeDraft,
  key: string,
  patch: Partial<Pick<MenuBulkChangeLineDraft, 'priceMinor' | 'activeForPOS'>>,
): MenuBulkChangeDraft {
  return { ...draft, lines: draft.lines.map((line) => (line.key === key ? { ...line, ...patch } : line)) };
}

export function removeMenuBulkChangeLine(draft: MenuBulkChangeDraft, key: string): MenuBulkChangeDraft {
  return { ...draft, lines: draft.lines.filter((line) => line.key !== key) };
}

export function updateMenuBulkChangeAvailability(draft: MenuBulkChangeDraft, availabilityJson: string): MenuBulkChangeDraft {
  return { ...draft, availabilityJson };
}

export function validateMenuBulkChangeDraft(draft: MenuBulkChangeDraft): MenuBulkChangeDraftErrors {
  const errors: MenuBulkChangeDraftErrors = { lineErrors: [] };
  if (!draft.restaurantId) errors.restaurant = 'required';
  if (draft.lines.length === 0) errors.lines = 'required';
  errors.lineErrors = draft.lines.map((line) => {
    const lineErrors: MenuBulkChangeLineErrors = {};
    if (!Number.isSafeInteger(line.priceMinor) || line.priceMinor < 0) lineErrors.price = 'invalid';
    return lineErrors;
  });
  return errors;
}

export function hasMenuBulkChangeDraftErrors(errors: MenuBulkChangeDraftErrors) {
  return Boolean(
    errors.restaurant || errors.lines || errors.lineErrors.some((line) => Object.keys(line).length > 0),
  );
}

// buildBulkChangeMenuItemsPayload не включает currency — сервер всегда
// выставляет валюту ресторана (POS-165/POS-167), клиент не может ее передать.
// availability_json — единый период на весь документ (POS-172).
export function buildBulkChangeMenuItemsPayload(draft: MenuBulkChangeDraft) {
  return {
    restaurant_id: draft.restaurantId,
    availability_json: draft.availabilityJson,
    changes: draft.lines.map((line) => ({
      catalog_item_id: line.catalogItemId,
      price: line.priceMinor,
      status: line.activeForPOS ? 'published' : 'draft',
    })),
  };
}
