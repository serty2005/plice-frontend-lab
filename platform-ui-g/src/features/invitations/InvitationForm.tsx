import { useState, type FormEvent } from 'react';
import { createInvitation, type CreateInvitationInput, type InvitationRole } from './api';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { newIdempotencyKey } from '../../shared/idempotencyKey';

type Status = 'idle' | 'submitting' | 'unknown' | 'rejected' | 'sent';

/** InvitationForm предлагает только UX-допустимые роли; backend RBAC остаётся authority. */
export function InvitationForm({ organizationID, csrfToken, roles, onLockChange, onClose }: {
  organizationID: string;
  csrfToken: string;
  roles: InvitationRole[];
  onLockChange: (locked: boolean) => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<InvitationRole>(roles.includes('CustomerOperator') ? 'CustomerOperator' : roles[0] ?? 'CustomerViewer');
  const [pending, setPending] = useState<CreateInvitationInput | null>(null);
  const [status, setStatus] = useState<Status>('idle');
  const locked = pending !== null || status === 'submitting';

  if (roles.length === 0) return null;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status === 'submitting' || !pending && (!email.trim() || !roles.includes(role))) return;
    const input = pending ?? { email: email.trim(), role, idempotencyKey: newIdempotencyKey(), csrfToken };
    setPending(input); setStatus('submitting'); onLockChange(true);
    try {
      await createInvitation(organizationID, input);
      setEmail(''); setPending(null); setStatus('sent'); onLockChange(false);
    } catch (error) {
      // После неизвестного исхода замораживаем полный input и повторяем тот же key/body.
      if (error instanceof Error && error.message === 'INVITATION_REJECTED') {
        setPending(null); setStatus('rejected'); onLockChange(false);
      } else setStatus('unknown');
    }
  };

  return <section className="card" id="team-invitation" aria-labelledby="invitation-title">
    <div className="card-head"><h2 id="invitation-title">{t('team.newInvite')}</h2></div>
    <form className="team-invitation-form" onSubmit={(event) => void submit(event)}>
      <div className="field"><label className="field-label" htmlFor="team-invite-email">{t('invitations.email')}</label><input id="team-invite-email" aria-describedby="team-invite-hint" className="input" type="email" value={email} onChange={(event) => { setEmail(event.target.value); setStatus('idle'); }} maxLength={320} required disabled={locked} autoComplete="email" /><span id="team-invite-hint" className="card-note">{t('invitations.description')}</span></div>
      <fieldset className="team-role-options" disabled={locked}><legend className="field-label">{t('invitations.role')}</legend>
        <div className="team-role-grid">{roles.map((item) => <label key={item} className="team-role-option"><input type="radio" name="invitation-role" value={item} checked={role === item} onChange={() => { setRole(item); setStatus('idle'); }} /><span><strong>{t('roles.' + item)}</strong><span className="card-note">{t('team.roleDescriptions.' + item)}</span></span></label>)}</div>
      </fieldset>
      {status === 'unknown' && <p className="form-alert" role="alert">{t('team.inviteUnknown')}</p>}
      {status === 'rejected' && <p className="form-alert" role="alert">{t('team.inviteRejected')}</p>}
      {status === 'sent' && <p role="status">{t('invitations.sent')}</p>}
      <div className="team-invitation-actions"><button className="platform-primary-action" disabled={status === 'submitting'}>{t(status === 'submitting' ? 'invitations.submitting' : pending ? 'team.inviteRetry' : 'invitations.send')}</button><button type="button" className="platform-secondary-action" disabled={locked} onClick={onClose}>{t('team.cancelInvite')}</button></div>
    </form>
  </section>;
}
