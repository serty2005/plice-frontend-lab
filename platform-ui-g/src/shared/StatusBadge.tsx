/** StatusTone — визуальная категория статуса, независимая от конкретного backend enum. */
export type StatusTone = 'success' | 'warning' | 'danger' | 'neutral' | 'info';

/** StatusBadge — единообразный визуальный индикатор статуса; маппинг domain-статуса на tone делает вызывающий feature. */
export function StatusBadge({ tone, label }: { tone: StatusTone; label: string }) {
  return (
    <span className={`badge badge-${tone}`}>
      <span className="badge-dot" aria-hidden="true" />
      {label}
    </span>
  );
}
