import { useMemo, useState } from 'react';
import { Ban, Check } from 'lucide-react';

import { useI18n } from '../../shared/i18n/I18nProvider';
import { PosButton, PosDialog, PosSearchInput, PosSelectableChip, PosTouchInput } from '../../shared/ui';
import type { BackendCatalogItem, BackendKitchenStopListState } from '../../shared/api/schemas';
import { catalogKind, catalogKindLabel } from './kitchenHelpers';
import { SyncStatePill } from './KitchenStopListTab';

const quickReasons = ['out', 'ingredient', 'defect'] as const;

/**
 * Стоп-лист раскладки повара по макету v3: «Сейчас в стопе» и поиск «В продаже».
 *
 * Решение владельца 25.10.2026: «Вернуть в продажу» — одно касание без причины;
 * «В стоп» открывает лист быстрых причин (чип сразу отправляет) или своей причины.
 * Причина уходит в Cloud на рассмотрение менеджеру вместе с `StopListUpdated`.
 * Состояние отправки локальной записи показывается у строки, как в текущем стоп-листе.
 */
export function KitchenStopListBoard({
  catalog,
  stopList,
  busy,
  canUpdate,
  onStop,
  onResume,
}: {
  catalog: BackendCatalogItem[];
  stopList: BackendKitchenStopListState[];
  busy: boolean;
  canUpdate: boolean;
  onStop: (itemId: string, reason: string) => Promise<boolean>;
  onResume: (itemId: string) => void;
}) {
  const { t, messages } = useI18n();
  const [query, setQuery] = useState('');
  const [target, setTarget] = useState<BackendCatalogItem | null>(null);
  const [otherReason, setOtherReason] = useState('');
  const entryByItem = useMemo(() => new Map(stopList.map((entry) => [entry.catalog_item_id, entry])), [stopList]);
  const stopped = useMemo(() => stopList.filter((entry) => entry.active), [stopList]);
  const onSale = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return catalog.filter((item) => !entryByItem.get(item.id)?.active && (!needle || item.name.toLowerCase().includes(needle)));
  }, [catalog, entryByItem, query]);
  const itemName = (itemId: string) => catalog.find((item) => item.id === itemId)?.name ?? itemId;
  const disabled = busy || !canUpdate;

  const stop = async (reason: string) => {
    if (!target) return;
    if (await onStop(target.id, reason)) {
      setTarget(null);
      setOtherReason('');
    }
  };

  return (
    <div id="kds-stop-board" className="min-h-0 flex-1 overflow-auto pos-scrollbar-thin">
      <section aria-labelledby="kds-stop-current" className="px-4 pt-4">
        <h3 id="kds-stop-current" className="text-xs font-bold uppercase tracking-wide text-[var(--pos-text-muted)]">{t('kitchen.stopBoard.inStop')}</h3>
        {stopped.length === 0 ? (
          <p className="py-4 text-sm text-[var(--pos-text-muted)]">{t('kitchen.stopBoard.emptyStop')}</p>
        ) : (
          <ul className="divide-y divide-[var(--pos-border)]">
            {stopped.map((entry) => (
              <li key={entry.id} id={`kds-stop-${entry.catalog_item_id}`} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <div className="break-words font-semibold text-[var(--pos-text-primary)]">{itemName(entry.catalog_item_id)}</div>
                  {entry.reason && <div className="mt-0.5 break-words text-sm text-[var(--pos-text-muted)]">{entry.reason}</div>}
                </div>
                {entry.sync_state !== 'acknowledged' && entry.sync_state !== 'cloud_authority' && <SyncStatePill state={entry.sync_state} status={entry.outbox_status} attempts={entry.outbox_attempts} />}
                <PosButton id={`kds-stop-resume-${entry.catalog_item_id}`} size="sm" disabled={disabled} icon={<Check className="h-4 w-4" />} onClick={() => onResume(entry.catalog_item_id)}>
                  {t('kitchen.stopBoard.resume')}
                </PosButton>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section aria-labelledby="kds-stop-sale" className="border-t border-[var(--pos-border)] px-4 pb-4 pt-4">
        <h3 id="kds-stop-sale" className="mb-3 text-xs font-bold uppercase tracking-wide text-[var(--pos-text-muted)]">{t('kitchen.stopBoard.onSale')}</h3>
        <PosSearchInput id="kds-stop-search" value={query} onChange={setQuery} placeholder={t('kitchen.stopBoard.search')} clearLabel={t('kitchen.stopBoard.clearSearch')} />
        {onSale.length === 0 ? (
          <p className="py-4 text-sm text-[var(--pos-text-muted)]">{t('kitchen.stopBoard.emptySale')}</p>
        ) : (
          <ul className="mt-2 divide-y divide-[var(--pos-border)]">
            {onSale.map((item) => {
              const entry = entryByItem.get(item.id);
              return (
                <li key={item.id} id={`kds-sale-${item.id}`} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="break-words font-semibold text-[var(--pos-text-primary)]">{item.name}</div>
                    <div className="mt-0.5 text-sm text-[var(--pos-text-muted)]">{catalogKindLabel(messages, catalogKind(item))}</div>
                  </div>
                  {entry && entry.sync_state !== 'acknowledged' && entry.sync_state !== 'cloud_authority' && <SyncStatePill state={entry.sync_state} status={entry.outbox_status} attempts={entry.outbox_attempts} />}
                  <PosButton
                    id={`kds-stop-open-${item.id}`}
                    size="sm"
                    disabled={disabled}
                    icon={<Ban className="h-4 w-4" />}
                    className="!border-[var(--pos-status-danger)] !text-[var(--pos-status-danger)]"
                    onClick={() => { setOtherReason(''); setTarget(item); }}
                  >
                    {t('kitchen.stopBoard.stop')}
                  </PosButton>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <PosDialog
        isOpen={target !== null}
        onClose={() => setTarget(null)}
        title={target ? t('kitchen.stopBoard.stopTitle', { name: target.name }) : ''}
        presentation="sheet"
        busy={busy}
        footer={(
          <PosButton id="kds-stop-submit-other" variant="danger" fullWidth disabled={disabled || !otherReason.trim()} icon={<Ban className="h-4 w-4" />} onClick={() => void stop(otherReason.trim())}>
            {t('kitchen.stopBoard.stop')}
          </PosButton>
        )}
      >
        <div className="space-y-4">
          <div role="group" aria-label={t('kitchen.stopBoard.reasonsLabel')} className="flex flex-wrap gap-2">
            {quickReasons.map((reason) => (
              <PosSelectableChip key={reason} id={`kds-stop-reason-${reason}`} disabled={disabled} onClick={() => void stop(t(`kitchen.stopBoard.reasons.${reason}`))}>
                {t(`kitchen.stopBoard.reasons.${reason}`)}
              </PosSelectableChip>
            ))}
          </div>
          <label htmlFor="kds-stop-other" className="block">
            <span className="mb-1 block text-xs text-[var(--pos-text-muted)]">{t('kitchen.stopBoard.other')}</span>
            <PosTouchInput
              id="kds-stop-other"
              keyboardKind="text"
              label={t('kitchen.stopBoard.other')}
              className="h-12 w-full rounded-md border border-[var(--pos-border)] bg-[var(--pos-surface-raised)] px-3 text-sm text-[var(--pos-text-primary)] outline-none focus:ring-2 focus:ring-[var(--pos-focus-ring)]"
              value={otherReason}
              onChange={setOtherReason}
            />
          </label>
        </div>
      </PosDialog>
    </div>
  );
}
