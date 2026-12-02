import { useState } from 'react';
import { RefreshCcw } from 'lucide-react';

import { useI18n } from '../../shared/i18n/I18nProvider';
import { PosBanner, PosButton, PosSectionHeader } from '../../shared/ui';
import type { KitchenTicketAction } from '../../shared/api/client';
import { KitchenOrdersTab, type OrdersTab } from './KitchenOrdersTab';
import { useKitchenOrderQueue } from './useKitchenOrderQueue';

/** Экран KDS показывает только очередь и безопасные действия с тикетами. */
export function KitchenOrdersSection() {
  const { t } = useI18n();
  const queue = useKitchenOrderQueue();
  const [ordersTab, setOrdersTab] = useState<OrdersTab>('queue');
  const [safeError, setSafeError] = useState('');
  const canViewKitchen = queue.canView;

  const refresh = () => {
    setSafeError(canViewKitchen ? '' : t('errors.noPermission'));
    void queue.refresh();
  };

  const runTicketAction = (ticketId: string, action: KitchenTicketAction) => {
    if (!queue.canChange) {
      setSafeError(t('errors.noPermission'));
      return;
    }
    setSafeError('');
    void queue.runActions([{ ticketId, action }]);
  };

  return (
    <div className="flex min-w-0 min-h-0 flex-1 flex-col bg-[var(--pos-bg)]">
      <PosSectionHeader
        title={t('kitchen.title')}
        badge={t('kitchen.navOrders')}
        actions={(
          <PosButton
            size="sm"
            onClick={refresh}
            disabled={queue.busy || queue.loading || !canViewKitchen}
            icon={<RefreshCcw className="h-5 w-5" />}
          >
            {t('kitchen.refresh')}
          </PosButton>
        )}
      />
      {safeError && <div className="px-4 pt-4"><PosBanner type="danger" message={safeError} /></div>}
      {!canViewKitchen && <div className="px-4 pt-4"><PosBanner type="warning" message={t('errors.noPermission')} /></div>}
      {canViewKitchen && (
        <KitchenOrdersTab
          orders={queue.orders}
          ordersTab={ordersTab}
          loading={queue.loading}
          busy={queue.busy || !queue.canChange}
          onTabChange={setOrdersTab}
          onAction={runTicketAction}
        />
      )}
    </div>
  );
}
