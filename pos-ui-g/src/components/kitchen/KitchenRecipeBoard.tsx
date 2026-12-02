import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ChevronRight, ClipboardList, Pencil, Plus } from 'lucide-react';

import { useI18n } from '../../shared/i18n/I18nProvider';
import { PosButton, PosDialog, PosEmptyState, PosInlineStatusBadge, PosSearchInput } from '../../shared/ui';
import type { BackendCatalogItem, BackendKitchenProposal, BackendKitchenRecipe } from '../../shared/api/schemas';
import { KitchenCatalogSuggestionForm } from './KitchenCatalogSuggestionForm';
import { RecipeDraftEditor } from './KitchenRecipeTab';
import {
  catalogKind,
  catalogKindLabel,
  diffRecipeEditDraft,
  formatDateTime,
  getRecipeIngredients,
  proposalKindLabel,
  proposalStatusLabel,
  type CatalogSuggestionState,
  type RecipeEditDraftState,
  type RecipeEditLine,
} from './kitchenHelpers';

/**
 * Техкарты раскладки повара по макету v3: список блюд и техкарта рядом (на узком экране —
 * по очереди), техкарта только для чтения. Решение владельца 25.10.2026: «Предложить
 * изменение» и «Предложить новый товар» открывают текущие формы в диалогах; «Мои
 * предложения» — под списком. Брутто/нетто и технологию Edge не отдаёт, они не показываются.
 */
