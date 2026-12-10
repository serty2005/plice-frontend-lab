import type { StatusTone } from '../../shared/StatusBadge';

/** operationStatusTone сопоставляет Operation.Status (platform-control/internal/platform/operation.Status) с визуальным tone; неизвестный статус безопасно попадает в neutral, а не остаётся немаппленным. */
export function operationStatusTone(status: string): StatusTone {
  switch (status) {
    case 'succeeded':
      return 'success';
    case 'running':
    case 'queued':
      return 'neutral';
    case 'blocked':
    case 'failed':
      return 'danger';
    case 'canceled':
      return 'neutral';
    default:
      return 'neutral';
  }
}
