import { canOpenOrderGuests } from './guestAccess';
import { useEffect, useRef, useState } from 'react';

import { useAuth } from '../../features/auth/useAuth';
import { useOrder } from '../../features/order/useOrder';
import { ApiError, createCommandId } from '../../shared/api/client';
import { guestTransferPreviewSchema, type GuestTransferPreview } from '../../shared/api/schemas';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { formatMoneyMinor, type CurrencySettings } from '../../shared/money';
import { PosButton, PosDialog, PosTouchInput } from '../../shared/ui';
import { permissions } from '../../types';
import { OrderGuestNameEditor } from './OrderGuestNameEditor';
import { GuestDirectoryPanel } from './GuestDirectoryPanel';

type Props = {
  isOpen: boolean;
  onClose: () => void;
  currencySettings: CurrencySettings;
};

/** Рабочий сценарий переноса: весь состав гостя и расчёт приходят от Edge. */
export function OrderGuestsDialog(props: Props) {
  const { currentOperator, entitlements, authSnapshot } = useAuth();
  const scope = JSON.stringify([authSnapshot, currentOperator?.id]);
  // Отзыв размонтирует draft; pending evidence остаётся в sessionStorage до разрешённого повторного открытия.
  return props.isOpen && canOpenOrderGuests(entitlements, currentOperator?.permissions) ? <OrderGuestsWorkspace key={scope} {...props} /> : null;
}

