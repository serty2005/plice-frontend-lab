import { useEffect, useMemo, useState } from 'react';

import { useAuth } from '../../features/auth/useAuth';
import { useReference } from '../../features/reference/useReference';
import { createApiClient } from '../../shared/api/client';
import type { DeliveryFulfillment } from '../../shared/api/deliverySchemas';
import type { ProviderCommissionState } from '../../shared/api/providerCommissionSchemas';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { formatMoneyMinor } from '../../shared/money';
import { PosButton } from '../../shared/ui';
import { shortNumber } from './deliveryLayoutModel';

const PAGE = 50;

/**
 * Комиссии агрегаторов во вкладке «Расчёты»: тот же `GET /reports/provider-commissions`, что в
 * отчётах (право `pos.order.view`), строкой на исходную заявку. Комиссия по документу и оценка
 * помечены раздельно. Итога за день по источникам backend не отдаёт, клиент деньги не суммирует.
 */
export function DeliveryCommissionTable({ fulfillments }: { fulfillments: DeliveryFulfillment[] }) {
  const { authSnapshot, currentOperator } = useAuth();
  const { currencySettings } = useReference();
  const { t } = useI18n();
  const api = useMemo(() => createApiClient(() => authSnapshot), [authSnapshot]);
  const allowed = currentOperator?.permissions?.includes('pos.order.view') ?? false;
  const [offset, setOffset] = useState(0);
  const [rows, setRows] = useState<ProviderCommissionState[]>([]);
  const [state, setState] = useState<'loading' | 'error' | 'ready'>('loading');
  useEffect(() => {
    let active = true;
    setRows([]); setState('loading');
    if (allowed) api.listProviderCommissions(offset).then((value) => { if (active) { setRows(value); setState('ready'); } })
      .catch(() => { if (active) setState('error'); });
    return () => { active = false; };
  }, [api, allowed, offset]);
  if (!allowed) return null;
  const numbers = new Map(fulfillments.filter((item) => item.delivery_order_id).map((item) => [item.delivery_order_id!, shortNumber(item.number)]));
  const money = (amount: number, currency: string) => currency === currencySettings.code ? formatMoneyMinor(amount, currencySettings)
    : t('delivery.finance.foreignMinor', { amount, currency });
  const cell = 'px-3 py-2.5';
  return (
    <section id="delivery-finance-commissions" aria-labelledby="delivery-finance-commissions-title" className="space-y-2">
      <h2 id="delivery-finance-commissions-title" className="text-xs font-bold uppercase tracking-wide text-[var(--pos-text-muted)]">{t('delivery.layout.finance.commissions')}</h2>
      {state === 'loading' ? <p role="status" className="text-sm text-[var(--pos-text-muted)]">{t('reports.settlements.loading')}</p>
        : state === 'error' ? <p role="alert" className="text-sm text-[var(--pos-status-danger)]">{t('reports.settlements.error')}</p>
          : rows.length === 0 ? <p className="text-sm text-[var(--pos-text-muted)]">{t('delivery.commission.empty')}</p> : (
            <div className="overflow-x-auto rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)]">
              <table className="w-full text-sm tabular-nums">
                <thead className="text-left text-xs uppercase tracking-wide text-[var(--pos-text-muted)]">
                  <tr className="border-b border-[var(--pos-border)]">
                    <th className={cell}>{t('delivery.layout.finance.order')}</th>
                    <th className={`${cell} text-right`}>{t('delivery.layout.finance.guestTotal')}</th>
                    <th className={`${cell} text-right`}>{t('delivery.layout.finance.commission')}</th>
                    <th className={cell}>{t('delivery.layout.finance.basis')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--pos-border)]">
                  {rows.map((row) => (
                    <tr key={row.order_id}>
                      <td className={`${cell} font-semibold`}>{numbers.get(row.delivery_order_id) ?? row.delivery_order_id.slice(0, 8)}</td>
                      <td className={`${cell} text-right`}>{money(row.guest_total_minor, row.currency)}</td>
                      <td className={`${cell} text-right`}>{money(row.confirmation ? row.provider_commission_minor : row.estimated_provider_commission_minor, row.currency)}</td>
                      <td className={cell}>{t(row.confirmation ? 'delivery.layout.finance.document' : 'delivery.layout.finance.estimate')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      {(offset > 0 || rows.length >= PAGE) && (
        <div className="flex gap-2">
          <PosButton size="sm" disabled={offset === 0 || state === 'loading'} onClick={() => setOffset((value) => Math.max(0, value - PAGE))}>{t('delivery.commission.previous')}</PosButton>
          <PosButton size="sm" disabled={state !== 'ready' || rows.length < PAGE} onClick={() => setOffset((value) => value + PAGE)}>{t('delivery.commission.next')}</PosButton>
        </div>
      )}
    </section>
  );
}
