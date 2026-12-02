import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../features/auth/useAuth';
import { useTerminal } from '../features/terminal/useTerminal';
import { useInfoCenter } from '../context/InfoCenterContext';
import { runtimeOperationKey } from '../context/featureProviderHelpers';
import { useI18n } from '../shared/i18n/I18nProvider';
import { PosBanner } from '../shared/ui';
import { Lock } from 'lucide-react';
import { TouchKeyboard } from '../shared/keyboard/TouchKeyboard';
import { maxPinLength, pinIndicatorCount, shouldAttemptPinLogin } from './pinInput';
import { TerminalPreferences } from './TerminalPreferences';
import { PliceWordmark } from '../shared/brand/PliceBrand';

// Секунды до конца PIN rate-limit блокировки, пересчитывается раз в секунду
// от pinRateLimitedUntil (epoch ms) из POSFeatureProviders. 0, если блокировки нет
// или она уже истекла — используется как единственный источник истины для UI,
// без отдельного локального стейта "заблокировано/нет".
function useRateLimitCountdown(rateLimitedUntil: number | null): number {
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (!rateLimitedUntil) {
      setSecondsLeft(0);
      return undefined;
    }
    const tick = () => setSecondsLeft(Math.max(0, Math.ceil((rateLimitedUntil - Date.now()) / 1000)));
    tick();
    const intervalId = window.setInterval(tick, 1000);
    return () => window.clearInterval(intervalId);
  }, [rateLimitedUntil]);

  return secondsLeft;
}

export const PinLogin: React.FC = () => {
  const { pinLogin, pinRateLimitedUntil, pinLoginRejected } = useAuth();
  const { appVersion, startupStatus } = useTerminal();
  const { notifications } = useInfoCenter();
  const { t } = useI18n();
  const [pin, setPin] = useState<string>('');
  const lastAttemptRef = useRef<string>('');
  const rateLimitSecondsLeft = useRateLimitCountdown(pinRateLimitedUntil);
  const rateLimited = rateLimitSecondsLeft > 0;
  // До входа shell не смонтирован: показываем его безопасный auth incident здесь.
  // PIN_INVALID не создаёт incident и не прерывает ввод более длинного PIN.
  const authFailure = notifications.find(notification => notification.kind === 'incident' && runtimeOperationKey(notification.title) === 'authFailed');

  // Очищаем набранный PIN, как только попадаем в блокировку — повторные
  // нажатия во время countdown не должны копиться и уходить в API по её истечении.
  useEffect(() => {
    if (rateLimited) setPin('');
  }, [rateLimited]);

  // Pre-auth блокировки: без активной точки продаж этого Edge и без активных
  // сотрудников ресторана вход по PIN не имеет смысла — клавиатура выключена.
  // Пока startup status еще не загружен, не блокируем (offline-терпимость).
  const bootstrapBlocked = startupStatus != null && !startupStatus.bootstrap_ready;
  const salesPointBlocked = startupStatus != null && !startupStatus.sales_point_ready;
  const employeesBlocked = startupStatus != null && startupStatus.sales_point_ready && !startupStatus.employees_ready;
  const inputBlocked = bootstrapBlocked || salesPointBlocked || employeesBlocked || rateLimited;

  const edgeVersion = startupStatus?.edge_version || appVersion;
  const cloudVersion = startupStatus?.cloud_version || t('common.notAvailable');

  // Длина PIN сотрудника варьируется (4-12 символов) — попытка входа уходит сразу
  // на каждый новый символ по достижении минимальной длины, без debounce и без
  // блокировки клавиатуры. Промежуточные неверные попытки (это ожидаемо, пока
  // сотрудник не допечатал более длинный PIN) не показывают ошибку и не мешают
  // вводу; при совпадении PIN usePOS сам переключает на экран сотрудника.
  const attemptPinLogin = useCallback((candidate: string) => {
    if (!shouldAttemptPinLogin(candidate, lastAttemptRef.current)) return;
    lastAttemptRef.current = candidate;
    void pinLogin(candidate);
  }, [pinLogin]);

  const handlePinChange = (next: string) => {
    if (inputBlocked) return;
    setPin(next);
    attemptPinLogin(next);
  };

  return (
    <div className="pos-preauth fixed inset-0 z-50 flex flex-col bg-[var(--pos-bg)] text-[var(--pos-text-primary)]">
      <header className="flex items-center justify-between gap-4 flex-wrap shrink-0">
        <PliceWordmark className="text-2xl" markClassName="h-10 w-9" />
        <TerminalPreferences />
      </header>
      <main className="pos-pin-layout">
        <section className="min-w-0 text-center lg:text-left">
          <h1 className="text-2xl lg:text-4xl font-semibold tracking-tight">{t('auth.pinTitle')}</h1>
          <p className="mt-3 text-base text-[var(--pos-text-muted)] max-w-md mx-auto lg:mx-0">{t('auth.pinSessionCopy')}</p>
        </section>
        <section className="pos-pin-keypad rounded-[var(--pos-radius-panel)] border border-[var(--pos-border)] bg-[var(--pos-surface)] p-4 sm:p-6">
          <div className="flex flex-wrap justify-center gap-2 mb-4" aria-label={t('auth.enterPin')}>
            {Array.from({ length: pinIndicatorCount(pin) }, (_, pos) => (
              <span key={pos} className={`w-3 h-3 rounded-full border ${pin.length > pos ? 'border-[var(--pos-action-primary)] bg-[var(--pos-action-primary)]' : 'border-[var(--pos-border-strong)]'}`} />
            ))}
          </div>
          <div className="min-h-12 flex items-center justify-center mb-3 text-center">
            {rateLimited ? <PosBanner type="warning" message={`${t('auth.rateLimitedTitle')}. ${t('auth.rateLimitedCopy', { seconds: rateLimitSecondsLeft })}`} />
              : inputBlocked ? <PosBanner type="warning" message={bootstrapBlocked ? t('auth.bootstrapPending') : salesPointBlocked ? t('auth.noSalesPoint') : t('auth.noEmployees')} />
                : authFailure ? <PosBanner type={authFailure.level} message={`${authFailure.title}. ${authFailure.message}`} />
                : <div className="flex items-center gap-2 text-sm text-[var(--pos-text-muted)]"><Lock className="w-4 h-4" /><span>{t('auth.enterPin')}</span></div>}
          </div>
          {pinLoginRejected && !inputBlocked && !authFailure ? (
            <p role="status" className="mb-3 text-center text-sm text-[var(--pos-text-muted)]">
              {t('auth.pinRejected')} {t('auth.staffSyncHint')}
            </p>
          ) : null}
          <TouchKeyboard kind="pin" value={pin} onValueChange={handlePinChange} maxLength={maxPinLength} disabled={inputBlocked} className="w-full" />
        </section>
      </main>
      <footer className="flex flex-wrap justify-between gap-2 text-xs text-[var(--pos-text-muted)] shrink-0">
        <span id="pin-edge-version">{t('auth.posVersion')}: {edgeVersion}</span>
        <span id="pin-cloud-version">{t('auth.cloudVersion')}: {cloudVersion}</span>
      </footer>
    </div>
  );
};