function OrderGuestsWorkspace({ isOpen, onClose, currencySettings }: Props) {
  const { currentOrder, addOrderGuest, assignOrderLineGuest, previewGuestTransfer, transferGuestForPayment } = useOrder();
  const { currentOperator, entitlements } = useAuth();
  const { t } = useI18n();
  const [selectedGuestId, setSelectedGuestId] = useState('');
  const [newGuestLabel, setNewGuestLabel] = useState('');
  const [preview, setPreview] = useState<GuestTransferPreview | null>(null);
  const [commandId, setCommandId] = useState('');
  const [outcomeUnknown, setOutcomeUnknown] = useState(false);
  const [errorCode, setErrorCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [guestNameDirty, setGuestNameDirty] = useState(false);
  const [directoryDirty, setDirectoryDirty] = useState(false);
  const [directoryBusy, setDirectoryBusy] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const operationBusy = busy || directoryBusy;

  useEffect(() => {
    // После reload активным может стать child, в том числе после закрытия
    // пустого source. Identity команды принадлежит исходному заказу.
    const pending = readPendingTransfer(currentOrder?.sourceOrderId ?? currentOrder?.id);
    setSelectedGuestId(pending?.preview.guest_id ?? currentOrder?.guests?.[0]?.id ?? '');
    setPreview(pending?.preview ?? null);
    setCommandId(pending?.commandId ?? '');
    setOutcomeUnknown(Boolean(pending));
    setErrorCode('');
  }, [currentOrder?.id, currentOrder?.sourceOrderId]);

  const canAssign = entitlements?.guests === true
    && currentOperator?.permissions.includes(permissions.ORDER_ADD_LINE) === true
    && currentOrder?.status === 'open'
    && currentOrder.purpose !== 'guest_settlement'
    && currentOrder.commercialExpansionAllowed !== false;
  const transferPermission = currentOperator?.permissions.includes(permissions.GUESTS_TRANSFER) === true;
  const canTransfer = entitlements?.guests === true
    && transferPermission && currentOrder?.purpose !== 'guest_settlement';
  const canConfirmTransfer = entitlements.guests === true && transferPermission && (outcomeUnknown || canTransfer);
  const guests = currentOrder?.guests ?? [];
  const selectedGuest = guests.find((guest) => guest.id === selectedGuestId);
  const selectedLines = currentOrder?.lines.filter((line) => line.orderGuestId === selectedGuestId) ?? [];
  const money = (value: number) => formatMoneyMinor(value, currencySettings);

  const requestClose = () => {
    if (operationBusy) return;
    if (newGuestLabel.trim() || directoryDirty || guestNameDirty) {
      setDiscardOpen(true);
      return;
    }
    onClose();
  };

  const errorText = () => {
    switch (errorCode) {
      case 'TRANSFER_PREVIEW_STALE': return t('guestTransfer.previewStale');
      case 'TRANSFER_DISCOUNT_BASE_INSUFFICIENT': return t('guestTransfer.discountBaseInsufficient');
      case 'TRANSFER_PAYMENT_IN_PROGRESS': return t('guestTransfer.paymentInProgress');
      case 'LICENSE_ENTITLEMENT_REQUIRED': return t('guestTransfer.licenseRequired');
      case 'PERMISSION_DENIED': return t('guestTransfer.permissionDenied');
      case 'NETWORK_UNAVAILABLE':
      case 'NETWORK_ERROR':
      case 'REQUEST_TIMEOUT': return t('guestTransfer.outcomeUnknown');
      default: return errorCode ? t('guestTransfer.operationFailed') : '';
    }
  };

  const captureError = (error: unknown) => {
    setErrorCode(error instanceof ApiError ? error.code : 'UNEXPECTED');
  };

  const addGuest = async () => {
    if (!currentOrder || !canAssign || operationBusy || outcomeUnknown) return;
    setBusy(true);
    setErrorCode('');
    try {
      await addOrderGuest(currentOrder.id, newGuestLabel.trim());
      setNewGuestLabel('');
      setPreview(null);
    } catch (error) {
      captureError(error);
    } finally {
      setBusy(false);
    }
  };

  const assignLine = async (lineId: string, guestId: string) => {
    if (!currentOrder || !canAssign || operationBusy || outcomeUnknown) return;
    setBusy(true);
    setErrorCode('');
    try {
      await assignOrderLineGuest(currentOrder.id, lineId, guestId);
      setPreview(null);
      setCommandId('');
    } catch (error) {
      captureError(error);
    } finally {
      setBusy(false);
    }
  };

  const loadPreview = async () => {
    if (!currentOrder || !selectedGuestId || !canTransfer || operationBusy || outcomeUnknown || guestNameDirty) return;
    setBusy(true);
    setPreview(null);
    setCommandId('');
    setOutcomeUnknown(false);
    setErrorCode('');
    try {
      setPreview(await previewGuestTransfer(currentOrder.id, selectedGuestId));
    } catch (error) {
      captureError(error);
    } finally {
      setBusy(false);
    }
  };

  const confirmTransfer = async () => {
    if (!preview || operationBusy || !canConfirmTransfer) return;
    const stableCommandId = commandId || createCommandId('guest-transfer');
    setCommandId(stableCommandId);
    setBusy(true);
    setErrorCode('');
    try {
      // Сохраняем точное подтверждение до HTTP: закрытие диалога, смена заказа
      // или reload после commit не должны терять identity неопределённой команды.
      sessionStorage.setItem(pendingTransferKey(preview.source_order_id), JSON.stringify({ preview, commandId: stableCommandId }));
      await transferGuestForPayment(preview, stableCommandId);
      sessionStorage.removeItem(pendingTransferKey(preview.source_order_id));
      setOutcomeUnknown(false);
      if (mounted.current) onClose();
    } catch (error) {
      captureError(error);
      if (error instanceof ApiError && [
        'TRANSFER_PREVIEW_STALE', 'TRANSFER_DISCOUNT_BASE_INSUFFICIENT',
        'TRANSFER_PAYMENT_IN_PROGRESS', 'IDEMPOTENCY_CONFLICT',
      ].includes(error.code)) {
        sessionStorage.removeItem(pendingTransferKey(preview.source_order_id));
        setPreview(null);
        setCommandId('');
        setOutcomeUnknown(false);
      } else {
        // При потере ответа тот же command_id нужен для безопасного replay.
        setOutcomeUnknown(true);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
    <PosDialog isOpen={isOpen} onClose={requestClose} busy={operationBusy} title={t('guestTransfer.title')} size="wide"
      footer={preview && <PosButton type="button" variant="primary" size="lg" fullWidth className="min-h-16 !h-auto whitespace-normal py-3" onClick={() => void confirmTransfer()} disabled={operationBusy || guestNameDirty || !canConfirmTransfer}>
        <span className="min-w-0 break-words">{outcomeUnknown ? t('guestTransfer.retry') : t('guestTransfer.confirm')}</span>
        <span className="ml-2 shrink-0 tabular-nums">{money(preview.child_after.grand_total_minor)}</span>
      </PosButton>}>
      <div className="space-y-5">
      {currentOrder && (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-5 text-sm">
          {errorCode && <p role="alert" className="col-span-full rounded-pos border border-[var(--pos-status-danger)] bg-[var(--pos-danger-soft)] p-3 text-[var(--pos-status-danger)]">{errorText()}</p>}
          {currentOrder.sourceOrderId && <p>{t('guestTransfer.childOf', { orderId: currentOrder.sourceOrderId })}</p>}
          <div className="col-span-full flex flex-wrap items-end gap-3">
            <label className="flex-1 min-w-40 space-y-1">
              <span className="block">{t('guestTransfer.newGuestLabel')}</span>
              <PosTouchInput id="new-order-guest-label" label={t('guestTransfer.newGuestLabel')} keyboardKind="text" value={newGuestLabel} onChange={setNewGuestLabel} maxLength={200} disabled={!canAssign || operationBusy || outcomeUnknown} />
            </label>
            <PosButton type="button" onClick={addGuest} disabled={!canAssign || operationBusy || outcomeUnknown}>{t('guestTransfer.addGuest')}</PosButton>
          </div>
          <div className="space-y-2">
            <h4 className="text-base font-semibold">{t('guestTransfer.guests')}</h4>
            {guests.map((guest) => (
              <label key={guest.id} className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-pos border p-3 ${selectedGuestId === guest.id ? 'border-[var(--pos-action-primary)] bg-[var(--pos-primary-soft)]' : 'border-[var(--pos-border)]'}`}>
                <input className="h-5 w-5 accent-[var(--pos-action-primary)]" type="radio" name="transfer-guest" disabled={operationBusy || outcomeUnknown || guestNameDirty} checked={selectedGuestId === guest.id} onChange={() => { setSelectedGuestId(guest.id); setPreview(null); setCommandId(''); setOutcomeUnknown(false); }} />
                <span className="min-w-0 flex-1 break-words">{guest.displayLabel || t('guestTransfer.guestNumber', { number: guest.sequenceNo })}</span>
                <span className="ml-auto shrink-0 tabular-nums">{currentOrder.lines.filter((line) => line.orderGuestId === guest.id).length}</span>
              </label>
            ))}
          {selectedGuest && <div className="space-y-2">
            <OrderGuestNameEditor key={`${currentOrder.id}:${selectedGuest.id}:${selectedGuest.guestProfileId ?? ''}:${selectedGuest.displayLabel}`}
              orderId={currentOrder.id} guest={selectedGuest} disabled={!canAssign || operationBusy || outcomeUnknown}
              onDirtyChange={setGuestNameDirty} onBusyChange={setBusy} onError={captureError}
              onSaved={() => { setPreview(null); setCommandId(''); setErrorCode(''); }} />
          </div>}
          </div>
          <div className="space-y-2">
            <h4 className="text-base font-semibold">{t('guestTransfer.lines')}</h4>
            {currentOrder.lines.map((line) => (
              <label key={line.id} className="flex flex-wrap items-center gap-3 border-b border-[var(--pos-border)] py-3">
                <span className="flex-1 min-w-32 break-words">{line.name} × {line.quantity}</span>
                <span className="tabular-nums">{money(line.totalPrice)}</span>
                <select
                  aria-label={t('guestTransfer.assignLine', { name: line.name })}
                  className="min-h-12 w-full rounded-pos-sm border border-[var(--pos-border)] bg-[var(--pos-surface)] px-3 text-sm"
                  value={line.orderGuestId ?? ''}
                  disabled={!canAssign || operationBusy || outcomeUnknown}
                  onChange={(event) => void assignLine(line.id, event.target.value)}
                >
                  {guests.map((guest) => <option key={guest.id} value={guest.id}>{guest.displayLabel || t('guestTransfer.guestNumber', { number: guest.sequenceNo })}</option>)}
                </select>
              </label>
            ))}
          </div>
          {(canTransfer && selectedGuest || outcomeUnknown && preview) && (
            <div className="col-span-full space-y-3 border-t border-[var(--pos-border)] pt-4">
              <p>{t('guestTransfer.selectedLines', { count: outcomeUnknown && preview ? preview.line_ids.length : selectedLines.length })}</p>
              {!preview && <PosButton type="button" onClick={() => void loadPreview()} disabled={operationBusy || guestNameDirty || selectedLines.length === 0}>{t('guestTransfer.preview')}</PosButton>}
              {preview && (
                <div className="space-y-3 rounded-pos border border-[var(--pos-border)] bg-[var(--pos-surface-raised)] p-4">
                  <p className="text-base font-semibold">{t('guestTransfer.previewVersion', { version: preview.source_version })}</p>
                  <p>{preview.split_mode === 'proportional' ? t('guestTransfer.proportional') : t('guestTransfer.sourceKeepsDiscount')}</p>
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 tabular-nums">
                    <span>{t('guestTransfer.before')}</span><strong className="text-right">{money(preview.before.grand_total_minor)}</strong>
                    <span>{t('guestTransfer.sourceAfter')}</span><strong className="text-right">{money(preview.source_after.grand_total_minor)}</strong>
                    <span>{t('guestTransfer.childAfter')}</span><strong className="text-right">{money(preview.child_after.grand_total_minor)}</strong>
                    <span>{t('guestTransfer.taxDelta')}</span><strong className="text-right">{preview.tax_delta_minor > 0 ? '+' : ''}{money(preview.tax_delta_minor)}</strong>
                  </div>
                  {preview.tax_delta_minor !== 0 && <p className="font-semibold text-[var(--pos-status-warning)]">{t('guestTransfer.taxChangeWarning')}</p>}
                  {preview.source_will_close && <p>{t('guestTransfer.sourceWillClose')}</p>}
                  {outcomeUnknown && <p role="status">{t('guestTransfer.retrySameCommand')}</p>}
                </div>
              )}
            </div>
          )}
        </div>
      )}
      <GuestDirectoryPanel key={currentOperator?.id ?? 'signed-out'} isOpen={isOpen} onDirtyChange={setDirectoryDirty} onBusyChange={setDirectoryBusy} orderId={canAssign && !operationBusy && !outcomeUnknown && !guestNameDirty ? currentOrder?.id : undefined} orderGuestId={canAssign && !operationBusy && !outcomeUnknown && !guestNameDirty ? selectedGuestId : undefined} onLinked={() => { setPreview(null); setCommandId(''); }} />
      </div>
    </PosDialog>
    <PosDialog isOpen={discardOpen && isOpen} onClose={() => setDiscardOpen(false)} title={t('common.unsavedChanges')} presentation="sheet"
      footer={<><PosButton variant="secondary" onClick={() => setDiscardOpen(false)}>{t('common.cancel')}</PosButton><PosButton variant="danger" onClick={() => { setNewGuestLabel(''); setDiscardOpen(false); onClose(); }}>{t('common.discardChanges')}</PosButton></>}>
      <p className="text-sm">{t('common.unsavedChangesDesc')}</p>
    </PosDialog>
    </>
  );
}

const pendingTransferKey = (orderId: string) => `mh-pos.guest-transfer.${orderId}`;

// Вкладка хранит только подтверждённый расчёт и UUID команды, без контактов.
// Повтор всё равно проходит авторитетные session/RBAC/scope проверки Edge.
function readPendingTransfer(orderId?: string): { preview: GuestTransferPreview; commandId: string } | null {
  if (!orderId) return null;
  try {
    const saved = JSON.parse(sessionStorage.getItem(pendingTransferKey(orderId)) ?? 'null');
    const parsed = guestTransferPreviewSchema.safeParse(saved?.preview);
    if (!parsed.success || parsed.data.source_order_id !== orderId || typeof saved?.commandId !== 'string'
      || !/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(saved.commandId)) return null;
    return { preview: parsed.data, commandId: saved.commandId };
  } catch {
    return null;
  }
}
