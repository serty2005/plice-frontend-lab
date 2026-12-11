import { useState } from 'react';
import type { Membership } from './api';
import type { LoadState } from './OrganizationsWorkspace';
import { InvitationForm } from '../invitations/InvitationForm';
import type { InvitationRole } from '../invitations/api';
import { StatusBadge } from '../../shared/StatusBadge';
import { useI18n } from '../../shared/i18n/I18nProvider';

// Описательная таблица membership.go; действия авторизуются только caller_permissions.
const customerRoles = ['CustomerViewer', 'CustomerOperator', 'CustomerAdmin'] as const;
const capabilities: Array<[string, boolean, boolean, boolean]> = [
  ['view', true, true, true], ['cloud', false, true, true],
  ['update', false, true, true], ['restartBackup', false, true, true],
  ['license', false, true, true], ['create', false, false, true],
  ['releaseRestore', false, false, true], ['diagnostics', false, false, true],
  ['members', false, false, true], ['decommission', false, false, true],
];

/** TeamPage показывает реальные active memberships, описание прав и создание приглашения. */
export function TeamPage({ organizationID, organizationName, userID, csrfToken, memberships, roles }: {
  organizationID: string;
  organizationName: string;
  userID: string;
  csrfToken: string;
  memberships: LoadState<Membership[]>;
  roles: InvitationRole[];
}) {
  const { t } = useI18n();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteLocked, setInviteLocked] = useState(false);
  return <section className="page team-page" aria-labelledby="team-title">
    <div className="page-head">
      <div><h1 id="team-title">{t('nav.team')}</h1><p className="page-lead">{t('team.lead', { organization: organizationName })}</p></div>
      {roles.length > 0 && <button type="button" className="platform-primary-action" aria-expanded={inviteOpen} aria-controls="team-invitation" disabled={inviteLocked} onClick={() => setInviteOpen(!inviteOpen)}>{t(inviteOpen ? 'team.closeInvite' : 'team.openInvite')}</button>}
    </div>
    {inviteOpen && <InvitationForm organizationID={organizationID} csrfToken={csrfToken} roles={roles} onLockChange={setInviteLocked} onClose={() => setInviteOpen(false)} />}
    <section className="card" aria-labelledby="memberships-title">
      <div className="card-head"><h2 id="memberships-title">{t('memberships.title')}</h2>{memberships.status === 'ready' && <span className="card-note">{t('team.memberCount', { count: memberships.value.length })}</span>}</div>
      {memberships.status === 'loading' && <p className="card-empty" role="status">{t('memberships.loading')}</p>}
      {memberships.status === 'error' && <p className="card-empty" role="alert">{t('memberships.unavailable')}</p>}
      {memberships.status === 'ready' && memberships.value.length === 0 && <p className="card-empty">{t('memberships.empty')}</p>}
      {memberships.status === 'ready' && memberships.value.length > 0 && <div className="team-table-scroll"><table className="team-table team-members">
        <caption className="visually-hidden">{t('memberships.title')}</caption>
        <thead><tr><th scope="col">{t('invitations.email')}</th><th scope="col">{t('memberships.roles')}</th><th scope="col">{t('team.status')}</th></tr></thead>
        <tbody>{memberships.value.map((member) => <tr key={member.userId}>
          <td><div className="team-member"><span className="team-avatar" aria-hidden="true">{member.email?.slice(0, 2).toUpperCase() || '—'}</span><span><strong>{member.email || t('team.emailMissing')}</strong>{member.userId === userID && <span className="team-self">{t('team.you')}</span>}</span></div></td>
          <td>{member.roles.map((role) => t(`roles.${role}`)).join(', ')}</td>
          <td><StatusBadge tone="success" label={t('team.active')} /></td>
        </tr>)}</tbody>
      </table></div>}
    </section>
    <section className="card" aria-labelledby="team-rights-title">
      <div className="card-head"><div><h2 id="team-rights-title">{t('team.rights')}</h2><p className="card-note">{t('team.rightsHint')}</p></div></div>
      <div className="team-table-scroll" tabIndex={0} role="region" aria-label={t('team.rights')}><table className="team-table team-rights">
        <caption className="visually-hidden">{t('team.rights')}</caption>
        <thead><tr><th scope="col">{t('team.capability')}</th>{customerRoles.map((role) => <th scope="col" key={role}>{t('roles.' + role)}</th>)}</tr></thead>
        <tbody>{capabilities.map(([key, ...allowed]) => <tr key={key}><th scope="row">{t('team.capabilities.' + key)}</th>{allowed.map((value, index) => <td key={customerRoles[index]}><span className={value ? 'team-allowed' : 'team-denied'} role="img" aria-label={t(value ? 'team.yes' : 'team.no')}>{value ? '✓' : '—'}</span></td>)}</tr>)}</tbody>
      </table></div>
      <p className="card-foot card-note">{t('team.platformRoles')}</p>
    </section>
    <aside className="card team-support"><strong>{t('team.supportTitle')}</strong><p className="card-note">{t('team.supportHint')}</p></aside>
  </section>;
}
