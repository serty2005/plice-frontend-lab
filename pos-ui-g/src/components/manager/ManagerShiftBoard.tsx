import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Activity, AlertTriangle, Banknote, BarChart3, CheckCircle2, Cloud, Flame, Inbox, LayoutGrid, Printer, RefreshCw, Tag, Truck } from 'lucide-react';

import { canUsePermission } from '../../context/featureProviderHelpers';
import { useInfoCenter } from '../../context/InfoCenterContext';
import { useAuth } from '../../features/auth/useAuth';
import { useCash } from '../../features/cash/useCash';
import { useCheckout } from '../../features/checkout/useCheckout';
import { useExchange } from '../../features/exchange/useExchange';
import { useReference } from '../../features/reference/useReference';
import { useTopology } from '../../features/topology/useTopology';
import { createApiClient } from '../../shared/api/client';
import type { WorklistItem, WorklistPage } from '../../shared/api/deliverySchemas';
import type { BackendPrintJob } from '../../shared/api/schemas';
import type { SettlementReport } from '../../shared/api/settlementReportSchema';
import { intlLocale } from '../../shared/dateTime';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { formatMoneyMinor, type CurrencySettings } from '../../shared/money';
import { paymentMethodDisplayName } from '../../shared/paymentMethods';
import { PosButton } from '../../shared/ui';
import { permissions } from '../../types';
import { kitchenBoard, queueCounters, serverClockOffsetMs } from '../kitchen/kitchenLayoutModel';
import { useKitchenOrderQueue } from '../kitchen/useKitchenOrderQueue';
import {
  averageCheckMinor,
  managerBusinessDate,
  managerDecisions,
  managerShiftTiles,
  managerSyncState,
  paymentShares,
  type ManagerDecision,
  type ManagerShiftTile,
  type ManagerSyncState,
} from './managerLayoutModel';

export interface DeliveryTargetRef {
  kind: 'intake' | 'fulfillment';
  id: string;
  orderId: string;
}

interface ManagerShiftBoardProps {
  /** Плитка «Зал» → «Касса». */
  onOpenSale: () => void;
  /** Плитка кассы → «Деньги → Кассовая смена». */
  onOpenCashShift: () => void;
  /** Плитка Cloud → текущая сводка синхронизации шапки. */
  onOpenSync: () => void;
  /** Плитка кухни → KDS из «Ещё» (решение владельца 25.10.2026). */
  onOpenKitchen: () => void;
  /** Плитка и решение доставки → очередь доставки из «Ещё», при решении — с карточкой заказа. */
  onOpenDelivery: (target?: DeliveryTargetRef) => void;
  /** «Сверить с терминалом» → заказ с текущей сверкой оплаты в «Кассе». */
  onOpenPaymentRecovery: (orderId: string) => void;
}

type Load<T> = { state: 'idle' | 'loading' | 'ready' | 'error'; data: T | null };

const idle = { state: 'idle', data: null } as const;
const sectionTitle = 'flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[var(--pos-text-muted)]';
const panel = 'rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)]';

/**
 * Читает источник по праву и перечитывает его по SSE scope и при смене `key` (параметров
 * запроса). Без права запрос не отправляется; ошибка чтения прячет значение, но не меняет
 * остальные плитки.
 */
