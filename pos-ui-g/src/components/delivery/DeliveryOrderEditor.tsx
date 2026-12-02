import { z } from 'zod';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useAuth } from '../../features/auth/useAuth';
import { useCatalog } from '../../features/catalog/useCatalog';
import { OrderProvider, useOrder } from '../../features/order/useOrder';
import { useExchange } from '../../features/exchange/useExchange';
import { useInfoCenter } from '../../context/InfoCenterContext';
import { ApiError, createApiClient, nextCommandId } from '../../shared/api/client';
import { deliveryLineSchema, type DeliveryBasketSnapshot, type DeliveryLineEdit } from '../../shared/api/deliverySchemas';
import { selectedModifiersToPayload } from '../../shared/backendMappers';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { PosBanner, PosButton } from '../../shared/ui';
import { POSOrderSection } from '../menu/POSOrderSection';
import { deliveryErrorKey } from './deliveryErrors';

const basketCommandSchema = z.object({ fulfillmentId: z.string().min(1), version: z.number().int().positive(), revision: z.number().int().positive(), commandId: z.string().min(1), lines: z.array(deliveryLineSchema.pick({ menu_item_id: true, quantity: true, modifiers: true }).extend({ external_line_id: z.string().optional() })).min(1) });

type BasketCommand = { fulfillmentId: string; version: number; revision: number; lines: DeliveryLineEdit[]; commandId: string };

