import { CatalogItem } from '../../catalog';
import { MeasurementUnit } from '../../reference';
import { RecipeLine, RecipeVersion, RecipeVersionView } from '../../recipe';
import {
  canonicalUnitCode,
  multipleFactor,
  normalizedUnitCode,
  normalizeUnitQuantity,
  UNIT_SCALE,
  unitByCode,
  unitEquivalent,
  unitOptionsFor,
} from '../../../shared/units/unitConversion';

// Модель редактора техкарты: чистые функции состояния draft, сравнения с базовой
// версией и подготовки payload.
//
// Здесь намеренно нет складской математики: количество расхода, себестоимость и
// влияние на пересчет вычисляет backend (docs/ui/RECIPE-EDITOR-DESIGN-PROMPT.md,
// инвариант 5). Проверки в этом модуле — это pre-flight для формы, а не
// авторитетная валидация: она остается за preview/submit.

// DraftLine хранит числа строками: поле ввода может быть временно пустым или
// незавершенным, и приведение к number на каждый keystroke ломало бы ввод.
export type DraftLine = {
  key: string;
  componentCatalogItemId: string;
  quantity: string;
  unit: string;
  lossPercent: string;
};

export type DraftState = {
  name: string;
  yieldQuantity: string;
  yieldUnit: string;
  effectiveBusinessDateLocal: string;
  lines: DraftLine[];
};

export type DraftFieldErrors = {
  yield?: string;
  effectiveDate?: string;
  lines: Record<string, string>;
  hasBlocking: boolean;
};

export type ComponentOption = {
  item: CatalogItem;
  // disabledReasonKey непустой, если позиция недоступна как компонент: причина
  // всегда называется явно, вместо молчаливого исчезновения из списка.
  disabledReasonKey: string;
};

export type LineChange = {
  componentCatalogItemId: string;
  kind: 'added' | 'removed' | 'changed';
  before?: { quantity: number; unit: string; lossPercent: number };
  after?: { quantity: number; unit: string; lossPercent: number };
};

export type DraftDiff = {
  nameChanged: boolean;
  yieldChanged: boolean;
  effectiveDateChanged: boolean;
  lines: LineChange[];
  hasChanges: boolean;
};

export type RecipeOutputWeight = {
  totalGrams: string;
  complete: boolean;
  calculatedLineCount: number;
  missingLineCount: number;
};

export type { UnitEquivalent as RecipeLineEquivalent } from '../../../shared/units/unitConversion';

let lineKeySequence = 0;

function nextLineKey() {
  lineKeySequence += 1;
  return `line-${lineKeySequence}`;
}

export function draftLineFromVersionLine(line: RecipeLine): DraftLine {
  return {
    key: line.id || nextLineKey(),
    componentCatalogItemId: line.component_catalog_item_id,
    quantity: String(line.quantity),
    unit: line.unit,
    lossPercent: String(line.loss_percent),
  };
}

// draftFromVersion открывает существующую версию в редакторе. Активная и
// архивная версии открываются в том же виде, но read-only: новое изменение
// начинается созданием draft с base_version_id.
export function draftFromVersion(view: RecipeVersionView): DraftState {
  return {
    name: view.version.name,
    yieldQuantity: String(view.version.yield_quantity),
    yieldUnit: view.version.yield_unit,
    effectiveBusinessDateLocal: view.version.effective_business_date_local,
    lines: view.lines.map(draftLineFromVersionLine),
  };
}

// blankDraft создает состав новой техкарты владельца без версии.
export function blankDraft(owner: { name: string; base_unit: string }, today: string): DraftState {
  return {
    name: owner.name,
    yieldQuantity: '1',
    yieldUnit: owner.base_unit || 'PC',
    effectiveBusinessDateLocal: today,
    lines: [],
  };
}

export function appendLine(draft: DraftState, option: CatalogItem | undefined): DraftState {
  return {
    ...draft,
    lines: [...draft.lines, {
      key: nextLineKey(),
      componentCatalogItemId: option?.id ?? '',
      quantity: '',
      unit: option?.base_unit ?? '',
      lossPercent: '0',
    }],
  };
}

