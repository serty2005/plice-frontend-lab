import React, { useState, useEffect } from 'react';
import { ClosedOrder } from '../../types';
import { useI18n } from '../i18n/I18nProvider';
import { PosBanner, PosButton, PosDialog, PosFormRow, PosSelectableChip, PosTouchInput } from '../ui';
import { RefreshCw } from 'lucide-react';

interface RefundDialogProps {
  isOpen: boolean;
  onClose: () => void;
  check: ClosedOrder | null;
  onFullRefund: (reason: string, disposition: 'waste' | 'return') => Promise<boolean>;
}

export const RefundDialog: React.FC<RefundDialogProps> = ({
  isOpen,
  onClose,
  check,
  onFullRefund
}) => {
	const { t, messages } = useI18n();
  const [reason, setReason] = useState<string>('');
  const [disposition, setDisposition] = useState<'waste' | 'return'>('return');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setSubmitting] = useState(false);

  // Сброс формы завязан на идентификатор чека, а не на объект: фоновое обновление журнала
  // пересоздаёт объект чека той же строки, и на объектной зависимости уже введённая
  // причина возврата стиралась посреди набора.
  const checkId = check?.id;
  useEffect(() => {
    if (isOpen && checkId) {
      setReason('');
      setDisposition('return');
      setErrorMsg(null);
      setSubmitting(false);
    }
  }, [isOpen, checkId]);

  if (!check) return null;

  const handleSubmit = async () => {
    setErrorMsg(null);
    if (!reason || reason.trim().length < 4) {
      setErrorMsg(t('modals.refundReasonRequired'));
      return;
    }

		setSubmitting(true);
		const success = await onFullRefund(reason, disposition);
		setSubmitting(false);
		if (success) onClose();
  };

  return (
    <PosDialog
      isOpen={isOpen}
      dirty={reason.length > 0 || disposition !== 'return'}
      busy={isSubmitting}
      onClose={onClose}
      title={t('modals.refundTitle')}
      footer={
        <>
          <PosButton variant="secondary" size="sm" onClick={onClose} disabled={isSubmitting}>
            {t('common.cancel')}
          </PosButton>
          <PosButton
            id="refund-confirm-btn"
            variant="danger"
            size="lg"
            onClick={handleSubmit}
            disabled={isSubmitting}
            icon={<RefreshCw className={`w-4 h-4 ${isSubmitting ? 'animate-spin' : ''}`.trim()} />}
          >
			{t('modals.refundConfirmFull')}
          </PosButton>
        </>
      }
    >
      <div className="flex flex-col gap-4 select-none">
        
        <PosBanner type="danger" message={t('modals.refundFiscalWarning')} />

        {errorMsg && (
          <PosBanner type="danger" message={errorMsg} />
        )}


        {/* Inventory Disposition rows */}
        <div className="space-y-1.5">
          <span className="font-sans text-xs font-bold tracking-normal text-[var(--pos-text-muted)]">{t('modals.refundInventoryFlow')}</span>
          <div className="grid grid-cols-2 gap-2">
            <PosSelectableChip
              id="dispo-return-btn"
              active={disposition === 'return'}
              onClick={() => setDisposition('return')}
              className="min-h-12 px-4 font-sans normal-case tracking-normal"
            >
              {t('modals.inventoryReturn')}
            </PosSelectableChip>
            <PosSelectableChip
              id="dispo-waste-btn"
              active={disposition === 'waste'}
              onClick={() => setDisposition('waste')}
              className="min-h-12 px-4 font-sans normal-case tracking-normal"
            >
              {t('modals.inventoryWaste')}
            </PosSelectableChip>
          </div>
        </div>

        {/* Cancellation Reason Entry Input */}
        <PosFormRow
          label={t('modals.refundReasonLabel')}
          id="refund-text-reason"
        >
          <PosTouchInput
            id="refund-text-reason"
            keyboardKind="text"
            label={t('modals.refundReasonLabel')}
            className="w-full h-12 border border-[var(--pos-border)] px-4 font-sans text-sm bg-[var(--pos-surface)] text-[var(--pos-text-primary)] rounded-[var(--pos-radius-control)] outline-none focus:border-[var(--pos-border-strong)]"
            placeholder={t('modals.refundReasonPlaceholder')}
            value={reason}
            onChange={(next) => {
              setReason(next);
              setErrorMsg(null);
            }}
          />
        </PosFormRow>

        {/* Quick template triggers for reasons */}
        <div className="flex flex-wrap gap-1.5">
          {messages.modals.refundQuickReasons.map((text) => (
            <PosSelectableChip
              key={text}
              id={`refund-qreason-${text.replace(/\s+/g, '-')}`}
              onClick={() => {
                setReason(text);
                setErrorMsg(null);
              }}
              className="min-h-12 font-sans text-xs px-2.5 py-1.5"
            >
              {text}
            </PosSelectableChip>
          ))}
        </div>

      </div>
    </PosDialog>
  );
};