function useSource<T>(enabled: boolean, key: string, read: () => Promise<T>, scopes: Parameters<ReturnType<typeof useExchange>['subscribeInvalidation']>[0]): Load<T> & { reload: () => void } {
  const { subscribeInvalidation } = useExchange();
  const [value, setValue] = useState<Load<T>>(idle);
  const readRef = useRef(read);
  readRef.current = read;
  const epoch = useRef(0);
  const reload = useCallback(() => {
    if (!enabled) return;
    const current = ++epoch.current;
    setValue((previous) => ({ state: previous.data === null ? 'loading' : previous.state, data: previous.data }));
    readRef.current()
      .then((data) => { if (epoch.current === current) setValue({ state: 'ready', data }); })
      .catch(() => { if (epoch.current === current) setValue({ state: 'error', data: null }); });
  }, [enabled]);
  useEffect(() => {
    if (!enabled) {
      epoch.current += 1;
      setValue(idle);
      return undefined;
    }
    reload();
    const unsubscribe = subscribeInvalidation(scopes, reload);
    return () => {
      epoch.current += 1;
      unsubscribe();
    };
    // scopes — константы вызывающего кода; key перезапускает чтение с новыми параметрами.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, key, reload, subscribeInvalidation]);
  return { ...value, reload };
}

/** Часы терминала с шагом в полминуты: для «просрочено» хватает этой точности. */
function useMinuteClock() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

/**
 * Вкладка «Смена» управляющего (design the original product change §2.7): «Требует решения», «Прямо сейчас»
 * и «День в цифрах» из существующих маршрутов Edge. Каждая плитка гейтится своим правом и
 * лицензией; блоки без backend (отмена пречека по запросу, гости, выручка по часам, кто на
 * смене, брони, вход на событие) не показываются.
 */
export function ManagerShiftBoard({ onOpenSale, onOpenCashShift, onOpenSync, onOpenKitchen, onOpenDelivery, onOpenPaymentRecovery }: ManagerShiftBoardProps) {
  const { t, locale, messages } = useI18n();
  const { authSnapshot, currentOperator, entitlements, entitlementsReady } = useAuth();
  const { cashSession, cashSessionCloseSummary, refreshCashSessionCloseSummary } = useCash();
  const { paymentRecovery } = useCheckout();
  const { syncDetails } = useExchange();
  const { tables } = useTopology();
  const { currencySettings } = useReference();
  const { pushNotification } = useInfoCenter();
  const api = useMemo(() => createApiClient(() => authSnapshot), [authSnapshot]);
  const granted = useMemo(() => currentOperator?.permissions ?? [], [currentOperator?.permissions]);
  const tiles = managerShiftTiles(granted, entitlementsReady ? entitlements : {});
  const canPrintStatus = canUsePermission(granted, permissions.PRINT_STATUS);
  const canPrintRetry = canUsePermission(granted, permissions.PRINT_RETRY);
  const canDelivery = tiles.includes('delivery');
  // «День в цифрах» — сводка смены (the original product change): отдельное право поверх чтения settlement report.
  // Это UX-гейт: backend отдаёт отчёт по pos.order.view, проверку агрегата смены добавляет the original product change.
  const canDay = canUsePermission(granted, permissions.ORDER_VIEW) && canUsePermission(granted, permissions.SHIFT_SUMMARY_VIEW);
  const now = useMinuteClock();

  const businessDate = managerBusinessDate(cashSessionCloseSummary?.status === 'open' ? cashSessionCloseSummary.business_date_local : null);
  const kitchenQueue = useKitchenOrderQueue(tiles.includes('kitchen'));
  const printJobs = useSource<BackendPrintJob[]>(canPrintStatus, '', () => api.listPrintJobs({ status: 'failed', limit: 10 }), ['print', 'all']);
  const delivery = useSource<WorklistPage>(canDelivery, '', () => api.getDeliveryWorklist({ limit: 50 }), ['delivery', 'all']);
  const day = useSource<SettlementReport>(canDay, businessDate, () => api.getSettlementReport(businessDate, businessDate), ['orders', 'cash_session', 'all']);

  // Сводка кассы читается провайдером после оплат и движений ящика; здесь — только если её ещё нет.
  const summaryRequested = useRef(false);
  useEffect(() => {
    if (!tiles.includes('cash') || !cashSession || cashSessionCloseSummary || summaryRequested.current) return;
    summaryRequested.current = true;
    void refreshCashSessionCloseSummary().catch(() => undefined);
  }, [cashSession, cashSessionCloseSummary, refreshCashSessionCloseSummary, tiles]);

  const [retrying, setRetrying] = useState('');
  const retryPrint = async (job: BackendPrintJob) => {
    setRetrying(job.id);
    try {
      await api.retryPrintJob(job.id);
      pushNotification({ id: `manager-print-retry-${job.id}`, level: 'success', scope: 'shell', page: 'shift', title: t('manager.shift.printAction'), message: t('manager.shift.printRetried'), source: 'settings.print' });
    } catch {
      pushNotification({ id: `manager-print-retry-failed-${job.id}`, level: 'danger', scope: 'shell', page: 'shift', title: t('manager.shift.printAction'), message: t('manager.shift.printRetryFailed'), source: 'settings.print', errorCode: 'PRINT_JOB_RETRY_FAILED' });
    } finally {
      setRetrying('');
      printJobs.reload();
    }
  };

  const decisions = managerDecisions({ paymentRecovery, deliveryItems: canDelivery ? delivery.data?.items ?? [] : [], failedPrintJobs: printJobs.data ?? [] });
  const money = (minor: number) => formatMoneyMinor(minor, currencySettings);
  const time = (iso: string) => new Date(iso).toLocaleTimeString(intlLocale(locale), { hour: '2-digit', minute: '2-digit' });
  const documentLabel = (job: BackendPrintJob) => (messages.settings.print.documentTypes as Record<string, string>)[job.document_type] ?? job.document_type;
  const deliveryNumber = (item: WorklistItem) => item.number.display || item.number.short || item.number.external_ref || '';

  const renderDecision = (decision: ManagerDecision) => {
    const common = 'flex gap-3 p-4';
    if (decision.kind === 'payment') {
      return (
        <article key={decision.key} data-manager-decision="payment" className={`${panel} ${common}`}>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-[var(--pos-danger-soft)] text-[var(--pos-status-danger)]"><AlertTriangle className="h-5 w-5" aria-hidden="true" /></span>
          <div className="min-w-0 flex-1 space-y-2">
            <h3 className="font-semibold">{t('manager.shift.paymentTitle')}</h3>
            <p className="text-sm text-[var(--pos-text-secondary)]">{t('manager.shift.paymentBody')}</p>
            <PosButton id="manager-decision-payment" variant="primary" size="sm" className="min-h-11" icon={<RefreshCw className="h-4 w-4" />} onClick={() => onOpenPaymentRecovery(decision.orderId)}>{t('manager.shift.paymentAction')}</PosButton>
          </div>
        </article>
      );
    }
    if (decision.kind === 'delivery_price') {
      const { item } = decision;
      return (
        <article key={decision.key} data-manager-decision="delivery_price" className={`${panel} ${common}`}>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-[var(--pos-info-soft)] text-[var(--pos-status-info)]"><Tag className="h-5 w-5" aria-hidden="true" /></span>
          <div className="min-w-0 flex-1 space-y-2">
            <h3 className="font-semibold break-words">{t('manager.shift.priceTitle', { number: deliveryNumber(item) })}</h3>
            <p className="text-sm text-[var(--pos-text-secondary)]">{t('manager.shift.priceBody')}</p>
            <PosButton variant="primary" size="sm" className="min-h-11" data-delivery-target={item.id} onClick={() => onOpenDelivery({ kind: item.kind, id: item.id, orderId: item.order_id ?? '' })}>{t('manager.shift.priceAction')}</PosButton>
          </div>
        </article>
      );
    }
    const { job } = decision;
    return (
      <article key={decision.key} data-manager-decision="print" className={`${panel} ${common}`}>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-[var(--pos-danger-soft)] text-[var(--pos-status-danger)]"><Printer className="h-5 w-5" aria-hidden="true" /></span>
        <div className="min-w-0 flex-1 space-y-2">
          <h3 className="font-semibold break-words">{t('manager.shift.printTitle', { document: documentLabel(job) })}</h3>
          <p className="text-sm text-[var(--pos-text-secondary)]">{t('manager.shift.printBody', { attempts: job.attempts, max: job.max_attempts })} · {time(job.updated_at)}</p>
          {canPrintRetry && <PosButton variant="primary" size="sm" className="min-h-11" data-print-retry={job.id} disabled={retrying === job.id} icon={<RefreshCw className="h-4 w-4" />} onClick={() => void retryPrint(job)}>{t('manager.shift.printAction')}</PosButton>}
        </div>
      </article>
    );
  };

  const tileContent = (tile: ManagerShiftTile): { icon: typeof Banknote; title: string; value: string; foot: string; tone?: 'danger' | 'success'; onClick?: () => void } => {
    switch (tile) {
      case 'cash': {
        const summary = cashSession && cashSessionCloseSummary?.cash_session_id === cashSession.id ? cashSessionCloseSummary : null;
        return {
          icon: Banknote,
          title: t('manager.shift.cashTitle'),
          value: summary ? money(summary.expected_cash_amount) : '—',
          foot: cashSession ? t('manager.shift.cashSince', { time: time(cashSession.openedAt) }) : t('manager.shift.cashClosed'),
          onClick: onOpenCashShift,
        };
      }
      case 'floor': {
        const visible = tables.filter((table) => !table.isDefault);
        return { icon: LayoutGrid, title: t('manager.shift.floorTitle'), value: `${visible.filter((table) => table.status === 'occupied').length} / ${visible.length}`, foot: t('manager.shift.floorFoot'), onClick: onOpenSale };
      }
      case 'kitchen': {
        const board = kitchenBoard(kitchenQueue.orders, null);
        const late = queueCounters(board.queueCards, now - serverClockOffsetMs(kitchenQueue.orders, kitchenQueue.receivedAt)).lateCards;
        return {
          icon: Flame,
          title: t('manager.shift.kitchenTitle'),
          value: kitchenQueue.loading && kitchenQueue.orders.length === 0 ? '—' : String(board.queueCards.length),
          foot: late ? t('manager.shift.kitchenLate', { count: late }) : t('manager.shift.kitchenOnTime'),
          tone: late ? 'danger' : undefined,
          onClick: onOpenKitchen,
        };
      }
      case 'delivery': {
        const counters = delivery.data?.counters;
        const problems = counters?.by_state.problem ?? 0;
        return {
          icon: Truck,
          title: t('manager.shift.deliveryTitle'),
          value: counters ? String(counters.active) : '—',
          foot: problems ? t('manager.shift.deliveryProblems', { count: problems }) : t('manager.shift.deliveryActive'),
          tone: problems ? 'danger' : undefined,
          onClick: () => onOpenDelivery(),
        };
      }
      default: {
        const state: ManagerSyncState = managerSyncState(syncDetails);
        const label: Record<ManagerSyncState, string> = {
          healthy: t('manager.shift.syncHealthy'), problems: t('manager.shift.syncProblems'), offline: t('manager.shift.syncOffline'),
          update_required: t('manager.shift.syncUpdate'), unknown: t('manager.shift.syncUnknown'),
        };
        return {
          icon: Cloud,
          title: t('manager.shift.syncTitle'),
          value: label[state],
          foot: syncDetails ? t('manager.shift.syncQueue', { count: syncDetails.pending + syncDetails.processing }) : '',
          tone: state === 'healthy' ? 'success' : state === 'unknown' ? undefined : 'danger',
          onClick: onOpenSync,
        };
      }
    }
  };

  const renderTile = (tile: ManagerShiftTile) => {
    const content = tileContent(tile);
    const Icon = content.icon;
    const toneClass = content.tone === 'danger' ? 'text-[var(--pos-status-danger)]' : content.tone === 'success' ? 'text-[var(--pos-status-success)]' : 'text-[var(--pos-text-muted)]';
    return (
      <button
        key={tile}
        id={`manager-tile-${tile}`}
        type="button"
        onClick={content.onClick}
        className={`${panel} min-h-[112px] min-w-0 p-4 text-left flex flex-col gap-1 outline-none hover:border-[var(--pos-border-strong)] focus-visible:ring-2 focus-visible:ring-[var(--pos-focus-ring)]`}
      >
        <span className="flex items-center gap-2 text-sm text-[var(--pos-text-secondary)]"><Icon className="h-4 w-4 shrink-0" aria-hidden="true" />{content.title}</span>
        <span className={`text-2xl font-bold tabular-nums break-words ${tile === 'sync' ? `text-lg ${toneClass}` : ''}`}>{content.value}</span>
        {content.foot && <span className={`text-sm ${tile === 'sync' ? 'text-[var(--pos-text-muted)]' : toneClass}`}>{content.foot}</span>}
      </button>
    );
  };

  const renderDay = () => {
    if (!canDay) return null;
    const report = day.data;
    const sale = report?.sales.find((row) => row.currency === currencySettings.code) ?? report?.sales[0];
    const currency: CurrencySettings = sale && sale.currency !== currencySettings.code
      ? { code: sale.currency, symbol: sale.currency, locale, minorUnitDigits: currencySettings.minorUnitDigits }
      : currencySettings;
    const average = sale ? averageCheckMinor(sale.gross_minor, sale.check_count) : null;
    const shares = report && sale ? paymentShares(report, sale.currency) : [];
    const stat = (id: string, label: string, value: string) => (
      <div key={id} id={`manager-day-${id}`} className={`${panel} min-w-0 p-4`}>
        <div className="text-sm text-[var(--pos-text-secondary)]">{label}</div>
        <div className="mt-1 text-2xl font-bold tabular-nums break-words">{value}</div>
      </div>
    );
    return (
      <section id="manager-day" aria-labelledby="manager-day-title" className="space-y-3">
        <h2 id="manager-day-title" className={sectionTitle}><BarChart3 className="h-4 w-4" aria-hidden="true" />{t('manager.shift.day')}</h2>
        {day.state === 'error' ? <p role="alert" className="text-sm text-[var(--pos-status-danger)]">{t('manager.shift.dayError')}</p>
          : !report ? <p role="status" className="text-sm text-[var(--pos-text-muted)]">{t('common.loading')}</p>
            : !sale ? <p className="text-sm text-[var(--pos-text-muted)]">{t('manager.shift.dayEmpty')}</p>
              : <>
                <div className="grid grid-cols-1 min-[420px]:grid-cols-2 min-[900px]:grid-cols-3 gap-3">
                  {stat('revenue', t('manager.shift.revenue'), formatMoneyMinor(sale.gross_minor, currency))}
                  {stat('checks', t('manager.shift.checks'), String(sale.check_count))}
                  {average !== null && stat('average', t('manager.shift.average'), formatMoneyMinor(average, currency))}
                </div>
                {shares.length > 0 && (
                  <div id="manager-day-methods" className={`${panel} p-4 space-y-3`}>
                    <h3 className="font-semibold">{t('manager.shift.methods')}</h3>
                    <ul className="space-y-2">
                      {shares.map((share) => (
                        <li key={share.key} className="space-y-1">
                          <div className="flex items-baseline justify-between gap-3 text-sm">
                            <span className="min-w-0 break-words">{paymentMethodDisplayName(messages, share.method)}{share.scope === 'external' ? ` · ${t('reports.settlements.external')}` : ''}</span>
                            <span className="shrink-0 tabular-nums font-semibold">{formatMoneyMinor(share.netMinor, currency)}</span>
                          </div>
                          <div className="h-2 rounded-full bg-[var(--pos-surface-raised)]" aria-hidden="true">
                            <div className="h-2 rounded-full bg-[var(--pos-action-primary)]" style={{ width: `${Math.max(share.share * 100, 2)}%` }} />
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>}
        <p className="text-sm text-[var(--pos-text-muted)]">{t('manager.shift.cloudNote')}</p>
      </section>
    );
  };

  return (
    <div id="manager-shift" className="flex-1 min-w-0 overflow-y-auto pos-scrollarea-y pos-scrollbar-thin p-3 sm:p-4">
      <div className="mx-auto max-w-[1400px] space-y-6">
        <div className="grid gap-6 min-[900px]:grid-cols-2 items-start">
          <section aria-labelledby="manager-decisions-title" className="space-y-3 min-w-0">
            <h2 id="manager-decisions-title" className={sectionTitle}>
              <Inbox className="h-4 w-4" aria-hidden="true" />{t('manager.shift.decisions')}
              {decisions.length > 0 && <span id="manager-decisions-count" className="rounded-full bg-[var(--pos-danger-soft)] px-2 py-0.5 text-[var(--pos-status-danger)] tabular-nums">{decisions.length}</span>}
            </h2>
            {decisions.length === 0
              ? <div id="manager-decisions-calm" className={`${panel} flex items-center gap-2 p-4 text-sm`}><CheckCircle2 className="h-5 w-5 text-[var(--pos-status-success)]" aria-hidden="true" />{t('manager.shift.calm')}</div>
              : <div className="space-y-3">{decisions.map(renderDecision)}</div>}
          </section>
          {tiles.length > 0 && (
            <section aria-labelledby="manager-now-title" className="space-y-3 min-w-0">
              <h2 id="manager-now-title" className={sectionTitle}><Activity className="h-4 w-4" aria-hidden="true" />{t('manager.shift.now')}</h2>
              <div className="grid grid-cols-2 min-[600px]:grid-cols-3 min-[900px]:grid-cols-2 min-[1200px]:grid-cols-3 gap-3">{tiles.map(renderTile)}</div>
            </section>
          )}
        </div>
        {renderDay()}
      </div>
    </div>
  );
}
