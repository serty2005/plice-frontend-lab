import React, { useEffect, useState } from 'react';
import { useOrder } from '../../features/order/useOrder';
import { usePOSNavigation } from '../../features/platform/usePOSNavigation';
import { useReference } from '../../features/reference/useReference';
import { useStaff } from '../../features/staff/useStaff';
import { useTopology } from '../../features/topology/useTopology';
import { canUsePermission } from '../../context/featureProviderHelpers';
import { permissions } from '../../types';
import { useI18n } from '../../shared/i18n/I18nProvider';
import {
  PosButton,
  PosDialog,
  PosEmptyState,
  PosQuantityStepper,
  PosActionRail,
  POS_SIDE_PANEL_WIDTH,
  PosInlineStatusBadge,
  PosRailHeader,
  PosSelectableTile,
  PosIconButton,
  PosTabs
} from '../../shared/ui';
import { Armchair, Plus, ReceiptText, Wallet } from 'lucide-react';
import { formatDateTime } from '../../shared/dateTime';
import { formatMoneyMinor } from '../../shared/money';
import { PosTableTile } from '../../shared/ui/PosTableTile';
import { FloorPlanCanvas, type FloorPlanView } from './FloorPlanCanvas';
import { elapsedMinutes, useElapsedClock } from './elapsedTime';

