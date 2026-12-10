import type { ImplementationStage } from './api';
import { buildLaunchProgress, type LaunchStep } from './launchSteps';
import { useI18n } from '../../shared/i18n/I18nProvider';

const stepIcons: Record<LaunchStep['status'], string> = {
  complete: 'm5 12.5 4.5 4.5L19 7.5',
  in_progress: 'M12 7v5l3 2',
  pending: 'M8 12h8',
  blocked: 'M12 7v6M12 17h.01',
};

/** LaunchProgress показывает пять шагов запуска сервера человеческим языком. Источник —
 * только server projection: ETA, «готово» и действия клиента не вычисляются локально. */
export function LaunchProgress({ stages, canRequestLicense, onRequestLicense }: { stages: ImplementationStage[]; canRequestLicense: boolean; onRequestLicense?: () => void }) {
  const { locale, t } = useI18n();
  const progress = buildLaunchProgress(stages, canRequestLicense);
  const licenseStep = progress.steps.find((step) => step.id === 'license');
  const formatTime = (value: string) => new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
  const percent = Math.round((progress.completed / progress.steps.length) * 100);

  return (
    <section className="launch-progress card" aria-labelledby="launch-progress-title">
      {licenseStep?.actor === 'customer' && (
        <div className="launch-action" role="status">
          <span className="dot-ic dot-warn" aria-hidden="true"><svg className="ic" viewBox="0 0 24 24"><path d="M12 4 2.8 19.5h18.4z" /><path d="M12 10v4.5M12 17.3h.01" /></svg></span>
          <div className="launch-action-text">
            <strong>{t('launch.licenseActionTitle')}</strong>
            <span>{t('launch.licenseActionText')}</span>
          </div>
          {onRequestLicense && <button type="button" className="platform-primary-action" onClick={onRequestLicense}>{t('launch.licenseActionButton')}</button>}
        </div>
      )}
      {licenseStep?.actor === 'admin' && <p className="launch-action launch-action-muted" role="status">{t('launch.licenseWaitAdmin')}</p>}

      <div className="launch-head">
        <div>
          <h3 id="launch-progress-title">{t('launch.title')}</h3>
          <p className="launch-hint">{t('launch.closeHint')}</p>
        </div>
        {progress.current && <span className="launch-step-of">{t('launch.stepOf', { current: progress.current, total: progress.steps.length })}</span>}
      </div>
      <div className="launch-bar" role="progressbar" aria-label={t('launch.progressLabel')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}><i style={{ width: `${percent}%` }} /></div>

      <ol className="launch-steps">
        {progress.steps.map((step) => (
          <li key={step.id} className="launch-step" data-status={step.status} aria-current={progress.current !== undefined && progress.steps[progress.current - 1] === step ? 'step' : undefined}>
            <span className={`dot-ic dot-${step.status}`} aria-hidden="true">
              {step.status === 'in_progress' ? <span className="spin" /> : <svg className="ic" viewBox="0 0 24 24"><path d={stepIcons[step.status]} /></svg>}
            </span>
            <div className="launch-step-body">
              <div className="launch-step-title">
                <strong>{t(`launch.steps.${step.id}.title`)}</strong>
                <span className={`launch-chip launch-chip-${step.status}`}>{t(`launch.statuses.${step.status}`)}</span>
                {step.status !== 'complete' && step.actor !== 'platform' && <span className="launch-chip launch-chip-actor">{t(`launch.actors.${step.actor}`)}</span>}
                {step.observedAt && <time dateTime={step.observedAt}>{formatTime(step.observedAt)}</time>}
              </div>
              <p>{t(`launch.steps.${step.id}.text`)}</p>
              {step.status === 'blocked' && step.problem && <p className="launch-step-problem">{t(`implementationEvidence.${step.problem.evidenceCode}`)}</p>}
            </div>
          </li>
        ))}
      </ol>
      <p className="launch-after">{t('launch.afterLaunch')}</p>
    </section>
  );
}
