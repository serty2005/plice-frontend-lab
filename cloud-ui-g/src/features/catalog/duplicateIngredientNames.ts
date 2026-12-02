type IngredientCandidate = {
  id: string;
  name: string;
  kind: string;
  stock_role: string;
};

function normalizedName(name: string): string {
  return name.normalize('NFC').trim().replace(/\s+/gu, ' ').toLowerCase();
}

export function isIngredient(item: Pick<IngredientCandidate, 'kind' | 'stock_role'>): boolean {
  return item.kind === 'good' || item.kind === 'semi_finished' || item.stock_role === 'stock_leaf';
}

export function findDuplicateIngredients<T extends IngredientCandidate>(name: string, items: readonly T[], editedId?: string): T[] {
  const normalized = normalizedName(name);
  if (!normalized) return [];
  return items.filter(item => item.id !== editedId && isIngredient(item) && normalizedName(item.name) === normalized);
}