export function updateLine(draft: DraftState, key: string, patch: Partial<Omit<DraftLine, 'key'>>): DraftState {
  return { ...draft, lines: draft.lines.map((line) => (line.key === key ? { ...line, ...patch } : line)) };
}

export function removeLine(draft: DraftState, key: string): DraftState {
  return { ...draft, lines: draft.lines.filter((line) => line.key !== key) };
}

function parseIntegerField(value: string): number | null {
  const trimmed = value.trim();
  if (!/^-?\d+$/.test(trimmed)) return null;
  return Number.parseInt(trimmed, 10);
}

// Конверсия единиц измерения вынесена в общий модуль shared/units/unitConversion,
// который также используют строки складских документов (InventoryDocumentLinesEditor).
// Имена ниже сохранены как реэкспорт для обратной совместимости существующих
// вызовов внутри RecipeEditorModal.tsx и тестов этого модуля.
export const normalizeRecipeLineQuantity = normalizeUnitQuantity;
export const recipeLineUnitOptions = unitOptionsFor;
export const recipeLineEquivalent = unitEquivalent;

function parseWeightGrams(value: string | undefined): bigint | null {
  const normalized = value?.trim() ?? '';
  if (!/^\d+(?:\.\d{1,6})?$/.test(normalized)) return null;
  const [whole, fraction = ''] = normalized.split('.');
  const scaled = (BigInt(whole) * UNIT_SCALE) + BigInt(fraction.padEnd(6, '0'));
  return scaled > 0n ? scaled : null;
}

function formatWeightGrams(value: bigint) {
  const whole = value / UNIT_SCALE;
  const fraction = String(value % UNIT_SCALE).padStart(6, '0').replace(/0+$/, '');
  return fraction ? `${whole}.${fraction}` : String(whole);
}

// calculateRecipeOutputWeight вычисляет только справочную величину для формы.
// В расчете используются только утвержденные канонические кратности единиц.
// Произвольные conversion rules и loss_percent не участвуют: складская
// математика и себестоимость остаются исключительно за backend.
export function calculateRecipeOutputWeight(draft: DraftState, catalog: CatalogItem[], units: MeasurementUnit[] = []): RecipeOutputWeight {
  const catalogById = new Map(catalog.map((item) => [item.id, item]));
  let total = 0n;
  let calculatedLineCount = 0;
  let missingLineCount = 0;

  for (const line of draft.lines) {
    const item = catalogById.get(line.componentCatalogItemId);
    const weight = item ? parseWeightGrams(item.base_unit_weight_grams) : null;
    const normalized = normalizeRecipeLineQuantity(line.quantity, line.unit, units);
    const base = item ? unitByCode(units, item.base_unit) : undefined;
    const baseCode = item ? canonicalUnitCode(base, item.base_unit) : '';
    const baseFactor = item ? multipleFactor(item.base_unit, baseCode) : null;
    if (!item || !weight || !normalized || !baseFactor || normalizedUnitCode(normalized.unit) !== normalizedUnitCode(baseCode)) {
      missingLineCount += 1;
      continue;
    }
    const quantityInBaseScaled = (BigInt(normalized.quantity) * UNIT_SCALE) / baseFactor;
    const weighted = quantityInBaseScaled * weight;
    if (weighted % UNIT_SCALE !== 0n) {
      missingLineCount += 1;
      continue;
    }
    total += weighted / UNIT_SCALE;
    calculatedLineCount += 1;
  }

  return {
    totalGrams: calculatedLineCount > 0 ? formatWeightGrams(total) : '',
    complete: draft.lines.length > 0 && missingLineCount === 0,
    calculatedLineCount,
    missingLineCount,
  };
}

