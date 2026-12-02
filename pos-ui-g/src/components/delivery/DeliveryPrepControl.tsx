import { Clock } from 'lucide-react';
import { useState } from 'react';
import type { createApiClient } from '../../shared/api/client';
import { ApiError, nextCommandId } from '../../shared/api/client';
import { deliveryPrepCommandSchema, type DeliveryPrepCommand, type DeliverySettings } from '../../shared/api/deliverySchemas';
import { useInfoCenter } from '../../context/InfoCenterContext';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { PosButton, PosDialog } from '../../shared/ui';
import { deliveryErrorKey } from './deliveryErrors';

const fieldClass = 'w-full min-h-12 rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)] px-3 py-2';

// Неизвестный исход живёт только в текущей вкладке: повтор использует исходный CAS и command_id.
function readPending(key: string): DeliveryPrepCommand | null {
  try { const parsed = deliveryPrepCommandSchema.safeParse(JSON.parse(sessionStorage.getItem(key) ?? 'null')); return parsed.success ? parsed.data : null; } catch { return null; }
}

/** DeliveryPrepControl меняет только прибавку новым ASAP; принятые заказы backend сохраняет. */
export function DeliveryPrepControl({ api, settings, allowed, nowMs, storageKey, onChanged }: {
  api: Pick<ReturnType<typeof createApiClient>, 'setDeliveryPrep'>; settings: DeliverySettings | null;
  allowed: boolean; nowMs: number; storageKey: string; onChanged: () => Promise<void>;
}) {
  const { t } = useI18n();
  const { pushNotification } = useInfoCenter();
  const [open, setOpen] = useState(false);
  const [extra, setExtra] = useState('');
  const [duration, setDuration] = useState('');
  const [reason, setReason] = useState('');
  const [pending, setPending] = useState(() => readPending(storageKey));
  const [busy, setBusy] = useState(false);
  const [errorKey, setErrorKey] = useState('');
  const state = settings?.prep_override;
  const active = state && nowMs >= Date.parse(state.set_at) && nowMs < Date.parse(state.expires_at) ? state.extra_minutes : 0;
  const maxExtra = settings?.alerts.prep_override_max_extra_minutes;
  const maxDuration = settings?.alerts.prep_override_max_duration_minutes;
  const available = settings?.published && maxExtra != null && maxDuration != null;
  const valid = available && Number.isInteger(Number(extra)) && Number(extra) > 0 && Number(extra) <= maxExtra && Number.isInteger(Number(duration)) && Number(duration) > 0 && Number(duration) <= maxDuration && !!reason.trim();
  const submit = async (clear: boolean) => {
    const command = pending ?? { command_id: nextCommandId('delivery-preparation'), expected_version: state?.version ?? 0, extra_minutes: clear ? 0 : Number(extra), duration_minutes: clear ? 0 : Number(duration), reason: reason.trim() };
    // Сохранение до отправки предотвращает новый command_id после закрытия раздела.
    try { sessionStorage.setItem(storageKey, JSON.stringify(command)); } catch { setErrorKey('delivery.preparation.storageFailed'); return; }
    setPending(command); setBusy(true); setErrorKey('');
    try {
      await api.setDeliveryPrep(command);
      sessionStorage.removeItem(storageKey); setPending(null); setOpen(false); setReason('');
      pushNotification({ id: command.command_id, level: 'success', scope: 'shell', page: 'delivery', source: 'delivery', title: t('delivery.preparation.title'), message: t('delivery.preparation.saved') });
      await onChanged();
    } catch (cause) {
      // Только status 0 оставляет неопределённую команду; backend rejection разрешает новый ввод.
      if (cause instanceof ApiError && cause.status !== 0) { sessionStorage.removeItem(storageKey); setPending(null); void onChanged(); }
      setErrorKey(cause instanceof ApiError && cause.status === 0 ? 'delivery.preparation.unknown' : deliveryErrorKey(cause));
    } finally { setBusy(false); }
  };
  if (!allowed && !active) return null;
  return <>
    <PosButton id="delivery-preparation" size="sm" aria-label={active ? t('delivery.preparation.active', { minutes: active }) : t('delivery.preparation.title')} icon={!active ? <Clock size={18} /> : undefined} variant={active ? 'primary' : 'secondary'} disabled={!allowed} onClick={() => setOpen(true)}>{active ? t('delivery.preparation.active', { minutes: active }) : <span className="hidden sm:inline">{t('delivery.preparation.title')}</span>}</PosButton>
    {open && <PosDialog isOpen title={t('delivery.preparation.title')} onClose={() => { if (!busy) setOpen(false); }} footer={<div className="flex flex-wrap gap-2">
      {active > 0 && !pending && <PosButton disabled={busy || !reason.trim()} onClick={() => void submit(true)}>{t('delivery.preparation.clear')}</PosButton>}
      <PosButton disabled={busy || (!pending && !valid)} onClick={() => void submit(false)}>{t(busy ? 'common.saving' : pending ? 'delivery.preparation.resolve' : 'common.save')}</PosButton>
    </div>}>
      <div className="space-y-3">
        <p className="text-sm text-[var(--pos-text-muted)]">{t('delivery.preparation.help')}</p>
        {errorKey && (!pending || errorKey !== 'delivery.preparation.unknown') && <p role="alert">{t(errorKey)}</p>}
        {pending ? <p role="status">{t(busy ? 'common.saving' : 'delivery.preparation.unknown')}</p> : <>
          {!available && <p role="status">{t('delivery.preparation.unpublished')}</p>}
          <label className="block">{t('delivery.preparation.extra')}<input className={fieldClass} type="number" min="1" max={maxExtra ?? undefined} value={extra} disabled={busy || !available} onChange={event => setExtra(event.target.value)} /></label>
          <label className="block">{t('delivery.preparation.duration')}<input className={fieldClass} type="number" min="1" max={maxDuration ?? undefined} value={duration} disabled={busy || !available} onChange={event => setDuration(event.target.value)} /></label>
          <label className="block">{t('delivery.preparation.reason')}<input className={fieldClass} value={reason} maxLength={1000} disabled={busy} onChange={event => setReason(event.target.value)} /></label>
        </>}
      </div>
    </PosDialog>}
  </>;
}
