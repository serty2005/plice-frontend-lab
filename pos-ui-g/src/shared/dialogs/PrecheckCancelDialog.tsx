import React, { useState, useEffect } from 'react';
import { useI18n } from '../i18n/I18nProvider';
import { PosBanner, PosButton, PosDialog, PosFormRow, PosSelectableChip, PosTouchInput } from '../ui';
import { Unlock } from 'lucide-react';

interface PrecheckCancelDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (pin: string, reason: string) => Promise<boolean>;
}

export const PrecheckCancelDialog: React.FC<PrecheckCancelDialogProps> = ({
  isOpen,
  onClose,
  onConfirm
}) => {
  const { t, messages } = useI18n();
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
      setErrorMsg(t('modals.precheckPinRequired'));
      return;
    }
    if (!reason || reason.trim().length < 4) {
      setErrorMsg(t('modals.precheckReasonRequired'));
      return;
    }

    setSubmitting(true);
    let success = false;
    try { success = await onConfirm(pin, reason); } finally { setSubmitting(false); }
    if (success) {
      onClose();
    } else {
      setErrorMsg(t('modals.precheckManagerDenied'));
    }
  };

  const handleQuickReason = (text: string) => {
    setReason(text);
    setErrorMsg(null);
  };

  return (
    <PosDialog
      isOpen={isOpen}
      dirty={pin.length > 0 || reason.length > 0}
      busy={isSubmitting}
      onClose={onClose}
      title={t('modals.precheckCancelTitle')}
      footer={
        <div data-testid="dialog-actions" className="grid w-full min-w-0 grid-cols-1 gap-3 sm:flex sm:flex-wrap sm:justify-end">
          <PosButton variant="secondary" size="sm" className="min-h-12 !h-auto max-w-full whitespace-normal py-2" onClick={onClose} disabled={isSubmitting}>
            {t('common.cancel')}
          </PosButton>
          <PosButton
            id="precheck-override-btn"
            variant="danger"
            size="lg"
            className="min-h-16 !h-auto max-w-full whitespace-normal py-3"
            onClick={handleSubmit}
            disabled={isSubmitting}
            icon={<Unlock className="w-4 h-4" />}
          >
            {t('modals.precheckCancelConfirm')}
          </PosButton>
        </div>
      }
    >
      <div className="flex flex-col gap-4 select-none">
        
        <PosBanner
          type="warning"
          message={`${t('modals.precheckCancelRequired')} ${t('modals.precheckCancelDesc')}`}
        />

        {errorMsg && (
          <PosBanner type="danger" message={errorMsg} />
        )}

        {/* PIN Entry Area */}
        <PosFormRow
          label={t('modals.precheckManagerPin')}
          id="precheck-manager-pin"
        >
          <PosTouchInput
            id="precheck-manager-pin"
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

        {/* Cancellation Reason Entry Area */}
        <PosFormRow
          label={t('modals.precheckCancelReason')}
          id="precheck-cancel-reason"
        >
          <PosTouchInput
            id="precheck-cancel-reason"
            keyboardKind="text"
            label={t('modals.precheckCancelReason')}
            className="w-full h-12 border border-[var(--pos-border)] px-4 font-sans text-sm bg-[var(--pos-surface)] text-[var(--pos-text-primary)] rounded-[var(--pos-radius-control)] outline-none focus:border-[var(--pos-border-strong)]"
            placeholder={t('modals.precheckCancelReasonPlaceholder')}
            value={reason}
            onChange={(next) => {
              setReason(next);
              setErrorMsg(null);
            }}
          />
        </PosFormRow>

        {/* Quick Reasons Chips list */}
        <div className="space-y-1.5">
          <span className="font-sans text-xs font-bold tracking-normal text-[var(--pos-text-muted)]">{t('modals.precheckQuickReason')}</span>
          <div className="flex flex-wrap gap-1.5">
            {messages.modals.precheckQuickReasons.map((text) => (
              <PosSelectableChip
                key={text}
                id={`quick-reason-btn-${text.replace(/\s+/g, '-')}`}
                onClick={() => handleQuickReason(text)}
                className="min-h-12 font-sans text-xs px-2.5 py-1.5 tracking-tight"
              >
                {text}
              </PosSelectableChip>
            ))}
          </div>
        </div>

      </div>
    </PosDialog>
  );
};