export const POSFloorSection: React.FC = () => {
  const {
    createOrderForTable,
    activeOrders,
    currentOrder,
    allowMultipleOrdersPerTable,
    maxOpenOrders,
    selectActiveOrder,
  } = useOrder();
  const { setCurrentSection } = usePOSNavigation();
  const { currentOperator } = useStaff();
  const { currencySettings } = useReference();
  const { tables, sections, activeSectionId, setActiveSectionId, activeFloorPlanId, setActiveFloorPlanId, setSelectedTableId, selectedTableId, floorPlans } = useTopology();
  const { t, locale } = useI18n();

  const [isGuestModalOpen, setGuestModalOpen] = useState<boolean>(false);
  const [clickedTableId, setClickedTableId] = useState<string | null>(null);
  const [guestsCount, setGuestsCount] = useState<number>(2);
  const [view, setView] = useState<'scheme' | 'list'>(() => typeof window === 'undefined' || window.matchMedia('(max-width: 767px)').matches ? 'list' : 'scheme');
  const [canvasViews, setCanvasViews] = useState<Record<string, FloorPlanView>>({});
  const [pane, setPane] = useState<'tables' | 'orders'>('tables');
  const [creating, setCreating] = useState(false);
  const now = useElapsedClock();

  useEffect(() => {
    if (view === 'list') {
      if (!sections.some(section => section.id === activeSectionId) && activeSectionId !== (sections[0]?.id ?? '')) setActiveSectionId(sections[0]?.id ?? '');
    } else if (activeSectionId) setActiveSectionId('');
  }, [view, sections, activeSectionId, setActiveSectionId]);
  const visibleTables = tables.filter(table => !table.isDefault && (view === 'list' ? table.sectionId === activeSectionId : table.floorPlanId === activeFloorPlanId));
  const placedTables = visibleTables.filter(table => table.layout);

  const isEmployeeShiftOpen = Boolean(currentOperator);
  const canCreateOrder = canUsePermission(currentOperator?.permissions ?? [], permissions.ORDER_CREATE);
  const maxOrdersPerTable = maxOpenOrders ?? 3;

  const handleTableClick = (tableId: string) => {
    const table = tables.find((candidate) => candidate.id === tableId);
    if (!table) return;

    if (table.status === 'occupied') {
      // Занятый стол открывает подтверждённый заказ.
      setSelectedTableId(tableId);
      setCurrentSection('order');
    } else {
      if (!canCreateOrder) return;
      // Для нового заказа сначала выбирается число гостей.
      setClickedTableId(tableId);
      setGuestsCount(2); // Начальное значение формы.
      setGuestModalOpen(true);
    }
  };

  const handleNewOrderClick = (tableId: string) => {
    if (!canCreateOrder) return;
    setClickedTableId(tableId);
    setGuestsCount(2);
    setGuestModalOpen(true);
  };

  const handleCreateOrderSubmit = async () => {
    if (clickedTableId && !creating && canCreateOrder) {
      setCreating(true);
      try {
        await createOrderForTable(clickedTableId, guestsCount);
        setSelectedTableId(clickedTableId);
        setGuestModalOpen(false);
        setClickedTableId(null);
        setCurrentSection('order');
      } finally { setCreating(false); }
    }
  };

  // Выбор активного заказа сохраняет существующий поток открытия.
  const handleActiveOrderClick = (orderId: string) => {
    selectActiveOrder(orderId);
    setCurrentSection('order');
  };

  const renderTable = (table: (typeof tables)[number], compact = false) => {
  const orders = activeOrders.filter((order) => order.tableId === table.id);
  const isOccupied = table.status === 'occupied';
  const precheck = orders.some((order) => order.status === 'precheck_issued');
  const elapsed = orders.map((order) => elapsedMinutes(order.openedAtIso, now)).filter((minutes): minutes is number => minutes !== undefined);
  const canCreateAnotherOrder = isOccupied && canCreateOrder && allowMultipleOrdersPerTable && orders.length < maxOrdersPerTable;
  return (
    <PosTableTile
      key={table.id}
      compact={compact}
      shape={table.layout?.shape}
      id={`table-card-${table.id}`}
      caption={t('common.table')}
      label={table.name || String(table.number)}
      selected={table.id === selectedTableId}
      disabled={!isOccupied && !canCreateOrder}
      status={isOccupied ? (precheck ? 'precheck' : 'occupied') : table.status}
      statusLabel={t(isOccupied ? precheck ? 'status.precheck_issued' : 'status.occupied' : table.status === 'reserved' ? 'status.reserved' : 'status.free')}
      amount={isOccupied && table.activeOrderSum !== undefined ? formatMoneyMinor(table.activeOrderSum, currencySettings) : undefined}
      guests={table.guestsCount}
      guestsLabel={t('waiter.guests')}
      elapsed={isOccupied && elapsed.length > 0 ? t('floor.elapsedMinutes', { minutes: Math.max(...elapsed) }) : undefined}
      onClick={() => handleTableClick(table.id)}
      action={canCreateAnotherOrder ? <PosIconButton label={t('floor.addOrder')} onClick={() => handleNewOrderClick(table.id)} icon={<Plus className="h-5 w-5" />} /> : undefined}
    />
  );
  };

  return (
    <div className="flex flex-1 flex-col lg:flex-row min-h-0 min-w-0 select-none bg-[var(--pos-bg)]">

      <div className="shrink-0 border-b border-[var(--pos-border)] bg-[var(--pos-surface)] p-3 lg:hidden">
        <div className="flex gap-2" role="tablist" aria-label={t('sections.floor')}>
          {(['tables', 'orders'] as const).map((value) => (
            <PosButton key={value} id={`floor-pane-${value}`} type="button" role="tab" aria-selected={pane === value} variant={pane === value ? 'primary' : 'secondary'} size="sm" className="min-w-0 flex-1" onClick={() => setPane(value)}>
              {value === 'tables' ? t('floor.tables') : t('floor.activeOrders')}
            </PosButton>
          ))}
        </div>
      </div>
      <div className={`${pane === 'tables' ? 'flex' : 'hidden'} lg:flex flex-1 flex-col min-h-0 min-w-0`}>

        <div className="shrink-0 border-b border-[var(--pos-border)] bg-[var(--pos-surface)] p-3">
          <div className="flex gap-2" role="group" aria-label={t('floor.view')}>
            {(['scheme', 'list'] as const).map(value => <PosButton key={value} id={`floor-view-${value}`} aria-pressed={view === value} variant={view === value ? 'primary' : 'secondary'} size="sm" onClick={() => setView(value)}>{t(`floor.${value}`)}</PosButton>)}
          </div>
        </div>
        <PosTabs id="floor-location-tabs" idPrefix={view === 'scheme' ? 'floorPlan-tab' : 'floor-section-tab'}
          items={(view === 'scheme' ? floorPlans : sections).map(item => ({ id: item.id, label: item.name }))}
          activeId={view === 'scheme' ? activeFloorPlanId : activeSectionId}
          onChange={view === 'scheme' ? setActiveFloorPlanId : setActiveSectionId} />

        {/* Столы схемы или список выбранной секции. */}
        <div className="flex min-h-0 flex-1 flex-col p-3 sm:p-4 overflow-y-auto pos-scrollarea-y pos-scrollbar-thin">
          {!isEmployeeShiftOpen ? (
            <PosEmptyState
              title={t('blocks.shiftRequired')}
              description={t('blocks.shiftRequiredDesc')}
              buttonLabel={t('cash.openShift')}
              onAction={() => setCurrentSection('cash')}
              icon={<Wallet className="w-12 h-12" />}
            />
          ) : visibleTables.length === 0 ? (
            <PosEmptyState
              title={t('floor.noTablesTitle')}
              description={t('floor.noTablesDesc')}
              icon={<Armchair className="w-12 h-12" />}
            />
          ) : view === 'scheme' ? (
            placedTables.length === 0 ? <PosEmptyState title={t('floor.noPlacedTablesTitle')} description={t('floor.noPlacedTablesDesc')} buttonLabel={t('floor.list')} onAction={() => setView('list')} icon={<Armchair className="h-12 w-12" />} /> :
            <FloorPlanCanvas key={activeFloorPlanId} initial={canvasViews[activeFloorPlanId]} onViewChange={next => setCanvasViews(previous => ({ ...previous, [activeFloorPlanId]: next }))}>{placedTables.map(table => {
              const layout = table.layout!;
              return <div key={table.id} className="absolute" style={{ left: `${layout.xPercent}%`, top: `${layout.yPercent}%`, width: `${layout.widthPercent}%`, height: `${layout.heightPercent}%`, transform: `rotate(${layout.rotationDegrees}deg)` }}>{renderTable(table, true)}</div>;
            })}</FloorPlanCanvas>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(164px,1fr))] gap-3">
              {visibleTables.map(table => renderTable(table))}
            </div>
          )}
        </div>
      </div>

      {/* Подтверждённые активные заказы выбранной области. */}
      <div className={`${pane === 'orders' ? 'flex' : 'hidden'} lg:flex flex-1 lg:flex-none min-h-0 ${POS_SIDE_PANEL_WIDTH} shrink-0`}>
        <PosActionRail className="h-full border-t lg:border-t-0">
        <PosRailHeader title={`${t('floor.activeOrders')} (${activeOrders.length})`} />

        <div className="flex-1 pos-scrollarea-y pos-scrollbar-thin overflow-y-auto">
          {activeOrders.length === 0 ? (
            <div className="p-8 text-center text-[var(--pos-text-muted)] flex flex-col items-center justify-center h-full">
              <ReceiptText className="w-8 h-8 opacity-40 mb-2 shrink-0" />
              <span className="font-sans text-xs font-medium">{t('floor.noActiveOrders')}</span>
            </div>
          ) : (
            <div className="divide-y divide-[var(--pos-border)]">
              {activeOrders.map((ord) => (
                <PosSelectableTile
                  key={ord.id}
                  id={`active-order-item-${ord.id}`}
                  active={currentOrder?.id === ord.id}
                  onClick={() => handleActiveOrderClick(ord.id)}
                  className="w-full text-left p-4 hover:bg-[var(--pos-surface-raised)] active:bg-[var(--pos-border)] select-none transition-colors border-none flex flex-col gap-1 cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-[var(--pos-text-primary)]">
                      {ord.tableName || `${t('common.order')} #${ord.shortId}`}
                    </span>
                    <span className="text-[15px] font-semibold tabular-nums text-[var(--pos-status-success)]">
                      {ord.payableTotal !== undefined ? formatMoneyMinor(ord.payableTotal, currencySettings) : '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[var(--pos-text-muted)]">
                    <span>{formatDateTime(ord.openedAtIso ?? ord.openedAt, locale)} • {ord.lines.length} {t('floor.positionsShort')}</span>
                    <PosInlineStatusBadge variant={ord.status === 'precheck_issued' ? 'warning' : 'info'}>
                      {ord.status === 'precheck_issued' ? t('status.precheck_issued') : t('status.open')}
                    </PosInlineStatusBadge>
                  </div>
                </PosSelectableTile>
              ))}
            </div>
          )}
        </div>
        </PosActionRail>
      </div>

      {/* Число гостей выбирается перед созданием заказа. */}
      <PosDialog
        isOpen={isGuestModalOpen}
        busy={creating}
        presentation="sheet"
        onClose={() => { if (!creating) setGuestModalOpen(false); }}
        title={t('floor.newOrderTitle')}
        footer={
          <>
            <PosButton variant="secondary" size="sm" disabled={creating} onClick={() => setGuestModalOpen(false)}>
              {t('common.cancel')}
            </PosButton>
            <PosButton
              id="confirm-guests-btn"
              variant="primary"
              size="sm"
              onClick={handleCreateOrderSubmit}
              disabled={creating || !canCreateOrder}
              icon={<Plus className="w-4 h-4" />}
            >
              {t('floor.addOrder')}
            </PosButton>
          </>
        }
      >
        <div className="flex flex-col items-center justify-center py-4">
          <span className="font-sans text-sm font-semibold text-[var(--pos-text-secondary)] mb-4 text-center">
            {t('floor.selectGuests')}
          </span>

          <PosQuantityStepper
            id="guests-stepper"
            value={guestsCount}
            onChange={(val) => setGuestsCount(val)}
            decreaseLabel={t('common.decreaseQuantity')}
            increaseLabel={t('common.increaseQuantity')}
            min={1}
            max={12}
            disabled={creating}
          />

          <div className="flex items-center gap-1 text-[var(--pos-text-muted)] text-xs  mt-6">
            <Armchair className="w-3 md:w-4 h-3 md:h-4" />
            <span>{t('floor.waiter')}: {currentOperator?.employeeName || t('floor.notAuthorized')}</span>
          </div>
        </div>
      </PosDialog>
    </div>
  );
};
