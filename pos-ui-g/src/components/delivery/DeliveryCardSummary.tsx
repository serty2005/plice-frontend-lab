import type React from 'react';
import { ChevronLeft, Phone, RefreshCw } from 'lucide-react';

import type { DeliveryAlertSettings, WorklistItem } from '../../shared/api/deliverySchemas';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { PosBanner, PosButton, PosInlineStatusBadge } from '../../shared/ui';
import { paymentVariant } from './DeliveryQueue';
import { evaluateSignal } from './worklistLogic';

export type CardAction = {
  id: string;
  label: string;
  variant?: 'primary' | 'warning' | 'danger' | 'secondary';
  disabled?: boolean;
  onClick: () => void;
};

type Props = {
  item: WorklistItem;
  composition?: React.ReactNode;
  nowMs: number;
  alerts: DeliveryAlertSettings | null;
  money: (minor: number, currency: string) => string;
  when: (value: string) => string;
  /** Версия открытой карточки отстала от очереди: другой терминал изменил заказ. */
  conflict: boolean;
  onReload: () => void;
  onBack: () => void;
  main: CardAction | null;
  secondary: CardAction[];
  stateLabel: string;
  factKindLabel: (kind: string) => string;
  reasonLabel: (code: string) => string;
};

const sectionClass = 'space-y-1 border-t border-[var(--pos-border)] pt-3';
const captionClass = 'text-xs font-semibold text-[var(--pos-text-secondary)]';

/**
 * DeliveryCardSummary — сводка карточки заказа: номер крупно, внешний номер и источник, состояние и таймер,
 * итог с оплатой, одна главная кнопка и вторичные действия, клиент, состав и последний факт курьера.
 * Компонент ничего не решает о переходах: действия и их доступность приходят от backend-данных родителя.
 */