// validateDraft — pre-flight проверка формы перед обращением к backend. Она не
// заменяет authoritative validation: цикл, недоступный компонент и отсутствие
// правила пересчета единиц видит только backend preview.
export function validateDraft(draft: DraftState, today: string, units: MeasurementUnit[] = []): DraftFieldErrors {
  const errors: DraftFieldErrors = { lines: {}, hasBlocking: false };
  const yieldQuantity = parseIntegerField(draft.yieldQuantity);
  if (yieldQuantity === null || yieldQuantity <= 0 || !draft.yieldUnit.trim()) {
    errors.yield = 'inventory.recipes.errors.yieldInvalid';
  }
  if (!draft.effectiveBusinessDateLocal) {
    errors.effectiveDate = 'inventory.recipes.errors.effectiveDateRequired';
  } else if (draft.effectiveBusinessDateLocal > today) {
    // Первый релиз работает точностью в бизнес-день и не планирует будущее.
    errors.effectiveDate = 'inventory.recipes.errors.effectiveDateFuture';
  }
  const seen = new Set<string>();
  for (const line of draft.lines) {
    const loss = parseIntegerField(line.lossPercent || '0');
    if (!line.componentCatalogItemId) {
      errors.lines[line.key] = 'inventory.recipes.errors.componentRequired';
    } else if (seen.has(line.componentCatalogItemId)) {
      errors.lines[line.key] = 'inventory.recipes.errors.componentDuplicate';
    } else if (!normalizeRecipeLineQuantity(line.quantity, line.unit, units)) {
      errors.lines[line.key] = 'inventory.recipes.errors.quantityInvalid';
    } else if (loss === null || loss < 0 || loss > 100) {
      errors.lines[line.key] = 'inventory.recipes.errors.lossInvalid';
    }
    seen.add(line.componentCatalogItemId);
  }
  errors.hasBlocking = Boolean(errors.yield || errors.effectiveDate) || Object.keys(errors.lines).length > 0;
  return errors;
}

export function draftLinesPayload(draft: DraftState, units: MeasurementUnit[] = []) {
  return draft.lines.map((line) => {
    const normalized = normalizeRecipeLineQuantity(line.quantity, line.unit, units);
    return {
      component_catalog_item_id: line.componentCatalogItemId,
      quantity: normalized?.quantity ?? 0,
      unit: normalized?.unit ?? line.unit.trim(),
      loss_percent: parseIntegerField(line.lossPercent || '0') ?? 0,
    };
  });
}

// Название техкарты необязательно: если оператор его не заполнил, подставляется
// имя владельца (блюдо/полуфабрикат), как и делает authoring API при создании.
export function draftPayload(draft: DraftState, units: MeasurementUnit[] = [], ownerName = '') {
  return {
    name: draft.name.trim() || ownerName.trim(),
    yield_quantity: parseIntegerField(draft.yieldQuantity) ?? 0,
    yield_unit: draft.yieldUnit.trim(),
    effective_business_date_local: draft.effectiveBusinessDateLocal,
    lines: draftLinesPayload(draft, units),
  };
}

// componentOptions отбирает допустимые компоненты: сырье и полуфабрикаты. Сам
// владелец, блюда, услуги и архивные позиции остаются в списке с явной
// причиной недоступности.
export function componentOptions(catalog: CatalogItem[], ownerCatalogItemId: string): ComponentOption[] {
  return catalog
    .map((item) => {
      let disabledReasonKey = '';
      if (item.id === ownerCatalogItemId) disabledReasonKey = 'inventory.recipes.componentReasons.owner';
      else if (item.kind === 'service') disabledReasonKey = 'inventory.recipes.componentReasons.service';
      else if (item.kind === 'dish') disabledReasonKey = 'inventory.recipes.componentReasons.dish';
      else if (item.status !== 'published') disabledReasonKey = 'inventory.recipes.componentReasons.inactive';
      return { item, disabledReasonKey };
    })
    .sort((left, right) => {
      if (Boolean(left.disabledReasonKey) !== Boolean(right.disabledReasonKey)) return left.disabledReasonKey ? 1 : -1;
      return left.item.name.localeCompare(right.item.name);
    });
}

function lineSnapshot(line: DraftLine, units: MeasurementUnit[]) {
  const normalized = normalizeRecipeLineQuantity(line.quantity, line.unit, units);
  return {
    quantity: normalized?.quantity ?? 0,
    unit: normalized?.unit ?? line.unit.trim(),
    lossPercent: parseIntegerField(line.lossPercent || '0') ?? 0,
  };
}

