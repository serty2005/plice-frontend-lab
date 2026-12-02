import { useMemo } from 'react';
import { ClipboardList, Plus, Send, Utensils, X } from 'lucide-react';

import { useI18n } from '../../shared/i18n/I18nProvider';
import EntityLookup from '../../shared/ui/EntityLookup';
import { PosButton, PosEmptyState, PosInlineStatusBadge, PosTouchInput, POS_SIDE_PANEL_GRID } from '../../shared/ui';
import type { BackendCatalogItem, BackendKitchenRecipe } from '../../shared/api/schemas';
import {
  diffRecipeEditDraft,
  getRecipeIngredients,
  isRecipeDraftSubmittable,
  proposalStatusLabel,
  recipeChangeSummary,
  type RecipeEditDraftState,
  type RecipeEditLine,
} from './kitchenHelpers';

export function KitchenRecipeTab({
  catalog,
  ingredientCatalog,
  recipe,
  recipeItemId,
  draft,
  busy,
  canLoadRecipe,
  canSubmitSuggestion,
  onRecipeItemChange,
  onLoadRecipe,
  onDraftChange,
  onUpdateLine,
  onRemoveLine,
  onAddLine,
  onSubmitSuggestion,
}: {
  catalog: BackendCatalogItem[];
  ingredientCatalog: BackendCatalogItem[];
  recipe: BackendKitchenRecipe | null;
  recipeItemId: string;
  draft: RecipeEditDraftState;
  busy: boolean;
  canLoadRecipe: boolean;
  canSubmitSuggestion: boolean;
  onRecipeItemChange: (value: string) => void;
  onLoadRecipe: () => void;
  onDraftChange: (patch: Partial<RecipeEditDraftState>) => void;
  onUpdateLine: (localId: string, patch: Partial<RecipeEditLine>) => void;
  onRemoveLine: (localId: string) => void;
  onAddLine: () => void;
  onSubmitSuggestion: () => void;
}) {
  const { t, messages } = useI18n();
  const ingredients = getRecipeIngredients(recipe);
  const selectedTarget = catalog.find((item) => item.id === recipeItemId) ?? null;
  return (
    <div className={`grid gap-4 ${POS_SIDE_PANEL_GRID}`}>
      <div className="rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)] min-h-0 lg:min-h-[320px]">
        <div className="p-4 border-b border-[var(--pos-border)] grid gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
          <EntityLookup
            id="recipe-target-item"
            value={selectedTarget}
            items={catalog}
            getKey={(item) => item.id}
            getTextValue={(item) => item.name}
            onChange={(item) => onRecipeItemChange(item?.id ?? '')}
            placeholder={t('kitchen.selectDishOrSemi')}
            inputLabel={t('kitchen.selectDishOrSemi')}
            openLabel={t('entityLookup.open')}
            clearLabel={t('entityLookup.clear')}
            featuredLabel={t('entityLookup.featured')}
            resultsLabel={t('entityLookup.results')}
            loadingLabel={t('entityLookup.loading')}
            emptyLabel={t('kitchen.noCatalogItems')}
            clearable
          />
          <PosButton type="button" onClick={onLoadRecipe} disabled={busy || !canLoadRecipe || !recipeItemId} icon={<Utensils className="w-4 h-4" />}>
            {t('kitchen.loadRecipe')}
          </PosButton>
        </div>
        {!recipe ? (
          <PosEmptyState title={t('kitchen.recipeEmpty')} description={t('kitchen.loadRecipe')} icon={<ClipboardList className="w-10 h-10" />} />
        ) : (
          <div className="p-4 space-y-4">
            <div>
              <div className="font-sans tabular-nums text-xs text-[var(--pos-text-muted)]">{t('kitchen.ingredients')}</div>
              <h3 className="mt-1 font-sans text-lg font-bold text-[var(--pos-text-primary)]">
                {recipe.catalog_item?.name || selectedTarget?.name}
              </h3>
            </div>
            {recipe.proposals.length > 0 && (
              <div className="rounded-md border border-[var(--pos-border)] bg-[var(--pos-surface-raised)] p-3">
                <div className="font-sans tabular-nums text-xs text-[var(--pos-text-muted)]">{t('kitchen.pendingProposals')}</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {recipe.proposals.map((proposal) => (
                    <PosInlineStatusBadge key={proposal.id} variant="neutral">
                      {proposalStatusLabel(messages, proposal.status)}
                    </PosInlineStatusBadge>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      <RecipeDraftEditor
        ingredients={ingredients}
        ingredientCatalog={ingredientCatalog}
        draft={draft}
        busy={busy || !canSubmitSuggestion || !recipeItemId}
        onDraftChange={onDraftChange}
        onUpdateLine={onUpdateLine}
        onRemoveLine={onRemoveLine}
        onAddLine={onAddLine}
        onSubmit={onSubmitSuggestion}
      />
    </div>
  );
}

/**
 * Полная форма редактирования состава техкарты (POS-172): весь список строк
 * редактируется разом, как на Cloud, вместо накопления отдельных операций по
 * одной. При отправке `KitchenManagementSection` сам вычисляет diff между
 * исходным составом и этим draft (см. `diffRecipeEditDraft`) и транслирует
 * его в тот же backend-контракт `recipe-suggestions`.
 */
export function RecipeDraftEditor({
  ingredients,
  ingredientCatalog,
  draft,
  busy,
  onDraftChange,
  onUpdateLine,
  onRemoveLine,
  onAddLine,
  onSubmit,
}: {
  ingredients: ReturnType<typeof getRecipeIngredients>;
  ingredientCatalog: BackendCatalogItem[];
  draft: RecipeEditDraftState;
  busy: boolean;
  onDraftChange: (patch: Partial<RecipeEditDraftState>) => void;
  onUpdateLine: (localId: string, patch: Partial<RecipeEditLine>) => void;
  onRemoveLine: (localId: string) => void;
  onAddLine: () => void;
  onSubmit: () => void;
}) {
  const { t, messages } = useI18n();
  const diff = useMemo(() => diffRecipeEditDraft(ingredients, draft.lines), [ingredients, draft.lines]);
  const submittable = isRecipeDraftSubmittable({ prepTimeDeltaMinutes: draft.prepTimeDeltaMinutes, changes: diff, reason: draft.reason });

  return (
    <div className="rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)] p-4 flex flex-col gap-4">
      <h3 className="font-sans tabular-nums text-sm font-semibold text-[var(--pos-text-primary)]">{t('kitchen.suggestRecipeChange')}</h3>

      <div className="space-y-2">
        <div className="font-sans tabular-nums text-xs text-[var(--pos-text-muted)]">{t('kitchen.ingredients')}</div>
        {draft.lines.length === 0 ? (
          <p className="font-sans text-xs text-[var(--pos-text-muted)]">{t('kitchen.noRecipeLines')}</p>
        ) : (
          <div className="divide-y divide-[var(--pos-border)] border border-[var(--pos-border)]">
            {draft.lines.map((line) => {
              const selectedIngredient = ingredientCatalog.find((item) => item.id === line.catalogItemId) ?? null;
              return (
                <div key={line.localId} className="p-2 grid grid-cols-1 min-[420px]:grid-cols-2 gap-3 items-end">
<div className="col-span-full">                  <EntityLookup
                    id={`recipe-line-ingredient-${line.localId}`}
                    value={selectedIngredient}
                    items={ingredientCatalog}
                    getKey={(item) => item.id}
                    getTextValue={(item) => item.name}
                    onChange={(item) => onUpdateLine(line.localId, { catalogItemId: item?.id ?? '', name: item?.name ?? '', unitCode: line.unitCode || item?.base_unit || '' })}
                    placeholder={t('kitchen.selectCatalogItem')}
                    inputLabel={t('kitchen.selectCatalogItem')}
                    openLabel={t('entityLookup.open')} clearLabel={t('entityLookup.clear')} featuredLabel={t('entityLookup.featured')}
                    resultsLabel={t('entityLookup.results')} loadingLabel={t('entityLookup.loading')} emptyLabel={t('kitchen.noCatalogItems')}
                    clearable
                  /></div>
                  <LabeledField id={`recipe-line-quantity-${line.localId}`} label={t('kitchen.quantity')}><PosTouchInput id={`recipe-line-quantity-${line.localId}`} keyboardKind="currency" label={t('kitchen.quantity')} className={`${inputClassName} h-12 text-right`} value={line.quantity} onChange={(value) => onUpdateLine(line.localId, { quantity: value })} /></LabeledField>
                  <LabeledField id={`recipe-line-unit-${line.localId}`} label={t('kitchen.unit')}><PosTouchInput id={`recipe-line-unit-${line.localId}`} keyboardKind="text" label={t('kitchen.unit')} className={`${inputClassName} h-12`} value={line.unitCode} onChange={(value) => onUpdateLine(line.localId, { unitCode: value })} /></LabeledField>
                  <LabeledField id={`recipe-line-loss-${line.localId}`} label={t('kitchen.lossPercent')}><PosTouchInput id={`recipe-line-loss-${line.localId}`} keyboardKind="numeric" inputMode="numeric" label={t('kitchen.lossPercent')} className={`${inputClassName} h-12`} value={line.lossPercent} onChange={(value) => onUpdateLine(line.localId, { lossPercent: value })} /></LabeledField>
                  <button type="button" aria-label={t('documents.removeLine')} title={t('documents.removeLine')} onClick={() => onRemoveLine(line.localId)} className="grid h-12 w-12 place-items-center border border-[var(--pos-border)] text-[var(--pos-status-danger)] hover:bg-[var(--pos-surface-raised)]">
                    <X className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
        <PosButton type="button" onClick={onAddLine} icon={<Plus className="w-4 h-4" />}>{t('kitchen.addIngredientLine')}</PosButton>
      </div>

      {diff.length > 0 && (
        <div>
          <div className="font-sans tabular-nums text-xs text-[var(--pos-text-muted)] mb-2">{t('kitchen.pendingChanges')}</div>
          <ul className="divide-y divide-[var(--pos-border)] border border-[var(--pos-border)]">
            {diff.map((change) => (
              <li key={change.localId} className="p-2 font-sans text-xs text-[var(--pos-text-primary)]">
                {recipeChangeSummary(messages, change, ingredients, ingredientCatalog)}
              </li>
            ))}
          </ul>
        </div>
      )}

      <LabeledField id="recipe-prep-time" label={t('kitchen.prepTimeDelta')}>
        <PosTouchInput id="recipe-prep-time" keyboardKind="numeric" inputMode="numeric" label={t('kitchen.prepTimeDelta')} className={inputClassName} value={draft.prepTimeDeltaMinutes} onChange={(value) => onDraftChange({ prepTimeDeltaMinutes: value })} />
      </LabeledField>
      <LabeledField id="recipe-reason" label={t('kitchen.reason')}>
        <textarea id="recipe-reason" rows={3} className={textareaClassName} value={draft.reason} onChange={(event) => onDraftChange({ reason: event.target.value })} />
      </LabeledField>

      <PosButton fullWidth variant="primary" disabled={busy || !submittable} icon={<Send className="w-4 h-4" />} onClick={onSubmit}>
        {t('kitchen.submitRecipeSuggestion')}
      </PosButton>
    </div>
  );
}

function LabeledField({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <label htmlFor={id} className="block">
      <span className="mb-1 block font-sans tabular-nums text-xs text-[var(--pos-text-muted)]">{label}</span>
      {children}
    </label>
  );
}

const inputClassName = 'h-12 w-full rounded-md border border-[var(--pos-border)] bg-[var(--pos-surface-raised)] px-3 text-sm text-[var(--pos-text-primary)] outline-none focus:ring-2 focus:ring-[var(--pos-focus-ring)]';
const textareaClassName = 'w-full rounded-md border border-[var(--pos-border)] bg-[var(--pos-surface-raised)] px-3 py-2 text-sm text-[var(--pos-text-primary)] outline-none focus:ring-2 focus:ring-[var(--pos-focus-ring)] resize-none';
