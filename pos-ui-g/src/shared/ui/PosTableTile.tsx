import type { ReactNode } from 'react';
import { Clock, Lock, Users } from 'lucide-react';

/** Подтверждённое состояние стола и блокировка по действующему пречеку. */
export type PosTableTileStatus = 'free' | 'occupied' | 'precheck' | 'reserved';

type Props = {
  id: string;
  caption: string;
  label: string;
  status: PosTableTileStatus;
  statusLabel: string;
  selected?: boolean;
  disabled?: boolean;
  amount?: string;
  guests?: number;
  guestsLabel?: string;
  elapsed?: string;
  onClick: () => void;
  action?: ReactNode;
  compact?: boolean;
  shape?: 'rectangle' | 'circle';
};

/** Стол показывает подтверждённые данные; в схеме подробности доступны в имени кнопки и подсказке. */
export function PosTableTile({ id, caption, label, status, statusLabel, selected, disabled, amount, guests, guestsLabel, elapsed, onClick, action, compact = false, shape }: Props) {
  const surface = status === 'precheck' || status === 'reserved'
    ? 'bg-[var(--pos-warning-soft)] border-[var(--pos-status-warning)]'
    : status === 'occupied'
      ? 'bg-[var(--pos-primary-soft)] border-[var(--pos-action-primary)]'
      : 'bg-[var(--pos-surface)] border-[var(--pos-border)]';
  const accessibleLabel = [caption, label, statusLabel, amount, guests ? `${guestsLabel}: ${guests}` : '', elapsed].filter(Boolean).join(' · ');
  return (
    <div className={`relative min-w-0 ${compact ? 'h-full' : ''}`}>
      <button
        type="button"
        id={id}
        data-table-status={status}
        aria-pressed={selected}
        disabled={disabled}
        onClick={onClick}
        title={accessibleLabel}
        aria-label={accessibleLabel}
        style={compact && shape === 'circle' ? { borderRadius: '50%' } : undefined}
        className={`flex w-full min-w-0 flex-col rounded-pos border text-left ${compact ? 'relative h-full min-h-0 items-center justify-center overflow-hidden p-2' : 'min-h-[144px] justify-between gap-3 p-3'} outline-none focus-visible:ring-2 focus-visible:ring-[var(--pos-focus-ring)] hover:border-[var(--pos-border-strong)] disabled:opacity-60 disabled:cursor-not-allowed ${surface} ${selected ? 'ring-2 ring-[var(--pos-action-primary)]' : ''}`}
      >
        {compact ? <>
          <span className="absolute left-1/2 top-1 h-2 w-2 -translate-x-1/2 rounded-full bg-current text-[var(--pos-text-secondary)]" aria-hidden="true" />
          <span className="block max-h-full w-full min-h-0 overflow-hidden truncate text-center text-xs font-semibold leading-tight text-[var(--pos-text-primary)]">{label}</span>
        </> : <>
          <span className="flex w-full items-start justify-between gap-2">
            <span className="min-w-0">
              <span className="block text-xs text-[var(--pos-text-muted)]">{caption}</span>
              <span className="text-2xl block font-semibold tabular-nums text-[var(--pos-text-primary)] truncate">{label}</span>
            </span>
            {guests !== undefined && guests > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--pos-surface)] px-2 py-1 text-xs" aria-label={guestsLabel ? `${guestsLabel}: ${guests}` : undefined}>
                <Users className="h-4 w-4" aria-hidden="true" /><span className="tabular-nums">{guests}</span>
              </span>
            )}
          </span>
          <span className={`block w-full min-w-0 ${action ? 'pr-14' : ''}`}>
            {amount !== undefined && <span className="block text-[15px] font-semibold tabular-nums text-[var(--pos-text-primary)] break-words">{amount}</span>}
            <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--pos-text-secondary)]">
              <span className="inline-flex items-center gap-1">{status === 'precheck' && <Lock className="h-3.5 w-3.5" aria-hidden="true" />}{statusLabel}</span>
              {elapsed && <span className="inline-flex items-center gap-1 text-[var(--pos-text-muted)]"><Clock className="h-3.5 w-3.5" aria-hidden="true" /><span className="tabular-nums">{elapsed}</span></span>}
            </span>
          </span>
        </>}
      </button>
      {action && <div className="absolute bottom-2 right-2">{action}</div>}
    </div>
  );
}
