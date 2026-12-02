import { useEffect, useRef, useState } from 'react';

import { useAuth } from '../../features/auth/useAuth';
import { useOrder } from '../../features/order/useOrder';
import type { GuestProfile, GuestVisitPage } from '../../shared/api/schemas';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { intlLocale } from '../../shared/dateTime';
import { PosButton, PosTouchInput } from '../../shared/ui';
import { permissions } from '../../types';

type Props = {
  isOpen: boolean;
  orderId?: string;
  orderGuestId?: string;
  onLinked?: () => void;
  onDirtyChange?: (dirty: boolean) => void;
  onBusyChange?: (busy: boolean) => void;
};

/** Контактная база guests и подтверждённая история Cloud для оператора POS. */
export function GuestDirectoryPanel(props: Props) {
  const { currentOperator, entitlements, authSnapshot } = useAuth();
  const canView = currentOperator?.permissions.includes(permissions.GUESTS_VIEW) === true;
  const canManage = currentOperator?.permissions.includes(permissions.GUESTS_MANAGE) === true;
  const scope = JSON.stringify([authSnapshot, currentOperator?.id, canView, canManage]);
  return props.isOpen && entitlements.guests === true && (canView || canManage) ? <GuestDirectoryWorkspace key={scope} {...props} /> : null;
}