export function KitchenRecipeBoard({
  catalog,
  ingredientCatalog,
  itemNames,
  recipe,
  recipeItemId,
  proposals,
  draft,
  catalogSuggestion,
  busy,
  canViewRecipe,
  canViewProposals,
  canSuggestRecipe,
  canSuggestCatalog,
  onSelect,
  onDraftChange,
  onDraftReset,
  onUpdateLine,
  onRemoveLine,
  onAddLine,
  onSubmitSuggestion,
  onCatalogSuggestionChange,
  onSubmitCatalogSuggestion,
}: {
  catalog: BackendCatalogItem[];
  ingredientCatalog: BackendCatalogItem[];
  /** Имена всех позиций каталога: предложение ссылается на блюдо или товар по id. */
  itemNames: Map<string, string>;
  recipe: BackendKitchenRecipe | null;
  recipeItemId: string;
  proposals: BackendKitchenProposal[];
  draft: RecipeEditDraftState;
  catalogSuggestion: CatalogSuggestionState;
  busy: boolean;
  canViewRecipe: boolean;
  canViewProposals: boolean;
  canSuggestRecipe: boolean;
  canSuggestCatalog: boolean;
  onSelect: (itemId: string) => void;
  onDraftChange: (patch: Partial<RecipeEditDraftState>) => void;
  onDraftReset: () => void;
  onUpdateLine: (localId: string, patch: Partial<RecipeEditLine>) => void;
  onRemoveLine: (localId: string) => void;
  onAddLine: () => void;
  onSubmitSuggestion: () => Promise<boolean>;
  onCatalogSuggestionChange: (patch: Partial<CatalogSuggestionState>) => void;
  onSubmitCatalogSuggestion: () => Promise<boolean>;
}) {
  const { t, messages, locale } = useI18n();
  const [query, setQuery] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [itemDialogOpen, setItemDialogOpen] = useState(false);
  // На узком экране список и техкарта показываются по очереди.
  const [detailOnNarrow, setDetailOnNarrow] = useState(false);
  // Отзыв прав закрывает диалоги и не восстанавливает их при повторной выдаче прав.
  useEffect(() => { if (!canViewRecipe || !canSuggestRecipe) setEditorOpen(false); }, [canViewRecipe, canSuggestRecipe]);
  useEffect(() => { if (!canSuggestCatalog) setItemDialogOpen(false); }, [canSuggestCatalog]);
  const visibleRecipe = canViewRecipe ? recipe : null;
  const ingredients = getRecipeIngredients(visibleRecipe);
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return needle ? catalog.filter((item) => item.name.toLowerCase().includes(needle)) : catalog;
  }, [catalog, query]);
  const selected = canViewRecipe ? catalog.find((item) => item.id === recipeItemId) ?? null : null;
  const draftDirty = diffRecipeEditDraft(ingredients, draft.lines).length > 0 || draft.reason.trim() !== '' || (draft.prepTimeDeltaMinutes.trim() !== '' && draft.prepTimeDeltaMinutes.trim() !== '0');
  const catalogDirty = catalogSuggestion.name.trim() !== '' || catalogSuggestion.reason.trim() !== '';
  const yieldQty = visibleRecipe?.recipe_version?.yield_qty;

  const select = (itemId: string) => {
    setDetailOnNarrow(true);
    onSelect(itemId);
  };
  const closeEditor = () => {
    setEditorOpen(false);
    onDraftReset();
  };

  return (
    <div id="kds-recipe-board" className="grid min-h-0 flex-1 lg:grid-cols-2">
      <section className={`min-h-0 flex-col overflow-auto border-[var(--pos-border)] pos-scrollbar-thin lg:flex lg:border-r ${detailOnNarrow ? 'hidden' : 'flex'}`}>
        {canViewRecipe && <><div className="p-4 pb-2">
          <PosSearchInput id="kds-recipe-search" value={query} onChange={setQuery} placeholder={t('kitchen.recipeBoard.search')} clearLabel={t('kitchen.stopBoard.clearSearch')} />
        </div>
        {filtered.length === 0 ? (
          <p className="px-4 py-3 text-sm text-[var(--pos-text-muted)]">{t('kitchen.recipeBoard.emptyList')}</p>
        ) : (
          <ul className="divide-y divide-[var(--pos-border)] border-y border-[var(--pos-border)]">
            {filtered.map((item) => {
              const active = item.id === recipeItemId;
              return (
                <li key={item.id}>
                  <button
                    id={`kds-recipe-item-${item.id}`}
                    type="button"
                    aria-current={active ? 'true' : undefined}
                    disabled={!canViewRecipe}
                    onClick={() => select(item.id)}
                    className={`flex min-h-14 w-full items-center gap-3 border-l-4 px-4 py-3 text-left hover:bg-[var(--pos-surface-raised)] disabled:cursor-not-allowed ${active ? 'border-l-[var(--pos-action-primary)] bg-[var(--pos-primary-soft)]' : 'border-l-transparent'}`}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block break-words font-semibold text-[var(--pos-text-primary)]">{item.name}</span>
                      <span className="block text-sm text-[var(--pos-text-muted)]">{catalogKindLabel(messages, catalogKind(item))}{item.base_unit ? ` · ${item.base_unit}` : ''}</span>
                    </span>
                    <ChevronRight className="h-5 w-5 shrink-0 text-[var(--pos-text-muted)]" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        </>}
        <div className="space-y-3 p-4">
          {canViewProposals && <><h3 className="text-xs font-bold uppercase tracking-wide text-[var(--pos-text-muted)]">{t('kitchen.recipeBoard.myProposals')}</h3>
          {proposals.length === 0 ? (
            <p className="text-sm text-[var(--pos-text-muted)]">{t('kitchen.recipeBoard.noProposals')}</p>
          ) : proposals.map((proposal) => (
            <article key={proposal.id} id={`kds-proposal-${proposal.id}`} className="flex items-start justify-between gap-3 rounded-[var(--pos-radius-panel)] border border-[var(--pos-border)] bg-[var(--pos-surface)] p-3">
              <div className="min-w-0">
                <div className="break-words font-semibold text-[var(--pos-text-primary)]">
                  {itemNames.get(proposal.owner_catalog_item_id) || proposalKindLabel(messages, proposal.kind)}
                </div>
                <div className="text-sm text-[var(--pos-text-muted)]">
                  {proposalKindLabel(messages, proposal.kind)} · {formatDateTime(messages, locale, proposal.created_at)}
                </div>
              </div>
              <PosInlineStatusBadge variant="neutral" className="shrink-0">{proposalStatusLabel(messages, proposal.status)}</PosInlineStatusBadge>
            </article>
          ))}
          </>}
          {canSuggestCatalog && (
            <PosButton id="kds-suggest-item" fullWidth icon={<Plus className="h-4 w-4" />} onClick={() => setItemDialogOpen(true)}>
              {t('kitchen.recipeBoard.suggestItem')}
            </PosButton>
          )}
        </div>
      </section>

      {canViewRecipe && <section className={`min-h-0 flex-col lg:flex ${detailOnNarrow ? 'flex' : 'hidden'}`}>
        <div className="flex items-center gap-2 border-b border-[var(--pos-border)] px-4 py-3">
          <PosButton id="kds-recipe-back" size="sm" variant="ghost" className="lg:hidden" icon={<ArrowLeft className="h-4 w-4" />} onClick={() => setDetailOnNarrow(false)}>
            {t('kitchen.recipeBoard.back')}
          </PosButton>
          <h3 className="min-w-0 break-words text-lg font-bold text-[var(--pos-text-primary)]">{selected?.name ?? t('kitchen.recipeBoard.selectHint')}</h3>
        </div>
        <div className="min-h-0 flex-1 overflow-auto p-4 pos-scrollbar-thin">
          {!visibleRecipe ? (
            <PosEmptyState title={t('kitchen.recipeBoard.selectHint')} description={t('kitchen.recipeBoard.readOnly')} icon={<ClipboardList className="h-10 w-10" />} />
          ) : (
            <div className="space-y-4">
              {typeof yieldQty === 'number' && (
                <PosInlineStatusBadge variant="neutral">{t('kitchen.recipeBoard.yieldBadge', { qty: yieldQty, unit: visibleRecipe.recipe_version?.yield_unit ?? '' })}</PosInlineStatusBadge>
              )}
              {ingredients.length === 0 ? (
                <p className="text-sm text-[var(--pos-text-muted)]">{t('kitchen.noRecipeLines')}</p>
              ) : (
                <table id="kds-recipe-table" className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs font-bold uppercase text-[var(--pos-text-muted)]">
                      <th className="py-2 pr-2">{t('kitchen.recipeBoard.ingredient')}</th>
                      <th className="py-2 pr-2 text-right">{t('kitchen.recipeBoard.quantity')}</th>
                      <th className="py-2 pr-2">{t('kitchen.recipeBoard.unit')}</th>
                      <th className="py-2 text-right">{t('kitchen.recipeBoard.loss')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--pos-border)] border-t border-[var(--pos-border)]">
                    {ingredients.map((line, index) => (
                      <tr key={line.line_id || `${line.catalog_item_id}-${index}`}>
                        <td className="break-words py-3 pr-2 text-[var(--pos-text-primary)]">{line.catalog_item_name || line.ingredient_name || itemNames.get(line.catalog_item_id ?? '') || line.catalog_item_id}</td>
                        <td className="py-3 pr-2 text-right tabular-nums">{line.quantity ?? ''}</td>
                        <td className="py-3 pr-2">{line.unit_code ?? ''}</td>
                        <td className="py-3 text-right tabular-nums">{line.loss_percent ?? ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {visibleRecipe.proposals.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-sm text-[var(--pos-text-muted)]">
                  {t('kitchen.pendingProposals')}:
                  {visibleRecipe.proposals.map((proposal) => <PosInlineStatusBadge key={proposal.id} variant="neutral">{proposalStatusLabel(messages, proposal.status)}</PosInlineStatusBadge>)}
                </div>
              )}
            </div>
          )}
        </div>
        {visibleRecipe && canSuggestRecipe && (
          <div className="border-t border-[var(--pos-border)] p-4">
            <PosButton id="kds-suggest-change" fullWidth icon={<Pencil className="h-4 w-4" />} onClick={() => setEditorOpen(true)}>
              {t('kitchen.recipeBoard.suggestChange')}
            </PosButton>
          </div>
        )}
      </section>}

      <PosDialog isOpen={editorOpen && canViewRecipe && canSuggestRecipe} onClose={closeEditor} title={t('kitchen.suggestRecipeChange')} size="wide" busy={busy} dirty={draftDirty}>
        <RecipeDraftEditor
          ingredients={ingredients}
          ingredientCatalog={ingredientCatalog}
          draft={draft}
          busy={busy || !canSuggestRecipe || !recipeItemId}
          onDraftChange={onDraftChange}
          onUpdateLine={onUpdateLine}
          onRemoveLine={onRemoveLine}
          onAddLine={onAddLine}
          onSubmit={() => { void onSubmitSuggestion().then((ok) => { if (ok) setEditorOpen(false); }); }}
        />
      </PosDialog>
      <PosDialog isOpen={itemDialogOpen && canSuggestCatalog} onClose={() => setItemDialogOpen(false)} title={t('kitchen.suggestCatalogItem')} busy={busy} dirty={catalogDirty}>
        <KitchenCatalogSuggestionForm
          form={catalogSuggestion}
          busy={busy || !canSuggestCatalog}
          onChange={onCatalogSuggestionChange}
          onSubmit={() => { void onSubmitCatalogSuggestion().then((ok) => { if (ok) setItemDialogOpen(false); }); }}
        />
      </PosDialog>
    </div>
  );
}
