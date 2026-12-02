import type React from 'react';
import { useState } from 'react';
import { AlertTriangle, Banknote, Check, ChevronLeft, Copy, Flame, MapPin, MessageSquare, Phone, RefreshCw, ShieldCheck, ShoppingBag, Truck, User, X } from 'lucide-react';

import type { DeliveryAlertSettings, WorklistItem } from '../../shared/api/deliverySchemas';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { PosBanner, PosButton, PosIconButton } from '../../shared/ui';
import type { CardAction } from './DeliveryCardSummary';
import { DeliveryStatePill } from './DeliveryLayoutQueue';
import { promiseCountdown, shortNumber } from './deliveryLayoutModel';

type Props = {
  item: WorklistItem;
  nowMs: number;
  money: (minor: number, currency: string) => string;
  time: (value: string) => string;
  stateLabel: string;
  conflict: boolean;
  onReload: () => void;
  onBack: () => void;
  factKindLabel: (kind: string) => string;
  reasonLabel: (code: string) => string;
  /** Состав заказа: родитель знает, откуда его читать (корзина интеграции или строки заказа). */
  composition?: React.ReactNode;
  /** Цена агрегатора, история, правка деталей — блоки родителя под сводкой карточки. */
  children?: React.ReactNode;
};

const boxClass = 'rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)] p-3 space-y-1.5';
const sectionTitle = 'text-xs font-bold uppercase tracking-wide text-[var(--pos-text-muted)]';

/**
 * DeliveryLayoutCard — карточка заказа раскладки «Доставка» по макету v3: шапка с номером и
 * состоянием, обещанное время с отсчётом и итог с оплатой, проблема, клиент с копированием
 * телефона, состав. Действия рисует родитель в подвале карточки; переходы решает backend.
 */
export function DeliveryLayoutCard({ item, nowMs, money, time, stateLabel, conflict, onReload, onBack, factKindLabel, reasonLabel, composition, children }: Props) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const number = shortNumber(item.number) ?? t('delivery.card.noNumber');
  const countdown = promiseCountdown(item, nowMs);
  const phone = item.recipient.phone?.trim();
  const copyPhone = async () => {
    if (!phone) return;
    try { await navigator.clipboard.writeText(phone); setCopied(true); } catch { setCopied(false); }
  };
  return (
    <>
      <div className="flex items-center gap-2 border-b border-[var(--pos-border)] px-3 py-2 sm:px-4">
        <div className="min-[900px]:hidden"><PosIconButton icon={<ChevronLeft size={20} />} label={t('common.back')} variant="ghost" onClick={onBack} /></div>
        <h2 className="min-w-0 flex-1 truncate text-lg font-bold" aria-label={t('delivery.card.numberLabel')}>
          {t('delivery.layout.orderTitle', { number })}
          {item.number.source_name && <span className="ml-1 text-sm font-normal text-[var(--pos-text-muted)]">· {item.number.source_name}</span>}
        </h2>
        <DeliveryStatePill state={item.state} label={stateLabel} />
      </div>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-3 text-sm sm:p-4">
        {conflict && (
          <PosBanner type="warning" message={t('delivery.card.conflict')} action={<PosButton size="sm" icon={<RefreshCw size={16} />} onClick={onReload}>{t('delivery.card.conflictReload')}</PosButton>} />
        )}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[var(--pos-text-muted)]">{t(item.mode === 'pickup' ? 'delivery.layout.promisedPickup' : 'delivery.layout.promisedDelivery')}</p>
            <p id="delivery-card-promise" className="text-3xl font-bold tabular-nums">{time(item.ready_at)}</p>
            <p className={`text-sm ${countdown.key === 'overdue' ? 'font-semibold text-[var(--pos-status-danger)]' : 'text-[var(--pos-text-muted)]'}`}>
              {countdown.key === 'closed' ? t('delivery.layout.closed') : t(`delivery.layout.${countdown.key === 'in' ? 'dueIn' : 'overdueBy'}`, { minutes: countdown.minutes })}
            </p>
          </div>
          {item.totals && (
            <div className="text-right">
              <p className="text-xs font-semibold text-[var(--pos-text-muted)]">{t('delivery.layout.total')}</p>
              <p className="text-2xl font-bold tabular-nums">{money(item.totals.total_minor, item.totals.currency)}</p>
              {item.totals.payment_state && <p className="text-sm text-[var(--pos-text-muted)]">{t(`delivery.card.paymentStates.${item.totals.payment_state}`)}</p>}
              {item.totals.paid_minor > 0 && item.totals.payment_state !== 'paid' && <p className="text-xs text-[var(--pos-text-muted)]">{t('delivery.card.paid', { amount: money(item.totals.paid_minor, item.totals.currency) })}</p>}
              {item.totals.remaining_minor > 0 && item.totals.payment_state && item.totals.payment_state !== 'unpaid' && <p className="text-xs text-[var(--pos-text-muted)]">{t('delivery.card.remaining', { amount: money(item.totals.remaining_minor, item.totals.currency) })}</p>}
            </div>
          )}
        </div>
        {item.number.external_ref && <p className="text-[var(--pos-text-muted)]">{t('delivery.card.externalNumber', { ref: item.number.external_ref })}</p>}
        {item.problem && (
          <section className="space-y-1 rounded-[10px] border border-[var(--pos-status-danger)] bg-[var(--pos-danger-soft)] p-3" aria-label={t('delivery.card.problem')}>
            <h3 className="flex items-center gap-1.5 font-semibold text-[var(--pos-status-danger)]"><AlertTriangle size={15} aria-hidden="true" />{item.problem.reason_code ? reasonLabel(item.problem.reason_code) : t('delivery.card.problem')}</h3>
            {item.problem.comment && <p>{item.problem.comment}</p>}
            {item.pinned && <p className="text-xs">{t('delivery.layout.pinnedHint')}</p>}
          </section>
        )}
        <section className={boxClass} aria-label={t('delivery.card.customer')}>
          <h3 className="flex items-center gap-1.5 font-semibold"><User size={15} aria-hidden="true" />
            {item.recipient.name || t(item.recipient.contact_status === 'not_provided' ? 'delivery.card.noGuestData' : 'delivery.card.noGuestName')}
          </h3>
          {phone && (
            <div className="flex flex-wrap items-center gap-2">
              <a className="inline-flex min-h-10 items-center gap-2 font-semibold text-[var(--pos-text-primary)]" href={`tel:${phone.replace(/[^\d+]/g, '')}`}><Phone size={15} aria-hidden="true" />{phone}</a>
              <PosButton id="delivery-copy-phone" size="sm" variant="ghost" icon={copied ? <Check size={16} /> : <Copy size={16} />} onClick={() => void copyPhone()}>
                {t(copied ? 'delivery.layout.copied' : 'delivery.layout.copy')}
              </PosButton>
            </div>
          )}
          {item.recipient.address && <p className="flex items-start gap-1.5"><MapPin size={15} className="mt-0.5 shrink-0" aria-hidden="true" />{item.recipient.address}</p>}
          {item.recipient.instructions && <p className="flex items-start gap-1.5 text-[var(--pos-status-warning)]"><MessageSquare size={15} className="mt-0.5 shrink-0" aria-hidden="true" />{item.recipient.instructions}</p>}
        </section>
        {composition ?? (
          <section className="space-y-1" aria-label={t('delivery.card.lines')}>
            <h3 className={sectionTitle}>{t('delivery.card.lines')} · {item.lines.count}</h3>
            {item.lines.preview.length === 0 ? <p className="text-[var(--pos-text-muted)]">{t('delivery.card.noLines')}</p> : (
              <ul className="m-0 list-none divide-y divide-[var(--pos-border)] p-0">
                {item.lines.preview.map((line, index) => <li key={`${line.name}-${index}`} className="py-1.5">{line.quantity} × {line.name}</li>)}
                {item.lines.count > item.lines.preview.length && <li className="py-1.5 text-[var(--pos-text-muted)]">{t('delivery.card.moreLines', { count: item.lines.count - item.lines.preview.length })}</li>}
              </ul>
            )}
          </section>
        )}
        {item.courier && (
          <section className="space-y-1" aria-label={t('delivery.card.courier')}>
            <h3 className={sectionTitle}>{t('delivery.card.courier')}</h3>
            <p>{factKindLabel(item.courier.last_fact_kind)} · {time(item.courier.at)}</p>
          </section>
        )}
        {children}
      </div>
    </>
  );
}