function GuestDirectoryWorkspace({ isOpen, orderId, orderGuestId, onLinked, onDirtyChange, onBusyChange }: Props) {
  const { searchGuests, createGuestProfile, getGuestVisits, setOrderGuestProfile } = useOrder();
  const { currentOperator, entitlements } = useAuth();
  const { t, locale } = useI18n();
  const canView = entitlements?.guests === true && currentOperator?.permissions.includes(permissions.GUESTS_VIEW) === true;
  const canManage = entitlements?.guests === true && currentOperator?.permissions.includes(permissions.GUESTS_MANAGE) === true;
  const canLink = Boolean(orderId && orderGuestId && currentOperator?.permissions.includes(permissions.ORDER_ADD_LINE));
  const [query, setQuery] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [profiles, setProfiles] = useState<GuestProfile[]>([]);
  const [nextAfter, setNextAfter] = useState('');
  const [selected, setSelected] = useState<GuestProfile | null>(null);
  const [visits, setVisits] = useState<GuestVisitPage | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [mutationBusy, setMutationBusy] = useState(false);
  const [error, setError] = useState(false);
  const [historyError, setHistoryError] = useState(false);
  const historyRequest = useRef(0);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);

  useEffect(() => {
    onDirtyChange?.(Boolean(name.trim() || phone.trim()));
  }, [name, phone, onDirtyChange]);
  useEffect(() => {
    // Поиск можно закрыть безопасно; запись профиля/привязка должна завершить ответ.
    onBusyChange?.(mutationBusy);
  }, [mutationBusy, onBusyChange]);
  useEffect(() => () => {
    onDirtyChange?.(false);
    onBusyChange?.(false);
  }, [onDirtyChange, onBusyChange]);

  useEffect(() => {
    if (!isOpen || !canView) return;
    let active = true;
    // Новое открытие загружает первую страницу без фильтра. Курсор следующей
    // страницы обязан относиться к тому же запросу, а не к прошлому поиску.
    historyRequest.current++;
    setQuery('');
    setActiveQuery('');
    setSelected(null);
    setVisits(null);
    setHistoryError(false);
    setBusy(true);
    setError(false);
    void searchGuests('').then((page) => {
      if (active) {
        setProfiles(page.items);
        setNextAfter(page.next_after ?? '');
      }
    }).catch(() => {
      if (active) setError(true);
    }).finally(() => {
      if (active) setBusy(false);
    });
    return () => { active = false; historyRequest.current++; };
  }, [isOpen, canView, searchGuests]);

  const search = async () => {
    if (!canView || busy) return;
    setBusy(true);
    setError(false);
    try {
      const page = await searchGuests(query.trim());
      historyRequest.current++;
      setActiveQuery(query.trim());
      setProfiles(page.items);
      setNextAfter(page.next_after ?? '');
      setSelected(null);
      setVisits(null);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  const showMoreProfiles = async () => {
    if (!canView || !nextAfter || busy) return;
    setBusy(true);
    setError(false);
    try {
      const page = await searchGuests(activeQuery, nextAfter);
      setProfiles((previous) => {
        const seen = new Set(previous.map((profile) => profile.id));
        return [...previous, ...page.items.filter((profile) => !seen.has(profile.id))];
      });
      setNextAfter(page.next_after ?? '');
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  const choose = async (profile: GuestProfile) => {
    const request = ++historyRequest.current;
    setSelected(profile);
    setVisits(null);
    setHistoryError(false);
    if (profile.pending_sync) return;
    try {
      const page = await getGuestVisits(profile.id);
      if (historyRequest.current === request) setVisits(page);
    } catch {
      if (historyRequest.current === request) setHistoryError(true);
    }
  };

  const create = async () => {
    if (!canManage || busy || (!name.trim() && !phone.trim())) return;
    setBusy(true);
    setMutationBusy(true);
    setError(false);
    try {
      const profile = await createGuestProfile(name.trim(), phone.trim());
      historyRequest.current++;
      setProfiles((previous) => [profile, ...previous]);
      setSelected(profile);
      setVisits(null);
      setName('');
      setPhone('');
    } catch {
      setError(true);
    } finally {
      setBusy(false);
      setMutationBusy(false);
    }
  };

  const link = async () => {
    if (!selected || !orderId || !orderGuestId || !canLink || busy) return;
    setBusy(true);
    setMutationBusy(true);
    setError(false);
    try {
      await setOrderGuestProfile(orderId, orderGuestId, selected.id, '');
      if (mounted.current) onLinked?.();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
      setMutationBusy(false);
    }
  };

  if (!canView && !canManage) return null;
  return (
    <section className="space-y-4 border-t border-[var(--pos-border)] pt-4 text-sm" aria-label={t('guestDirectory.title')}>
      <h4 className="text-base font-semibold">{t('guestDirectory.title')}</h4>
      {canView && (
        <div className="flex flex-wrap items-end gap-2">
          <label className="min-w-0 flex-1 basis-48 space-y-2">
            <span className="text-sm font-medium text-[var(--pos-text-secondary)]">{t('guestDirectory.searchLabel')}</span>
            <PosTouchInput id="guest-directory-search" label={t('guestDirectory.searchLabel')} keyboardKind="text" value={query} onChange={setQuery} disabled={busy} />
          </label>
          <PosButton type="button" onClick={() => void search()} disabled={busy}>{t('guestDirectory.search')}</PosButton>
        </div>
      )}
      {error && <p role="alert" className="rounded-pos border border-[var(--pos-status-danger)] bg-[var(--pos-danger-soft)] p-3 text-[var(--pos-status-danger)]">{t('guestDirectory.unavailable')}</p>}
      {busy && <p role="status" className="text-sm text-[var(--pos-text-muted)]">{t('common.loading')}</p>}
      {canView && !busy && profiles.length === 0 && !error && <p>{t('guestDirectory.empty')}</p>}
      {canView && profiles.length > 0 && (
        <div className="max-h-64 space-y-2 overflow-y-auto pos-scrollbar-thin">
          {profiles.map((profile) => (
            <button key={profile.id} type="button" className={`block min-h-14 w-full rounded-pos border p-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-[var(--pos-focus-ring)] ${selected?.id === profile.id ? 'border-[var(--pos-action-primary)] bg-[var(--pos-primary-soft)]' : 'border-[var(--pos-border)]'}`} aria-pressed={selected?.id === profile.id} onClick={() => void choose(profile)}>
              <strong className="block text-[15px] font-semibold break-words">{profile.display_name || t('guestDirectory.unnamed')}</strong>
              {profile.contacts[0] && <span className="mt-1 block break-words text-xs text-[var(--pos-text-muted)]">{profile.contacts[0].value}</span>}
              {profile.pending_sync && <span className="mt-1 block break-words text-xs text-[var(--pos-text-muted)]">{t('guestDirectory.pendingSync')}</span>}
            </button>
          ))}
        </div>
      )}
      {canView && nextAfter && <PosButton type="button" onClick={() => void showMoreProfiles()} disabled={busy}>{t('guestDirectory.moreProfiles')}</PosButton>}
      {canView && selected && (
        <div className="space-y-3 border-t border-[var(--pos-border)] pt-4">
          <p className="break-words font-semibold">{selected.display_name || t('guestDirectory.unnamed')}</p>
          {selected.contacts.map((contact, index) => <p className="break-words" key={`${contact.kind}-${index}`}>{contact.value}</p>)}
          {canLink && <PosButton type="button" onClick={() => void link()} disabled={busy}>{t('guestDirectory.link')}</PosButton>}
          <h5 className="font-semibold">{t('guestDirectory.history')}</h5>
          {selected.pending_sync && <p>{t('guestDirectory.pendingHistory')}</p>}
          {historyError && <p role="alert" className="rounded-pos border border-[var(--pos-status-danger)] bg-[var(--pos-danger-soft)] p-3 text-[var(--pos-status-danger)]">{t('guestDirectory.historyUnavailable')}</p>}
          {visits && visits.items.length === 0 && <p>{t('guestDirectory.noVisits')}</p>}
          {visits?.items.map((visit) => <p key={visit.visit_id}>{new Date(visit.last_at).toLocaleString(intlLocale(locale))} · {t('guestDirectory.checkCount', { count: visit.check_count })}</p>)}
          {visits?.next_offset !== undefined && <PosButton type="button" onClick={() => {
            const request = historyRequest.current;
            void getGuestVisits(selected.id, visits.next_offset).then((page) => {
              if (historyRequest.current === request) setVisits({ items: [...visits.items, ...page.items], next_offset: page.next_offset });
            }).catch(() => { if (historyRequest.current === request) setHistoryError(true); });
          }}>{t('guestDirectory.more')}</PosButton>}
        </div>
      )}
      {canManage && (
        <div className="space-y-3 border-t border-[var(--pos-border)] pt-4">
          <h5 className="font-semibold">{t('guestDirectory.create')}</h5>
          <label className="block space-y-2">
            <span className="text-sm font-medium text-[var(--pos-text-secondary)]">{t('guestDirectory.name')}</span>
            <PosTouchInput id="guest-directory-name" label={t('guestDirectory.name')} keyboardKind="text" value={name} onChange={setName} disabled={busy} />
          </label>
          <label className="block space-y-2">
            <span className="text-sm font-medium text-[var(--pos-text-secondary)]">{t('guestDirectory.phone')}</span>
            <PosTouchInput id="guest-directory-phone" label={t('guestDirectory.phone')} keyboardKind="text" value={phone} onChange={setPhone} disabled={busy} />
          </label>
          <div className="flex flex-wrap gap-2">
            <PosButton type="button" variant="primary" onClick={() => void create()} disabled={busy || (!name.trim() && !phone.trim())}>{t('guestDirectory.save')}</PosButton>
            <PosButton type="button" variant="secondary" onClick={() => { setName(''); setPhone(''); }} disabled={busy || (!name && !phone)}>{t('common.cancel')}</PosButton>
          </div>
        </div>
      )}
    </section>
  );
}
