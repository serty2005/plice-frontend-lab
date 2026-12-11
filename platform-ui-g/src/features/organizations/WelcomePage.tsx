import { newIdempotencyKey } from '../../shared/idempotencyKey';
import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { createFirstOrganization, type Organization } from './api';
import { LanguageMenu, initialsOf } from '../../app/ShellMenus';
import { PliceMark } from '../../shared/brand/PliceMark';
import { StatusBadge } from '../../shared/StatusBadge';
import { useI18n } from '../../shared/i18n/I18nProvider';

/** WelcomePage — первый экран подтверждённого пользователя без организаций: шаг «Компания»
 * перед мастером запуска сервера. Передаёт только название и retry identity; actor, verified
 * email и роль CustomerAdmin назначает сервер. */
export function WelcomePage({ csrfToken, email, emailVerified, onCreated, onSignOut, signingOut, children }: {
  csrfToken: string;
  email: string;
  emailVerified: boolean;
  onCreated: (organization: Organization) => void;
  onSignOut: () => void;
  signingOut: boolean;
  /** Слот для принятия приглашения: оно важнее создания собственной организации. */
  children?: ReactNode;
}) {
  const { t } = useI18n();
  const nameID = useId();
  const [name, setName] = useState('');
  const [pending, setPending] = useState<{ name: string; idempotencyKey: string } | null>(null);
  const [status, setStatus] = useState<'idle' | 'submitting' | 'unknown' | 'rejected'>('idle');

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim() || status === 'submitting') return;
    const input = pending ?? { name: name.trim(), idempotencyKey: newIdempotencyKey() };
    setPending(input);
    setStatus('submitting');
    try {
      onCreated(await createFirstOrganization({ ...input, csrfToken }));
    } catch (error) {
      // Неизвестный исход сохраняет точное тело и ключ; авторитетный отказ разрешает исправление.
      if (error instanceof Error && error.message === 'ORGANIZATION_BOOTSTRAP_REJECTED') {
        setPending(null);
        setStatus('rejected');
      } else {
        setStatus('unknown');
      }
    }
  };

  const steps: Array<[string, string]> = [['welcome.step1Title', 'welcome.step1Text'], ['welcome.step2Title', 'welcome.step2Text'], ['welcome.step3Title', 'welcome.step3Text']];

  return (
    <div className="welcome">
      <section className="welcome-intro" aria-labelledby="welcome-headline">
        <span className="sidebar-brand"><PliceMark className="sidebar-brand-mark" />{t('app.productName')}</span>
        <div className="welcome-copy">
          <h1 id="welcome-headline">{t('welcome.headline')}</h1>
          <p>{t('welcome.lead')}</p>
        </div>
        <ol className="welcome-steps">
          {steps.map(([title, text], index) => (
            <li key={title} className={index === 0 ? 'current' : undefined}>
              <span className="welcome-step-number" aria-hidden="true">{index + 1}</span>
              <span><strong>{t(title)}</strong><span>{t(text)}</span></span>
            </li>
          ))}
        </ol>
      </section>

      <section className="welcome-main" aria-labelledby="welcome-title">
        <div className="welcome-language"><LanguageMenu /></div>
        <div className="welcome-panel">
          {children}
          <div className="welcome-heading">
            <p className="welcome-chip"><span>{t('welcome.stepChip')}</span> {t('welcome.stepLabel')}</p>
            <h2 id="welcome-title">{t('welcome.title')}</h2>
            <p className="wizard-lead">{t('welcome.description')}</p>
          </div>
          {emailVerified ? (
            <form className="welcome-form" onSubmit={(event) => void submit(event)}>
              <div className="field">
                <label className="field-label" htmlFor={nameID}>{t('organizations.name')}</label>
                <input id={nameID} className="input input-lg" value={name} onChange={(event) => setName(event.target.value)} maxLength={160} required disabled={pending !== null} autoComplete="organization" aria-describedby={`${nameID}-hint`} />
                <span id={`${nameID}-hint`} className="hint">{t('welcome.nameHint')}</span>
              </div>
              {status === 'unknown' && <p className="form-alert" role="alert">{t('organizations.bootstrapUnknown')}</p>}
              {status === 'rejected' && <p className="form-alert" role="alert">{t('organizations.bootstrapUnavailable')}</p>}
              <button className="platform-primary-action button-lg" disabled={status === 'submitting' || !name.trim()}>
                {status === 'submitting' ? t('organizations.bootstrapSubmitting') : t(pending ? 'organizations.bootstrapRetry' : 'welcome.continue')}
              </button>
            </form>
          ) : <p className="form-alert" role="status">{t('organizations.verifyEmailFirst')}</p>}
          <div className="welcome-identity">
            <span className="av av-sm" aria-hidden="true">{initialsOf(email)}</span>
            <span className="welcome-identity-text">
              <span className="profile-email">{email}</span>
              <StatusBadge tone={emailVerified ? 'success' : 'warning'} label={emailVerified ? t('session.verified') : t('session.notVerified')} />
            </span>
            <button type="button" className="link-button" onClick={onSignOut} disabled={signingOut}>{signingOut ? t('session.signingOut') : t('session.signOut')}</button>
          </div>
          <p className="hint">{t('welcome.adminNote')}</p>
        </div>
      </section>
    </div>
  );
}
