import { Inbox } from 'lucide-react';

/** Пустое состояние занимает место списка и не имитирует данные. */
export default function EmptyState({ title, description }: { title: string; description: string }) {
  return <div className="flex items-start gap-3 rounded border border-pos-border bg-pos-surface-raised p-4 text-pos-text-secondary"><Inbox size={16} className="mt-0.5 shrink-0 text-pos-text-muted" aria-hidden="true" /><div className="min-w-0"><p className="font-medium text-pos-text-primary">{title}</p><p className="mt-1">{description}</p></div></div>;
}
