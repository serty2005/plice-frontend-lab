import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../../features/auth/useAuth';
import { useExchange } from '../../features/exchange/useExchange';
import { useInfoCenter } from '../../context/InfoCenterContext';
import { createApiClient } from '../../shared/api/client';
import type { WorklistItem } from '../../shared/api/deliverySchemas';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { itemKey, readTracker, trackNewOrders, type NewOrderTracker } from './newOrderTracker';

const FALLBACK_REFRESH_MS = 30_000;
const REFRESH_DEBOUNCE_MS = 250;
const soundKey = 'mh-pos.delivery.sound';
let audio: AudioContext | null = null;

/** Разблокировка аудио происходит на настоящем пользовательском жесте, включая PIN-вход. */
export function unlockDeliveryAudio() {
  try {
    audio ??= new AudioContext();
    void audio.resume().catch(() => {});
  } catch { /* Визуальный сигнал работает и без Web Audio. */ }
}
function preferences(kds: boolean): { enabled: boolean; volume: number } {
  try {
    const saved = JSON.parse(localStorage.getItem(soundKey) || 'null');
    if (saved && typeof saved.enabled === 'boolean' && Number.isFinite(saved.volume)) {
      return { enabled: saved.enabled, volume: Math.max(0, Math.min(1, saved.volume)) };
    }
  } catch { /* Значение по умолчанию относится только к оформлению терминала. */ }
  return { enabled: !kds, volume: 0.5 };
}
function playSignal(volume: number) {
  if (!audio || audio.state !== 'running') return;
  try {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.frequency.value = 880;
    gain.gain.setValueAtTime(volume, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.4);
    oscillator.connect(gain); gain.connect(audio.destination);
    oscillator.start(); oscillator.stop(audio.currentTime + 0.4);
  } catch { /* Блокировка браузером не отменяет уведомление. */ }
}

/** Локальные настройки звука не содержат данных заказа и доступны в настройках терминала. */
export function DeliverySoundPreferences() {
  const { t } = useI18n();
  const [value, setValue] = useState(() => preferences(false));
  const save = (next: typeof value) => {
    setValue(next);
    try { localStorage.setItem(soundKey, JSON.stringify(next)); } catch { /* Настройка остаётся в текущей вкладке. */ }
  };
  return <section className="space-y-3 rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)] p-4">
    <h3 className="text-sm font-semibold">{t('delivery.notifications.soundTitle')}</h3>
    <label className="flex min-h-12 items-center gap-3"><input type="checkbox" checked={value.enabled}
      onChange={(event) => save({ ...value, enabled: event.target.checked })} />{t('delivery.notifications.soundEnabled')}</label>
    <label className="flex min-h-12 flex-wrap items-center gap-3">{t('delivery.notifications.volume')}
      <input aria-label={t('delivery.notifications.volume')} type="range" min="0" max="1" step="0.1" value={value.volume}
        onChange={(event) => save({ ...value, volume: Number(event.target.value) })} /></label>
  </section>;
}

/** Наблюдение живёт в оболочке POS: пагинация целиком, SSE, резервный опрос и возврат фокуса сходятся в один снимок. */
export function useDeliveryNotifications(enabled: boolean, kds: boolean) {
  const { authSnapshot } = useAuth();
  const { subscribeInvalidation } = useExchange();
  const { pushNotification, acknowledgeNotification, allNotifications } = useInfoCenter();
  const { t } = useI18n();
  const api = useMemo(() => createApiClient(() => authSnapshot), [authSnapshot]);
  const storageKey = `mh-pos.delivery.seen.${authSnapshot.nodeDeviceId}.${authSnapshot.restaurantId}.${authSnapshot.clientDeviceId}`;
  const [unread, setUnread] = useState<string[]>([]);
  const tracker = useRef<NewOrderTracker>({ seen: [], unread: [] });
  const options = useRef({ kds, t, pushNotification, acknowledgeNotification, allNotifications });
  options.current = { kds, t, pushNotification, acknowledgeNotification, allNotifications };
  const persist = useCallback(() => {
    setUnread(tracker.current.unread);
    try { sessionStorage.setItem(storageKey, JSON.stringify(tracker.current)); } catch { /* Без хранилища дедуп действует в памяти. */ }
  }, [storageKey]);
  const markOpened = useCallback((kind: 'intake' | 'fulfillment', id: string, orderId = '') => {
    const key = `${kind}:${id}`;
    tracker.current = { ...tracker.current, unread: tracker.current.unread.filter((entry) => entry !== key) };
    acknowledgeNotification(`delivery-new:${key}:${orderId}`);
    persist();
  }, [acknowledgeNotification, persist]);

  useEffect(() => {
    setUnread([]);
    if (!enabled) return;
    tracker.current = readTracker(sessionStorage, storageKey);
    let initial = true;
    let disposed = false;
    let running = false;
    let again = false;
    let timer: number | undefined;
    const refresh = async () => {
      if (running) { again = true; return; }
      running = true;
      try {
        const items: WorklistItem[] = [];
        let cursor: string | undefined;
        do {
          const page = await api.getDeliveryWorklist({ cursor, limit: 100 });
          items.push(...page.items);
          cursor = page.next_cursor;
        } while (cursor && !disposed);
        if (disposed) return;
        const result = trackNewOrders(tracker.current, items, initial);
        tracker.current = result.tracker;
        initial = false;
        persist();
        const current = options.current;
        // Обработанная на другом терминале заявка снимает и счётчик, и прежний тост.
        for (const notification of current.allNotifications) {
          if (notification.source !== 'delivery-new' || notification.acknowledged) continue;
          const [, kind, id] = notification.key.split(':');
          if (!result.tracker.unread.includes(`${kind}:${id}`)) current.acknowledgeNotification(notification.id);
        }
        for (const item of result.fresh) current.pushNotification({
          id: `delivery-new:${itemKey(item)}:${item.order_id ?? ''}`, kind: 'business', scope: 'shell',
          level: 'success', source: 'delivery-new', title: current.t('delivery.notifications.newOrder'),
          message: current.t('delivery.notifications.openHint'),
        });
        const sound = preferences(current.kds);
        if (result.fresh.length && sound.enabled) playSignal(sound.volume);
      } catch { /* Сбой чтения не отмечает заказ увиденным; следующий снимок повторит сверку. */ }
      finally {
        running = false;
        if (again && !disposed) { again = false; void refresh(); }
      }
    };
    const schedule = () => {
      if (timer !== undefined) return;
      timer = window.setTimeout(() => { timer = undefined; void refresh(); }, REFRESH_DEBOUNCE_MS);
    };
    void refresh();
    const unsubscribe = subscribeInvalidation(['delivery', 'all'], schedule);
    const fallback = window.setInterval(schedule, FALLBACK_REFRESH_MS);
    const focus = () => { if (document.visibilityState !== 'hidden') schedule(); };
    window.addEventListener('focus', focus);
    document.addEventListener('visibilitychange', focus);
    return () => {
      disposed = true; unsubscribe(); window.clearInterval(fallback); window.clearTimeout(timer);
      window.removeEventListener('focus', focus); document.removeEventListener('visibilitychange', focus);
    };
  }, [api, enabled, persist, storageKey, subscribeInvalidation]);
  return { unread, markOpened };
}
