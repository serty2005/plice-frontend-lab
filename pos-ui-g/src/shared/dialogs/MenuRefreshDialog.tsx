import React, { useEffect, useState } from 'react';
import { useI18n } from '../i18n/I18nProvider';
import { PosBanner, PosButton, PosDialog } from '../ui';
import { RefreshCw } from 'lucide-react';
import type { MenuRefreshDiff } from '../api/schemas';
import { formatMoneyMinor, type CurrencySettings } from '../money';

interface MenuRefreshDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onDryRun: () => Promise<MenuRefreshDiff | null>;
  onApply: () => Promise<boolean>;
  currencySettings: CurrencySettings;
}

// ADR-023: двухфазное подтверждение. При открытии модалка сразу запрашивает
// dry-run diff у backend (ничего не меняя); apply вызывается вторым явным
// действием оператора и доступен только при отсутствии конфликтов.
export const MenuRefreshDialog: React.FC<MenuRefreshDialogProps> = ({
  isOpen,
  onClose,
  onDryRun,
  onApply,
  currencySettings,
}) => {
  const { t } = useI18n();
  const [loading, setLoading] = useState<boolean>(false);
  const [applying, setApplying] = useState<boolean>(false);
  const [diff, setDiff] = useState<MenuRefreshDiff | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setDiff(null);
      setErrorMsg(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    onDryRun().then((result) => {
      if (cancelled) return;
      setLoading(false);
      if (!result) {
        setErrorMsg(t('modals.menuRefreshDryRunFailed'));
        return;
      }
      setDiff(result);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const handleApply = async () => {
    setApplying(true);
    const success = await onApply();
    setApplying(false);
    if (success) {
      onClose();
    } else {
      setErrorMsg(t('modals.menuRefreshApplyFailed'));
    }
  };

  const changeLabel = (change: string): string => {
    switch (change) {
      case 'added':
        return t('modals.menuRefreshChangeAdded');
      case 'removed':
        return t('modals.menuRefreshChangeRemoved');
      case 'deactivated':
        return t('modals.menuRefreshChangeDeactivated');
      case 'price_changed':
        return t('modals.menuRefreshChangePriceChanged');
      default:
        return change;
    }
  };

  return (
    <PosDialog
      isOpen={isOpen}
      busy={applying}
      onClose={onClose}
      title={t('modals.menuRefreshTitle')}
      footer={
        <>
          <PosButton variant="secondary" size="sm" onClick={onClose} disabled={applying}>
            {t('common.cancel')}
          </PosButton>
          <PosButton
            id="menu-refresh-apply-btn"
            variant="primary"
            size="sm"
            onClick={handleApply}
            disabled={!diff || !diff.can_apply || applying || loading}
            icon={<RefreshCw className="w-4 h-4" />}
          >
            {t('modals.menuRefreshApply')}
          </PosButton>
        </>
      }
    >
      <div className="flex flex-col gap-4 select-none">
        <PosBanner type="warning" message={t('modals.menuRefreshDesc')} />

        {errorMsg && <PosBanner type="danger" message={errorMsg} />}

        {loading && (
          <div className="text-sm text-[var(--pos-text-muted)]">{t('modals.menuRefreshLoading')}</div>
        )}

        {diff && diff.conflicts.length > 0 && (
          <div className="space-y-1.5">
            <span className="font-sans text-xs font-bold tracking-normal text-[var(--pos-status-danger)]">
              {t('modals.menuRefreshConflicts')}
            </span>
            <ul className="flex flex-col gap-1">
              {diff.conflicts.map((conflict) => (
                <li key={conflict.order_line_id} className="text-sm text-[var(--pos-text-primary)]">
                  {conflict.name}
                </li>
              ))}
            </ul>
            <PosBanner type="danger" message={t('modals.menuRefreshConflictsHint')} />
          </div>
        )}

        {diff && diff.changes.length > 0 && (
          <div className="space-y-1.5">
            <span className="font-sans text-xs font-bold tracking-normal text-[var(--pos-text-muted)]">
              {t('modals.menuRefreshChanges')}
            </span>
            <ul className="flex flex-col gap-1">
              {diff.changes.map((change) => (
                <li key={change.menu_item_id} className="flex justify-between gap-2 text-sm text-[var(--pos-text-primary)]">
                  <span>{change.name}</span>
                  <span className="text-[var(--pos-text-muted)] whitespace-nowrap">
                    {changeLabel(change.change)}
                    {change.change === 'price_changed' && change.old_price != null && change.new_price != null
                      ? ` ${formatMoneyMinor(change.old_price, currencySettings)} → ${formatMoneyMinor(change.new_price, currencySettings)}`
                      : ''}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {diff && diff.changes.length === 0 && diff.conflicts.length === 0 && (
          <div className="text-sm text-[var(--pos-text-muted)]">{t('modals.menuRefreshNoChanges')}</div>
        )}
      </div>
    </PosDialog>
  );
};
