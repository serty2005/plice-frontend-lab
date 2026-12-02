import { AlertTriangle } from 'lucide-react';

import { useI18n } from '../../shared/i18n/I18nProvider';
import { PosEmptyState, PosInlineStatusBadge } from '../../shared/ui';
import type { BackendKitchenProposal } from '../../shared/api/schemas';
import { formatDateTime, proposalKindLabel, proposalStatusLabel } from './kitchenHelpers';

export function KitchenProposalList({ proposals }: { proposals: BackendKitchenProposal[] }) {
  const { t, messages, locale } = useI18n();
  if (proposals.length === 0) {
    return (
      <PosEmptyState
        title={t('kitchen.emptyProposals')}
        description={t('kitchen.tabSuggestions')}
        icon={<AlertTriangle className="w-10 h-10" />}
      />
    );
  }
  return (
    <div className="grid gap-3 xl:grid-cols-2 2xl:grid-cols-3">
      {proposals.map((proposal) => (
        <article key={proposal.id} className="rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)] p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="font-sans tabular-nums text-xs text-[var(--pos-text-muted)]">{proposalKindLabel(messages, proposal.kind)}</div>
              <h3 className="font-sans text-sm font-bold text-[var(--pos-text-primary)]">{proposal.action || proposal.outbox_event_type}</h3>
            </div>
            <PosInlineStatusBadge variant="neutral">
              {proposalStatusLabel(messages, proposal.status)}
            </PosInlineStatusBadge>
          </div>
          <div className="font-sans tabular-nums text-xs text-[var(--pos-text-muted)]">
            {formatDateTime(messages, locale, proposal.created_at)}
          </div>
        </article>
      ))}
    </div>
  );
}
