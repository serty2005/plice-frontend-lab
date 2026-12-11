import { useState } from 'react';
import { consumeInvitation } from './api';
import { useI18n } from '../../shared/i18n/I18nProvider';

type Status = 'idle' | 'submitting' | 'error';

/** InvitationAcceptance подтверждает email link явным действием и никогда не отображает raw token. */
export function InvitationAcceptance({ token, csrfToken, emailVerified, onAccepted, onDismiss }: { token: string; csrfToken: string; emailVerified: boolean; onAccepted: () => void; onDismiss: () => void }) {
  const { t } = useI18n();
  const [status, setStatus] = useState<Status>('idle');

  const accept = async () => {
    if (!emailVerified || status === 'submitting') return;
    setStatus('submitting');
    try {
      await consumeInvitation(token, csrfToken);
      onAccepted();
    } catch {
      setStatus('error');
    }
  };

  return <section className="invitation-acceptance" aria-labelledby="invitation-acceptance-title">
    <div><p className="platform-kicker">{t('invitationAcceptance.kicker')}</p><h2 id="invitation-acceptance-title">{t('invitationAcceptance.title')}</h2><p className="platform-description">{t('invitationAcceptance.description')}</p></div>
    {!emailVerified && <p className="platform-description" role="alert">{t('invitationAcceptance.verifyEmail')}</p>}
    {status === 'error' && <p className="platform-description" role="alert">{t('invitationAcceptance.unavailable')}</p>}
    <div className="invitation-actions">
      <button className="platform-primary-action" type="button" onClick={() => void accept()} disabled={!emailVerified || status === 'submitting'}>{status === 'submitting' ? t('invitationAcceptance.accepting') : t('invitationAcceptance.accept')}</button>
      <button className="platform-secondary-action" type="button" onClick={onDismiss} disabled={status === 'submitting'}>{t('invitationAcceptance.dismiss')}</button>
    </div>
  </section>;
}
