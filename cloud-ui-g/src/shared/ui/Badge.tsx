import type { ReactNode } from 'react';

export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger';

type BadgeProps = {
  tone?: BadgeTone;
  /** Обводка (ring) поверх заливки тона — сигнал "этот тег/значение уже занято/связано с другой сущностью". */
  outlined?: boolean;
  title?: string;
  children: ReactNode;
};

export const badgeToneClass: Record<BadgeTone, string> = {
  neutral: 'bg-pos-surface-raised text-pos-text-secondary',
  accent: 'bg-pos-accent-soft text-pos-accent',
  success: 'bg-pos-success-soft text-pos-success',
  warning: 'bg-pos-warning-soft text-pos-warning',
  danger: 'bg-pos-danger-soft text-pos-danger',
};

const badgeOutlineToneClass: Record<BadgeTone, string> = {
  neutral: 'ring-1 ring-inset ring-pos-text-secondary/40',
  accent: 'ring-1 ring-inset ring-pos-accent',
  success: 'ring-1 ring-inset ring-pos-success',
  warning: 'ring-1 ring-inset ring-pos-warning',
  danger: 'ring-1 ring-inset ring-pos-danger',
};

// Обычная пилюля без точки-индикатора — для меток, которые не описывают жизненный цикл
// (роль, тип документа и т.п.). Для статусов используй StatusBadge.
export default function Badge({ tone = 'neutral', outlined = false, title, children }: BadgeProps) {
  return (
    <span
      title={title}
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badgeToneClass[tone]} ${outlined ? badgeOutlineToneClass[tone] : ''}`}
    >
      {children}
    </span>
  );
}
