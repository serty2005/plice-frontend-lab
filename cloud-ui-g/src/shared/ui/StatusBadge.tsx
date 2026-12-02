import type { ReactNode } from 'react';
import { badgeToneClass, type BadgeTone } from './Badge';

type StatusBadgeProps = {
  tone: BadgeTone;
  children: ReactNode;
};

// StatusBadge — пилюля с точкой для состояний жизненного цикла (active/suspended/archived,
// delivered/pending/sync error и т.д.), см. KitSection.dc.html "StatusBadge".
export default function StatusBadge({ tone, children }: StatusBadgeProps) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badgeToneClass[tone]}`}>
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" aria-hidden="true" />
      {children}
    </span>
  );
}
