import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, XCircle } from 'lucide-react';

import { useAuth } from '../../features/auth/useAuth';
import { useCash } from '../../features/cash/useCash';
import { useExchange } from '../../features/exchange/useExchange';
import { useReference } from '../../features/reference/useReference';
import { createApiClient } from '../../shared/api/client';
import type { BackendFinancialOperation } from '../../shared/api/schemas';
import { intlLocale } from '../../shared/dateTime';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { formatMoneyMinor } from '../../shared/money';
import { PosButton, PosInlineStatusBadge, PosSelectableChip } from '../../shared/ui';
import { controlQuery, managerBusinessDate, type ManagerControlPeriod, type ManagerControlType } from './managerLayoutModel';

const PAGE_SIZE = 50;
const types: ManagerControlType[] = ['all', 'refund', 'cancellation'];

/**
 * «Отчёты → Контроль» управляющего (design the original product change §2.7): журнал возвратов и отмен
 * `GET /financial-operations` с фильтрами периода и типа. Удаления, ПОВТОР, скидки, кассовые
 * движения и билеты в журнал не входят до the original product change; имена сотрудников backend не отдаёт.
 */
export function ManagerControlJournal() {
  const { t, locale } = useI18n();
  const { authSnapshot } = useAuth();
  const { cashSessionCloseSummary } = useCash();
  const { currencySettings } = useReference();
  const { subscribeInvalidation } = useExchange();
  const api = useMemo(() => createApiClient(() => authSnapshot), [authSnapshot]);
  const openSummary = cashSessionCloseSummary?.status === 'open' ? cashSessionCloseSummary : null;
  const businessDate = managerBusinessDate(openSummary?.business_date_local);
  const cashShiftId = openSummary?.cashier_shift_id || null;
  const [period, setPeriod] = useState<ManagerControlPeriod>('today');
  const [type, setType] = useState<ManagerControlType>('all');
  const effectivePeriod = period === 'cash_shift' && !cashShiftId ? 'today' : period;
  const query = useMemo(() => controlQuery(effectivePeriod, type, businessDate, cashShiftId), [businessDate, cashShiftId, effectivePeriod, type]);
  const [rows, setRows] = useState<BackendFinancialOperation[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [hasMore, setHasMore] = useState(false);
  const epoch = useRef(0);

  // Смена фильтра сбрасывает список; поздний ответ прежнего фильтра не подменяет новый.
  const load = useCallback((offset: number) => {
    const current = offset === 0 ? ++epoch.current : epoch.current;
    setState('loading');
    api.listFinancialOperations(query, PAGE_SIZE, offset).then((page) => {
      if (epoch.current !== current) return;
      setRows((previous) => (offset === 0 ? page : [...previous, ...page]));
      setHasMore(page.length === PAGE_SIZE);
      setState('ready');
    }).catch(() => { if (epoch.current === current) setState('error'); });
  }, [api, query]);

  useEffect(() => {
    setRows([]);
    load(0);
    return subscribeInvalidation(['orders', 'cash_session', 'all'], () => load(0));
  }, [load, subscribeInvalidation]);

  const periods: Array<[ManagerControlPeriod, string]> = [
    ['today', t('manager.control.today')],
    ...(cashShiftId ? [['cash_shift', t('manager.control.cashShift')] as [ManagerControlPeriod, string]] : []),
    ['yesterday', t('manager.control.yesterday')],
  ];
  const typeLabel: Record<ManagerControlType, string> = { all: t('manager.control.all'), refund: t('manager.control.refund'), cancellation: t('manager.control.cancellation') };
  const time = (iso: string) => new Date(iso).toLocaleTimeString(intlLocale(locale), { hour: '2-digit', minute: '2-digit' });
  const date = (businessDate: string) => new Date(`${businessDate}T00:00:00`).toLocaleDateString(intlLocale(locale), { day: 'numeric', month: 'short' });
  const money = (operation: BackendFinancialOperation) => {
    const settings = operation.currency === currencySettings.code ? currencySettings : { ...currencySettings, code: operation.currency, symbol: operation.currency };
    return `−${formatMoneyMinor(Math.abs(operation.amount), settings)}`;
  };

  return (
    <div id="manager-control" className="flex-1 min-w-0 overflow-y-auto pos-scrollarea-y pos-scrollbar-thin p-3 sm:p-4">
      <div className="mx-auto max-w-[1400px] space-y-3">
        <div role="group" aria-label={t('manager.control.period')} className="flex gap-2 overflow-x-auto pos-scrollbar-thin">
          {periods.map(([id, label]) => (
            <PosSelectableChip key={id} id={`manager-control-period-${id}`} active={effectivePeriod === id} aria-pressed={effectivePeriod === id} onClick={() => setPeriod(id)} className="h-12 px-4 shrink-0">{label}</PosSelectableChip>
          ))}
        </div>
        <div role="group" aria-label={t('manager.control.type')} className="flex gap-2 overflow-x-auto pos-scrollbar-thin">
          {types.map((id) => (
            <PosSelectableChip key={id} id={`manager-control-type-${id}`} active={type === id} aria-pressed={type === id} onClick={() => setType(id)} className="h-12 px-4 shrink-0">{typeLabel[id]}</PosSelectableChip>
          ))}
        </div>
        {state === 'error' && <p role="alert" className="text-sm text-[var(--pos-status-danger)]">{t('manager.control.error')}</p>}
        {state === 'loading' && rows.length === 0 && <p role="status" className="text-sm text-[var(--pos-text-muted)]">{t('common.loading')}</p>}
        {state === 'ready' && rows.length === 0 && <p id="manager-control-empty" className="text-sm text-[var(--pos-text-muted)]">{t('manager.control.empty')}</p>}
        {rows.length > 0 && (
          <ul id="manager-control-list" className="overflow-hidden rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)] divide-y divide-[var(--pos-border)]">
            {rows.map((operation) => {
              const refund = operation.operation_type === 'refund';
              return (
                <li key={operation.id} data-control-row={operation.operation_type} className="flex items-start gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <PosInlineStatusBadge variant={refund ? 'danger' : 'warning'}>
                      <span className="inline-flex items-center gap-1">{refund ? <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> : <XCircle className="h-3.5 w-3.5" aria-hidden="true" />}{refund ? t('manager.control.refundRow') : t('manager.control.cancellationRow')}</span>
                    </PosInlineStatusBadge>
                    <div className="font-semibold break-words">{operation.operation_kind === 'full' ? t('activity.financialOperationFull') : t('activity.financialOperationPartial')} · {date(operation.business_date_local)}</div>
                    {operation.reason && <div className="text-sm text-[var(--pos-text-secondary)] break-words">{t('manager.control.reason', { reason: operation.reason })}</div>}
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-sm tabular-nums text-[var(--pos-text-muted)]">{time(operation.created_at)}</div>
                    <div className="font-semibold tabular-nums">{money(operation)}</div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {hasMore && state === 'ready' && <PosButton id="manager-control-more" variant="secondary" onClick={() => load(rows.length)}>{t('manager.control.more')}</PosButton>}
      </div>
    </div>
  );
}
