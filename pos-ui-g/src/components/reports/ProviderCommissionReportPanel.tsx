import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../features/auth/useAuth';
import { useReference } from '../../features/reference/useReference';
import { createApiClient } from '../../shared/api/client';
import type { ProviderCommissionState } from '../../shared/api/providerCommissionSchemas';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { formatMoneyMinor } from '../../shared/money';
import { PosButton } from '../../shared/ui';

/** Одна комиссия на исходную заявку; факт и оценка показаны раздельно. */
export function ProviderCommissionReportPanel() {
  const { authSnapshot, currentOperator } = useAuth();
  const { currencySettings } = useReference();
  const { t } = useI18n();
  const api = useMemo(() => createApiClient(() => authSnapshot), [authSnapshot]);
  const allowed = currentOperator?.permissions?.includes('pos.order.view') ?? false;
  const [offset, setOffset] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const [rows, setRows] = useState<ProviderCommissionState[]>([]);
  const [state, setState] = useState<'loading' | 'error' | 'ready'>('loading');
  useEffect(() => {
    let active = true;
    setRows([]); setState('loading');
    if (allowed) api.listProviderCommissions(offset).then(value => { if (active) { setRows(value); setState('ready'); } })
      .catch(() => { if (active) setState('error'); });
    return () => { active = false; };
  }, [api, allowed, offset, refresh]);
  if (!allowed) return null;
  const money = (amount: number, currency: string) => currency === currencySettings.code ? formatMoneyMinor(amount, currencySettings)
    : t('delivery.finance.foreignMinor', { amount, currency });
  return <section className="rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)] p-4 sm:p-5 space-y-4" aria-label={t('delivery.commission.title')}>
    <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-base font-semibold">{t('delivery.commission.title')}</h3><PosButton disabled={state === 'loading'} onClick={() => setRefresh(v => v + 1)}>{t('delivery.commission.refresh')}</PosButton></div>
    <p className="text-sm text-[var(--pos-text-secondary)]">{t('delivery.commission.reportHelp')}</p>
    {state === 'loading' ? <p role="status">{t('reports.settlements.loading')}</p> : state === 'error' ? <p role="alert">{t('reports.settlements.error')}</p> : rows.length === 0 ? <p>{t('delivery.commission.empty')}</p> : <div className="grid gap-3 xl:grid-cols-2">{rows.map(row => <article key={row.order_id} className="min-w-0 rounded-md border border-[var(--pos-border)] p-4 space-y-3">
      <h4 className="break-all text-sm font-semibold">{t('delivery.commission.order')}: {row.delivery_order_id}</h4>
      <dl className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-3">{(['guest_total_minor','estimated_provider_commission_minor','provider_commission_minor','net_after_extraction_minor'] as const).map(key => <div key={key}><dt className="text-xs text-[var(--pos-text-muted)]">{t(`delivery.commission.${key}`)}</dt><dd className="mt-1 tabular-nums font-semibold">{money(row[key],row.currency)}</dd></div>)}</dl>
      <p className="break-words text-sm text-[var(--pos-text-secondary)]">{t('delivery.commission.source')}: {t(row.confirmation ? 'delivery.commission.confirmed' : 'delivery.commission.estimate')}{row.confirmation && <span className="block">{row.confirmation.provider_id} · {row.confirmation.document_reference}</span>}</p>
    </article>)}</div>}
    <div className="flex gap-3"><PosButton variant="secondary" disabled={offset === 0 || state === 'loading'} onClick={() => setOffset(v => Math.max(0,v - 50))}>{t('delivery.commission.previous')}</PosButton><PosButton variant="secondary" disabled={state !== 'ready' || rows.length < 50} onClick={() => setOffset(v => v + 50)}>{t('delivery.commission.next')}</PosButton></div>
  </section>;
}
