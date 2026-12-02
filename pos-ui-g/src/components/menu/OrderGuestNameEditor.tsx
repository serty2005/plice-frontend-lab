import { useEffect, useState } from 'react';

import { useOrder } from '../../features/order/useOrder';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { PosButton, PosTouchInput } from '../../shared/ui';
import type { OrderGuest } from '../../types';

type Props = {
  orderId: string;
  guest: OrderGuest;
  disabled: boolean;
  onDirtyChange: (dirty: boolean) => void;
  onBusyChange: (busy: boolean) => void;
  onError: (error: unknown) => void;
  onSaved: () => void;
};

export function OrderGuestNameEditor({ orderId, guest, disabled, onDirtyChange, onBusyChange, onError, onSaved }: Props) {
  const { setOrderGuestProfile } = useOrder();
  const { t } = useI18n();
  const [label, setLabel] = useState(guest.displayLabel);
  const dirty = label !== (guest.displayLabel);
  useEffect(() => { onDirtyChange(dirty); return () => onDirtyChange(false); }, [dirty, onDirtyChange]);

  if (guest.guestProfileId) return <p className="text-sm text-[var(--pos-text-secondary)]">{t('guestTransfer.profileNameHint')}</p>;

  const save = async () => {
    onBusyChange(true);
    try {
      await setOrderGuestProfile(orderId, guest.id, '', label.trim());
      onDirtyChange(false);
      onSaved();
    } catch (error) {
      onError(error);
    } finally {
      onBusyChange(false);
    }
  };

  return <div className="space-y-2">
    <label className="block space-y-1" htmlFor="edit-order-guest-label">
      <span className="block">{t('guestTransfer.selectedGuestName')}</span>
      <PosTouchInput id="edit-order-guest-label" label={t('guestTransfer.selectedGuestName')} keyboardKind="text"
        value={label} onChange={setLabel} maxLength={200} disabled={disabled} />
    </label>
    <div className="flex flex-wrap gap-2">
      <PosButton onClick={() => void save()} disabled={disabled || !dirty}>{t('guestTransfer.saveGuestName')}</PosButton>
      <PosButton variant="secondary" onClick={() => setLabel(guest.displayLabel)} disabled={disabled || !dirty}>{t('common.cancel')}</PosButton>
    </div>
  </div>;
}
