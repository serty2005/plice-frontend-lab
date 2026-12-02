import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../features/auth/useAuth';
import { useReference } from '../../features/reference/useReference';
import { createApiClient } from '../../shared/api/client';
import type { SettlementReport } from '../../shared/api/settlementReportSchema';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { formatMoneyMinor } from '../../shared/money';
import { paymentMethodDisplayName } from '../../shared/paymentMethods';
import { PosButton } from '../../shared/ui';

const fieldClass = 'min-h-12 min-w-0 w-full rounded-md border border-[var(--pos-border)] bg-[var(--pos-bg)] px-3 text-sm';
const localToday = () => new Intl.DateTimeFormat('en-CA').format(new Date());

/** Продажа и её погашение показаны отдельно. При смене периода прежние суммы
 * скрываются до ответа; поздний ответ старого запроса не подменяет новый. */
export function SettlementReportPanel() {
  const { authSnapshot, currentOperator } = useAuth();
  const { currencySettings } = useReference();
  const { t, locale, messages } = useI18n();
  const api = useMemo(() => createApiClient(() => authSnapshot), [authSnapshot]);
  const allowed = currentOperator?.permissions?.includes('pos.order.view') ?? false;
  const [from, setFrom] = useState(localToday);
  const [to, setTo] = useState(localToday);
  const [refresh, setRefresh] = useState(0);
  const [data, setData] = useState<SettlementReport | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const validRange = from !== '' && to !== '' && from <= to && Date.parse(to) - Date.parse(from) <= 365 * 86400000;
  useEffect(() => {
    let active = true;
    setData(null);
    if (!allowed || !validRange) return () => { active = false; };
    setState('loading');
    api.getSettlementReport(from, to).then((result) => {
      if (active) { setData(result); setState('ready'); }
    }).catch(() => { if (active) setState('error'); });
    return () => { active = false; };
  }, [api, allowed, from, to, refresh, validRange]);
  if (!allowed) return null;
  const money = (value: number, currency: string) => formatMoneyMinor(value, currency === currencySettings.code ? currencySettings : {
    code: currency, symbol: currency, locale, minorUnitDigits: new Intl.NumberFormat(locale, { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2,
  });
  return <section className="rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)] p-4 sm:p-5 space-y-4" aria-label={t('reports.settlements.title')}>
    <h3 className="text-base font-semibold">{t('reports.settlements.title')}</h3>
    <p className="text-sm text-[var(--pos-text-secondary)]">{t('reports.settlements.description')}</p>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-end">
      <label className="grid gap-1 text-sm">{t('reports.settlements.from')}<input type="date" className={fieldClass} value={from} onChange={e => setFrom(e.target.value)} /></label>
      <label className="grid gap-1 text-sm">{t('reports.settlements.to')}<input type="date" className={fieldClass} value={to} onChange={e => setTo(e.target.value)} /></label>
      <PosButton disabled={!validRange || state === 'loading'} onClick={() => setRefresh(v => v + 1)}>{t('reports.settlements.refresh')}</PosButton>
    </div>
    {!validRange ? <p role="alert">{t('reports.settlements.invalidRange')}</p> : state === 'loading' ? <p role="status">{t('reports.settlements.loading')}</p> : state === 'error' ? <p role="alert">{t('reports.settlements.error')}</p> : data ? <>
      <div className="flex flex-wrap gap-6">{data.sales.map(sale => <div key={sale.currency}><p className="text-sm text-[var(--pos-text-secondary)]">{t('reports.settlements.sales')} · {t('reports.settlements.checks')}: {sale.check_count}</p><p className="text-lg font-semibold">{money(sale.gross_minor, sale.currency)}</p></div>)}</div>
      <p className="text-sm">{t('reports.settlements.pending')}: <strong>{data.pending_compensations_count}</strong></p>
      {data.settlements.length === 0 ? <p className="text-sm text-[var(--pos-text-secondary)]">{t('reports.settlements.empty')}</p> : <div className="grid gap-3 xl:grid-cols-2">{data.settlements.map(row => <article key={`${row.settlement_scope}/${row.method}/${row.currency}`} className="rounded-md border border-[var(--pos-border)] p-4">
        <h4 className="font-semibold">{t(`reports.settlements.${row.settlement_scope}`)} · {paymentMethodDisplayName(messages, row.method)}</h4>
        <p className="mt-1 text-xs text-[var(--pos-text-muted)]">{t('reports.settlements.currency')}: {row.currency}</p>
        <dl className="mt-3 grid grid-cols-1 min-[420px]:grid-cols-2 gap-3">{(['captured','refunded','voided','net'] as const).map(key => <div key={key}>
          <dt className="text-xs text-[var(--pos-text-muted)]">{t(`reports.settlements.${key}`)}</dt><dd className="mt-1 tabular-nums font-semibold">{money(row[`${key}_minor`], row.currency)}</dd>
        </div>)}</dl>
      </article>)}</div>}
    </> : null}
  </section>;
}