function versionLineSnapshot(line: RecipeLine, units: MeasurementUnit[]) {
  const normalized = normalizeRecipeLineQuantity(String(line.quantity), line.unit, units);
  return {
    quantity: normalized?.quantity ?? line.quantity,
    unit: normalized?.unit ?? line.unit,
    lossPercent: line.loss_percent,
  };
}

// diffDraft сравнивает draft с базовой версией. Изменение loss_percent
// показывается, но помечается справочным: на количество и стоимость оно не
// влияет (инвариант 1 дизайн-брифа).
export function diffDraft(base: RecipeVersionView | null, draft: DraftState, units: MeasurementUnit[] = []): DraftDiff {
  const baseLines = new Map((base?.lines ?? []).map((line) => [line.component_catalog_item_id, line]));
  const draftLines = new Map(draft.lines.filter((line) => line.componentCatalogItemId).map((line) => [line.componentCatalogItemId, line]));
  const changes: LineChange[] = [];
  for (const [componentId, line] of draftLines) {
    const previous = baseLines.get(componentId);
    if (!previous) {
      changes.push({ componentCatalogItemId: componentId, kind: 'added', after: lineSnapshot(line, units) });
      continue;
    }
    const before = versionLineSnapshot(previous, units);
    const after = lineSnapshot(line, units);
    if (before.quantity !== after.quantity || before.unit !== after.unit || before.lossPercent !== after.lossPercent) {
      changes.push({ componentCatalogItemId: componentId, kind: 'changed', before, after });
    }
  }
  for (const [componentId, line] of baseLines) {
    if (!draftLines.has(componentId)) {
      changes.push({ componentCatalogItemId: componentId, kind: 'removed', before: versionLineSnapshot(line, units) });
    }
  }
  const nameChanged = Boolean(base) && base!.version.name !== draft.name.trim();
  const yieldChanged = Boolean(base) && (String(base!.version.yield_quantity) !== draft.yieldQuantity.trim() || base!.version.yield_unit !== draft.yieldUnit.trim());
  const effectiveDateChanged = Boolean(base) && base!.version.effective_business_date_local !== draft.effectiveBusinessDateLocal;
  return {
    nameChanged,
    yieldChanged,
    effectiveDateChanged,
    lines: changes,
    hasChanges: changes.length > 0 || nameChanged || yieldChanged || effectiveDateChanged,
  };
}

// isDirty сравнивает draft с последним сохраненным снимком: закрытие модалки с
// несохраненными изменениями требует подтверждения.
export function isDirty(draft: DraftState, saved: DraftState | null): boolean {
  if (!saved) return draft.lines.length > 0;
  if (draft.name.trim() !== saved.name.trim()) return true;
  if (draft.yieldQuantity.trim() !== saved.yieldQuantity.trim()) return true;
  if (draft.yieldUnit.trim() !== saved.yieldUnit.trim()) return true;
  if (draft.effectiveBusinessDateLocal !== saved.effectiveBusinessDateLocal) return true;
  if (draft.lines.length !== saved.lines.length) return true;
  return draft.lines.some((line, index) => {
    const previous = saved.lines[index];
    return line.componentCatalogItemId !== previous.componentCatalogItemId
      || line.quantity.trim() !== previous.quantity.trim()
      || line.unit.trim() !== previous.unit.trim()
      || (line.lossPercent || '0').trim() !== (previous.lossPercent || '0').trim();
  });
}

// versionIsEditable: редактируется только draft. Активная и архивная версии
// остаются read-only — изменение начинается новым draft с base_version_id.
export function versionIsEditable(version: RecipeVersion | null | undefined): boolean {
  return version?.status === 'draft';
}

// formatMinor переводит minor units в человекочитаемую сумму. Значение приходит
// от backend уже посчитанным: здесь только форматирование.
export function formatMinor(minor: number): string {
  const sign = minor < 0 ? '-' : '';
  const absolute = Math.abs(minor);
  return `${sign}${Math.trunc(absolute / 100)}.${String(absolute % 100).padStart(2, '0')}`;
}
