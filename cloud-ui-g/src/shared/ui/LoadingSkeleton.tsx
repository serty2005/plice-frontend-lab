type LoadingSkeletonProps = { cards?: number; className?: string };

/** Нейтральные строки показывают загрузку без декоративных карточек с фиктивными KPI. */
export default function LoadingSkeleton({ cards = 3, className = 'space-y-2' }: LoadingSkeletonProps) {
  return <div className={className} aria-busy="true" aria-live="polite">{Array.from({ length: cards }, (_, index) => <div key={index} className="h-8 rounded border border-pos-border bg-pos-surface-raised" />)}</div>;
}