export function DeliveryCardSummary({ item, nowMs, alerts, money, when, conflict, onReload, onBack, main, secondary, stateLabel, factKindLabel, reasonLabel, composition }: Props) {
  const { t } = useI18n();
  const signal = evaluateSignal(item, nowMs, alerts);
  const number = item.number.short ? `#${item.number.short}` : t('delivery.card.noNumber');
  const phone = item.recipient.phone?.trim();
  return (
    <div className="space-y-4 text-sm">
      <div className="lg:hidden"><PosButton variant="ghost" icon={<ChevronLeft size={18} />} onClick={onBack}>{t('common.back')}</PosButton></div>
      {conflict && (
        <PosBanner type="warning" message={t('delivery.card.conflict')} action={<PosButton size="sm" icon={<RefreshCw size={16} />} onClick={onReload}>{t('delivery.card.conflictReload')}</PosButton>} />
      )}
      <header className="space-y-1">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 className="text-3xl font-bold tabular-nums" aria-label={t('delivery.card.numberLabel')}>{number}</h2>
          <PosInlineStatusBadge variant="neutral">{item.mode === 'delivery' ? t('delivery.deliveryMode') : t('delivery.pickupMode')}</PosInlineStatusBadge>
          <PosInlineStatusBadge variant={signal.tone === 'danger' ? 'danger' : signal.tone === 'warn' ? 'warning' : signal.tone === 'ok' ? 'success' : signal.tone === 'info' ? 'info' : 'neutral'}>{stateLabel}</PosInlineStatusBadge>
        </div>
        {item.number.external_ref && (
          <p className="text-[var(--pos-text-muted)]">{t('delivery.card.externalNumber', { ref: item.number.external_ref })}{item.number.source_name ? ` · ${item.number.source_name}` : ''}</p>
        )}
        {!item.number.external_ref && item.number.source_name && <p className="text-[var(--pos-text-muted)]">{t('delivery.card.source', { source: item.number.source_name })}</p>}
        <p className="font-semibold">{t('delivery.card.promised', { time: when(item.ready_at) })} · <span>{t(`delivery.signal.${signal.key}`, { minutes: signal.minutes ?? 0 })}</span></p>
        {item.totals && (
          <p className="flex flex-wrap items-center gap-2 tabular-nums">
            <span className="text-lg font-semibold">{money(item.totals.total_minor, item.totals.currency)}</span>
            {item.totals.payment_state && <PosInlineStatusBadge variant={paymentVariant[item.totals.payment_state]}>{t(`delivery.card.paymentStates.${item.totals.payment_state}`)}</PosInlineStatusBadge>}
            {item.totals.paid_minor > 0 && <span className="text-xs text-[var(--pos-text-muted)]">{t('delivery.card.paid', { amount: money(item.totals.paid_minor, item.totals.currency) })}</span>}
            {item.totals.remaining_minor > 0 && item.totals.payment_state && item.totals.payment_state !== 'unpaid' && <span className="text-xs text-[var(--pos-text-muted)]">{t('delivery.card.remaining', { amount: money(item.totals.remaining_minor, item.totals.currency) })}</span>}
          </p>
        )}
      </header>
      {(main || secondary.length > 0) && (
        <div id="delivery-card-actions" className="fixed bottom-0 left-3 right-3 z-10 flex flex-wrap gap-2 rounded-t-[10px] border-t border-[var(--pos-border)] bg-[var(--pos-surface)] p-3 lg:static lg:border-0 lg:bg-transparent lg:p-0">
          {main && <PosButton id="delivery-card-primary" size="lg" variant={main.variant ?? 'primary'} className="w-full lg:w-auto" disabled={main.disabled} onClick={main.onClick}>{main.label}</PosButton>}
          {secondary.map((action) => <PosButton key={action.id} size="sm" variant={action.variant ?? 'secondary'} disabled={action.disabled} onClick={action.onClick}>{action.label}</PosButton>)}
        </div>
      )}
      <section className={sectionClass} aria-label={t('delivery.card.customer')}>
        <h3 className={captionClass}>{t('delivery.card.customer')}</h3>
        {item.recipient.contact_status === 'not_provided' && <p>{t('delivery.card.noGuestData')}</p>}
        {item.recipient.name && <p className="text-base font-semibold">{item.recipient.name}</p>}
        {phone && <a className="inline-flex min-h-12 items-center gap-2 font-semibold text-[var(--pos-action-primary)] underline" href={`tel:${phone.replace(/[^\d+]/g, '')}`}><Phone size={16} aria-hidden="true" />{phone}</a>}
        {item.recipient.address && <p>{t('delivery.card.address')}: {item.recipient.address}</p>}
        {item.recipient.instructions && <p className="text-[var(--pos-text-muted)]">{t('delivery.card.instructions')}: {item.recipient.instructions}</p>}
      </section>
      {composition ?? (
      <section className={sectionClass} aria-label={t('delivery.card.lines')}>
        <h3 className={captionClass}>{t('delivery.card.lines')} · {item.lines.count}</h3>
        {item.lines.preview.length === 0 ? <p className="text-[var(--pos-text-muted)]">{t('delivery.card.noLines')}</p> : (
          <ul className="m-0 list-none space-y-0.5 p-0">
            {item.lines.preview.map((line, index) => <li key={`${line.name}-${index}`}>{line.quantity} × {line.name}</li>)}
            {item.lines.count > item.lines.preview.length && <li className="text-[var(--pos-text-muted)]">{t('delivery.card.moreLines', { count: item.lines.count - item.lines.preview.length })}</li>}
          </ul>
        )}
      </section>
      )}
      {item.courier && (
        <section className={sectionClass} aria-label={t('delivery.card.courier')}>
          <h3 className={captionClass}>{t('delivery.card.courier')}</h3>
          <p>{factKindLabel(item.courier.last_fact_kind)} · {when(item.courier.at)}</p>
        </section>
      )}
      {item.problem && (
        <section className={sectionClass} aria-label={t('delivery.card.problem')}>
          <h3 className="text-xs font-semibold text-[var(--pos-status-danger)]">{t('delivery.card.problem')}</h3>
          {item.problem.reason_code && <p>{t('delivery.history.reason')}: {reasonLabel(item.problem.reason_code)}</p>}
          {item.problem.comment && <p>{item.problem.comment}</p>}
        </section>
      )}
    </div>
  );
}
