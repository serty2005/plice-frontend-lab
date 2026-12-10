import { useId, useRef, useState } from 'react';
import { supportCloudAccessFormAction } from './api';
import { useI18n } from '../../shared/i18n/I18nProvider';

/** CloudSupportAccess запрашивает явную причину; native form оставляет handoff code вне React. */
export function CloudSupportAccess({ deploymentID, csrfToken }: { deploymentID: string; csrfToken: string }) {
  const { t } = useI18n();
  const formID = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [reason, setReason] = useState('');
  return <div className="cloud-support-access">
    <button className="platform-secondary-action" type="button" ref={trigger} aria-expanded={expanded} aria-controls={formID} onClick={() => { setExpanded((value) => !value); setReason(''); }}>{t('deployments.openCloudSupport')}</button>
    {expanded && <form id={formID} className="cloud-support-form" method="post" action={supportCloudAccessFormAction(deploymentID)} target="_blank">
      <input type="hidden" name="csrf_token" value={csrfToken} />
      <label><span>{t('deployments.cloudSupportReason')}</span><textarea name="reason" required minLength={3} maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} aria-describedby={`${formID}-hint`} /></label>
      <p id={`${formID}-hint`} className="platform-description">{t('deployments.cloudSupportHint')}</p>
      <div className="deployment-cloud-actions">
        <button className="platform-primary-action" type="submit" disabled={reason.trim().length < 3}>{t('deployments.cloudSupportContinue')}</button>
        <button className="platform-secondary-action" type="button" onClick={() => { setExpanded(false); setReason(''); trigger.current?.focus(); }}>{t('operationActions.cancel')}</button>
      </div>
    </form>}
  </div>;
}