/** Общий редактор POS: системная корзина сохраняет CAS и точные bindings внешнего заказа. */
export function DeliveryOrderEditor({ fulfillmentId, system, onBack }: { fulfillmentId: string; system: boolean; onBack: () => void }) {
  const order = useOrder();
  const orderRef = useRef(order); orderRef.current = order;
  const { authSnapshot } = useAuth();
  const scopeKey = JSON.stringify([authSnapshot.sessionId, authSnapshot.nodeDeviceId, authSnapshot.clientDeviceId, authSnapshot.actorEmployeeId, authSnapshot.restaurantId, fulfillmentId]);
  const scopeRef = useRef({ key: scopeKey });
  if (scopeRef.current.key !== scopeKey) scopeRef.current = { key: scopeKey };
  const scope = scopeRef.current;
  const { menuItems } = useCatalog();
  const { subscribeInvalidation } = useExchange();
  const { pushNotification } = useInfoCenter();
  const { t } = useI18n();
  const api = useRef(createApiClient(() => authSnapshot));
  // Смена сессии обновляет client; незавершённая команда принадлежит конкретному оператору/терминалу.
  api.current = createApiClient(() => authSnapshot);
  const storageKey = `mh-pos.delivery-basket.${authSnapshot.nodeDeviceId}.${authSnapshot.clientDeviceId}.${authSnapshot.actorEmployeeId}.${fulfillmentId}`;
  const [snapshotState, setSnapshot] = useState<DeliveryBasketSnapshot | null>(null);
  const [pendingState, setPending] = useState<BasketCommand | null>(null);
  const [errorKey, setErrorKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [reading, setReading] = useState(false);
  const inFlight = useRef(false);
  const mounted = useRef(true);
  const dataScope = useRef(scope);
  const snapshot = dataScope.current === scope ? snapshotState : null;
  const pending = dataScope.current === scope ? pendingState : null;
  const reload = useCallback(async () => {
    if (!system || !mounted.current || scopeRef.current !== scope) return;
    const orderId = orderRef.current.currentOrder?.id;
    setReading(true);
    try {
      const next = await api.current.getDeliveryBasket(fulfillmentId);
      if (!mounted.current || scopeRef.current !== scope || orderId !== orderRef.current.currentOrder?.id) return;
      if (await orderRef.current.selectActiveOrder(orderId ?? '', true) && mounted.current && scopeRef.current === scope) setSnapshot(next);
    } finally { if (mounted.current && scopeRef.current === scope) setReading(false); }
  }, [fulfillmentId, scope, system]);
  useEffect(() => {
    mounted.current = true;
    let active = true;
    if (dataScope.current !== scope) { dataScope.current = scope; setSnapshot(null); setPending(null); setErrorKey(''); setBusy(false); setReading(false); }
    if (system) void api.current.getDeliveryBasket(fulfillmentId).then(value => { if (active && scopeRef.current === scope) setSnapshot(value); }).catch(error => { if (active && scopeRef.current === scope) setErrorKey(deliveryErrorKey(error)); });
    try {
      const stored = sessionStorage.getItem(storageKey);
      if (stored) { const value = basketCommandSchema.parse(JSON.parse(stored)); if (value.fulfillmentId !== fulfillmentId) throw new Error('invalid command scope'); setPending({ ...value, lines: value.lines.map(line => ({ ...line, modifiers: line.modifiers ?? [] })) }); }
    } catch { setErrorKey('delivery.manual.storageError'); }
    const unsubscribe = subscribeInvalidation(['delivery'], () => { if (!inFlight.current) void reload().catch(error => setErrorKey(deliveryErrorKey(error))); });
    return () => { active = false; mounted.current = false; unsubscribe(); };
  }, [fulfillmentId, reload, scope, storageKey, subscribeInvalidation, system]);

  const save = async (command: BasketCommand) => {
    if (inFlight.current) return { success: false };
    // Payload не меняется при неизвестном исходе; PII и корзина не попадают в localStorage.
    try { sessionStorage.setItem(storageKey, JSON.stringify(command)); } catch { setErrorKey('delivery.manual.storageError'); return { success: false }; }
    inFlight.current = true; setBusy(true); setErrorKey(''); setPending(command);
    const clearStoredCommand = () => {
      try {
        const stored = sessionStorage.getItem(storageKey);
        if (stored && basketCommandSchema.parse(JSON.parse(stored)).commandId === command.commandId) sessionStorage.removeItem(storageKey);
      } catch { /* Не удаляем неопознанное или более новое намерение. */ }
    };
    try {
      await api.current.changeDeliveryBasket(command.fulfillmentId, command.version, command.revision, command.lines, command.commandId);
      clearStoredCommand();
      if (!mounted.current || scopeRef.current !== scope) return { success: true };
      setPending(null);
      // Подтверждённая запись не превращается в неизвестный исход из-за сбоя последующего чтения.
      await Promise.allSettled([reload()]);
      if (!mounted.current || scopeRef.current !== scope) return { success: true };
      pushNotification({ id: `delivery-basket-${command.commandId}`, level: 'success', scope: 'shell', page: 'order', title: t('delivery.basket'), message: t('delivery.saved'), source: 'delivery' });
      return { success: true };
    } catch (error) {
      if (!mounted.current || scopeRef.current !== scope) return { success: false };
      setErrorKey(deliveryErrorKey(error));
      if (error instanceof ApiError && error.status > 0 && error.status < 500 && error.status !== 408) { clearStoredCommand(); setPending(null); void reload().catch(() => undefined); }
      return { success: false, errorKey: deliveryErrorKey(error) };
    } finally { inFlight.current = false; if (mounted.current && scopeRef.current === scope) setBusy(false); }
  };
  const change = (edit: (lines: DeliveryLineEdit[]) => DeliveryLineEdit[]) => {
    if (!snapshot?.line_bindings || snapshot.fulfillment.state !== 'scheduled' || pending || inFlight.current || reading) return Promise.resolve({ success: false });
    if (snapshot.basket.lines.some(line => !snapshot.line_bindings?.[line.external_line_id])) return Promise.resolve({ success: false });
    const lines = snapshot.basket.lines.map(line => ({ external_line_id: line.external_line_id, menu_item_id: line.menu_item_id, quantity: line.quantity, modifiers: line.modifiers }));
    return save({ fulfillmentId, version: snapshot.fulfillment.version, revision: snapshot.revision, lines: edit(lines), commandId: nextCommandId('delivery-basket') });
  };
  const externalId = (lineId: string) => Object.entries(snapshot?.line_bindings ?? {}).find(([, localId]) => localId === lineId)?.[0];
  const blocked = system && (!snapshot?.line_bindings || snapshot.fulfillment.state !== 'scheduled' || !!pending || busy || reading);
  const sourceIds = new Set(snapshot?.basket.lines.map(line => menuItems.find(item => item.id === line.menu_item_id)?.sourceConnectionId).filter(Boolean));
  const value = system ? {
    ...order, compositionBlocked: blocked, lineDetailsEditable: false,
    orderMenuItems: menuItems.filter(item => !item.quarantined && (!item.sourceConnectionId || sourceIds.has(item.sourceConnectionId))),
    addMenuItemToOrder: (item: Parameters<typeof order.addMenuItemToOrder>[0], modifiers: Parameters<typeof order.addMenuItemToOrder>[1]) => change(lines => [...lines, { menu_item_id: item.id, quantity: 1, modifiers: selectedModifiersToPayload(modifiers) }]),
    changeLineQuantity: (id: string, quantity: number) => change(lines => lines.flatMap(line => line.external_line_id !== externalId(id) ? [line] : quantity > 0 ? [{ ...line, quantity }] : [])),
    removeOrderLine: async (id: string) => (await change(lines => lines.filter(line => line.external_line_id !== externalId(id)))).success,
    editOrderLineModifiers: (id: string, modifiers: Parameters<typeof order.editOrderLineModifiers>[1]) => change(lines => lines.map(line => line.external_line_id === externalId(id) ? { ...line, modifiers: selectedModifiersToPayload(modifiers) } : line)),
  } : order;
  return <div className="flex min-h-0 flex-1 flex-col">
    {errorKey && <div className="shrink-0"><PosBanner type="danger" message={t(errorKey)} /></div>}
    <OrderProvider value={value}><POSOrderSection onBack={onBack} operationNotice={pending ? <PosBanner type="warning" message={t('delivery.editor.unknown')} action={<PosButton disabled={busy} onClick={() => void save(pending)}>{t('common.refresh')}</PosButton>} /> : undefined} /></OrderProvider>
  </div>;
}
