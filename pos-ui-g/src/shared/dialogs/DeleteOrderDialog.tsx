import React, { useState, useEffect } from 'react';
import { useI18n } from '../i18n/I18nProvider';
import { PosBanner, PosButton, PosDialog, PosFormRow, PosTouchInput } from '../ui';
import { Trash2 } from 'lucide-react';

interface DeleteOrderDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (pin: string, reason: string) => Promise<boolean>;
}

export const DeleteOrderDialog: React.FC<DeleteOrderDialogProps> = ({
  isOpen,
  onClose,
  onConfirm
}) => {
  const { t } = useI18n();
  const [pin, setPin] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [isSubmitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setPin('');
      setReason('');
      setErrorMsg(null);
    }
  }, [isOpen]);

  const handleSubmit = async () => {
    if (isSubmitting) return;
    if (!pin) {
      setErrorMsg(t('modals.orderDeletePinRequired'));
      return;
    }
    if (!reason || reason.trim().length < 4) {
      setErrorMsg(t('modals.orderDeleteReasonRequired'));
      return;
    }

    setSubmitting(true);
    let success = false;
    try { success = await onConfirm(pin, reason); } finally { setSubmitting(false); }
    if (success) {
      onClose();
    } else {
      setErrorMsg(t('modals.orderDeleteManagerDenied'));
    }
  };

  return (
    <PosDialog
      isOpen={isOpen}
      dirty={pin.length > 0 || reason.length > 0}
      busy={isSubmitting}
      onClose={onClose}
      title={t('modals.orderDeleteTitle')}
      footer={
        <>
          <PosButton variant="secondary" size="sm" onClick={onClose} disabled={isSubmitting}>
            {t('common.cancel')}
          </PosButton>
          <PosButton
            id="order-delete-confirm-btn"
            variant="danger"
            size="lg"
            onClick={handleSubmit}
            disabled={isSubmitting}
            icon={<Trash2 className="w-4 h-4" />}
          >
            {t('modals.orderDeleteConfirm')}
          </PosButton>
        </>
      }
    >
      <div className="flex flex-col gap-4 select-none">

        <PosBanner
          type="warning"
          message={`${t('modals.precheckCancelRequired')} ${t('modals.orderDeleteDesc')}`}
        />

        {errorMsg && (
          <PosBanner type="danger" message={errorMsg} />
        )}

        {/* PIN Entry Area */}
        <PosFormRow
          label={t('modals.precheckManagerPin')}
          id="order-delete-manager-pin"
        >
          <PosTouchInput
            id="order-delete-manager-pin"
            keyboardKind="pin"
            masked
            maxLength={12}
            label={t('modals.precheckManagerPin')}
            className="w-full h-12 border border-[var(--pos-border)] px-4 font-sans text-center text-lg tracking-normal bg-[var(--pos-surface)] text-[var(--pos-text-primary)] rounded-[var(--pos-radius-control)] outline-none focus:border-[var(--pos-border-strong)]"
            placeholder={t('modals.precheckManagerPinPlaceholder')}
            value={pin}
            onChange={(next) => {
              setPin(next.replace(/\D/g, ''));
              setErrorMsg(null);
            }}
          />
        </PosFormRow>

        {/* Deletion Reason Entry Area */}
        <PosFormRow
          label={t('modals.orderDeleteReason')}
          id="order-delete-reason"
        >
          <PosTouchInput
            id="order-delete-reason"
            keyboardKind="text"
            label={t('modals.orderDeleteReason')}
            className="w-full h-12 border border-[var(--pos-border)] px-4 font-sans text-sm bg-[var(--pos-surface)] text-[var(--pos-text-primary)] rounded-[var(--pos-radius-control)] outline-none focus:border-[var(--pos-border-strong)]"
            placeholder={t('modals.orderDeleteReasonPlaceholder')}
            value={reason}
            onChange={(next) => {
              setReason(next);
              setErrorMsg(null);
            }}
          />
        </PosFormRow>

      </div>
    </PosDialog>
  );
};
