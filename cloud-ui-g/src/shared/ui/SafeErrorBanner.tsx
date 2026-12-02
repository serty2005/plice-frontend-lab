import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { ApiError, safeErrorMessage } from '../api/errors';
import { useI18n } from '../i18n/I18nProvider';
import Button from './Button';

/** Показывает причину и только разрешённые details; код обращения скрыт до раскрытия. */
export default function SafeErrorBanner({ error, messageKey }: { error: unknown; messageKey?: string }) {
  const { t } = useI18n();
  const [copyStatus, setCopyStatus] = useState('');
  if (!error) return null;

  const message = messageKey ? t(messageKey) : safeErrorMessage(error, t);
  const owner = error instanceof ApiError && error.code === 'SECTION_PREPARATION_PLACE_IN_USE' ? error.details.owner_section_name : '';
  const copy = async () => {
    if (!(error instanceof ApiError)) return;
    try {
      await navigator.clipboard.writeText(error.correlationId);
      setCopyStatus(t('errors.supportCopied'));
    } catch {
      setCopyStatus(t('errors.supportCopyFailed'));
    }
  };

  return (
    <div className="rounded border border-pos-danger/30 bg-pos-danger-soft p-3 text-pos-text-primary" role="alert">
      <div className="flex items-start gap-3">
        <AlertTriangle className="h-4 w-4 shrink-0 text-pos-danger" />
        <div className="min-w-0">
          <p className="font-semibold">{message}</p>
          {owner ? <p className="mt-1 text-xs">{t('errors.sectionOwner')}: {owner}</p> : null}
          <TaxProfileConflictDetails error={error} />
          {error instanceof ApiError && error.correlationId ? (
            <details className="mt-2 text-xs">
              <summary className="cursor-pointer">{t('errors.supportDetails')}</summary>
              <p className="my-2 break-all">{t('errors.supportCode')}: <code>{error.correlationId}</code></p>
              <Button variant="secondary" onClick={() => void copy()}>{t('errors.supportCopy')}</Button>
              <p role="status">{copyStatus}</p>
            </details>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function TaxProfileConflictDetails({ error }: { error: unknown }) {
  const { t } = useI18n();
  if (!(error instanceof ApiError) || !['MENU_TAX_PROFILE_UNAVAILABLE', 'TAX_PROFILE_IN_USE'].includes(error.code)) return null;
  return <>
    {error.details.tax_profiles ? <p className="mt-1 break-words text-xs">{t('errors.taxProfiles')}: {error.details.tax_profiles}</p> : null}
    {error.details.menu_items ? <p className="mt-1 break-words text-xs">{t('errors.taxMenuItems')}: {error.details.menu_items}</p> : null}
  </>;
}