const mainIcons: Record<string, typeof Check> = {
  accept: Check, 'intake-price': ShieldCheck, release: Flame, mark_ready: Check, hand_over: Truck, complete: Check, resolve_problem: Check,
};
const secondaryIcons: Record<string, typeof Check> = { reject: X, cancel: X, report_problem: AlertTriangle, cash: Banknote };

/**
 * DeliveryCardFooter — подвал карточки: одна главная кнопка по состоянию во всю ширину и ряд
 * вторичных действий (отказ, отмена, проблема, оплата в кассе), как в макете v3.
 */
export function DeliveryCardFooter({ main, secondary, pickup }: { main: CardAction | null; secondary: CardAction[]; pickup: boolean }) {
  if (!main && secondary.length === 0) return null;
  const MainIcon = main ? (main.id === 'complete' && pickup ? ShoppingBag : mainIcons[main.id] ?? Check) : Check;
  return (
    <div id="delivery-card-actions" className="space-y-2 border-t border-[var(--pos-border)] bg-[var(--pos-surface)] p-3">
      {main && <PosButton id="delivery-card-primary" size="md" fullWidth variant={main.variant ?? 'primary'} icon={<MainIcon size={20} />} disabled={main.disabled} onClick={main.onClick}>{main.label}</PosButton>}
      {secondary.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {secondary.map((action) => {
            const Icon = secondaryIcons[action.id] ?? Check;
            return (
              <PosButton key={action.id} data-delivery-secondary={action.id} size="sm" className={`min-w-[8rem] flex-1 ${action.variant === 'danger' ? '!border-[var(--pos-status-danger)] !bg-[var(--pos-surface)] !text-[var(--pos-status-danger)]' : ''}`}
                variant="secondary" icon={<Icon size={16} />} disabled={action.disabled} onClick={action.onClick}>{action.label}</PosButton>
            );
          })}
        </div>
      )}
    </div>
  );
}
