export type Scope = 'tenant' | 'restaurant' | 'selectRestaurant';

type ScopeBadgeProps = {
  scope: Scope;
  label: string;
};

const scopeToneClass: Record<Scope, string> = {
  tenant: 'bg-pos-accent-soft text-pos-accent',
  restaurant: 'bg-pos-surface-raised text-pos-text-secondary',
  selectRestaurant: 'bg-pos-warning-soft text-pos-warning',
};

// ScopeBadge отражает двойной scope сущностей (tenant-level каталог/цены/роли vs
// restaurant-scoped принтеры/зал/склад) — паттерн из Cloud Backoffice.dc.html ("scopeBadge").
// Не путать с LockedFeatureState: ScopeBadge не про лицензию, а про то, какие данные видны
// при текущем выборе ресторана.
export default function ScopeBadge({ scope, label }: ScopeBadgeProps) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${scopeToneClass[scope]}`}>{label}</span>;
}
