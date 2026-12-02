import { useCallback, useEffect, useRef, useState } from 'react';
import { Pencil, Plus, XCircle } from 'lucide-react';
import { createDeliveryCancelReason, listDeliveryCancelReasons, updateDeliveryCancelReason, type DeliveryCancelReasonPayload } from './api';
import type { DeliveryCancelReason } from './schemas';
import { useI18n } from '../../shared/i18n/I18nProvider';
import Button, { IconButton } from '../../shared/ui/Button';
import DataTable, { type DataTableColumn } from '../../shared/ui/DataTable';
import EmptyState from '../../shared/ui/EmptyState';
import Field, { fieldControlClass } from '../../shared/ui/Field';
import LoadingSkeleton from '../../shared/ui/LoadingSkeleton';
import Modal from '../../shared/ui/Modal';
import SafeErrorBanner from '../../shared/ui/SafeErrorBanner';
import StatusBadge from '../../shared/ui/StatusBadge';

type Draft = DeliveryCancelReasonPayload & { code: string };

const emptyDraft: Draft = {
  code: '', name_ru: '', name_en: '', name_id: '', stock_disposition: 'no_write_off', requires_comment: false, sort_order: 0,
};

const dispositions = ['no_write_off', 'write_off', 'ask'] as const;
const codePattern = /^[a-z][a-z0-9_]{1,63}$/;

// draftIssues — подсказки до отправки; авторитетна проверка Cloud (формат кода, названия, диапазон порядка).
export function draftIssues(draft: Draft, isNew: boolean): string[] {
  const issues: string[] = [];
  if (isNew && !codePattern.test(draft.code)) issues.push('code');
  if (!draft.name_ru.trim() || !draft.name_en.trim() || !draft.name_id.trim()) issues.push('names');
  if (!Number.isInteger(draft.sort_order) || draft.sort_order < 0 || draft.sort_order > 10000) issues.push('sort');
  return issues;
}

type Props = { canManage: boolean };

// Справочник причин отмены, отказа и проблемы доставки. Список общий для организации и
// публикуется на Edge; причина не удаляется, а выводится из обращения, чтобы старые события
// сохраняли смысл. «Решение о списании» в v1 — только признак, без сторно склада.
export default function DeliveryCancelReasonsPanel({ canManage }: Props) {
  const { t, locale } = useI18n();
  const [reasons, setReasons] = useState<DeliveryCancelReason[] | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [mutationError, setMutationError] = useState<unknown>(null);
  const [dialog, setDialog] = useState<DeliveryCancelReason | 'new' | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);

  const reload = useCallback(async () => {
    try {
      setReasons(await listDeliveryCancelReasons());
      setLoadError(null);
    } catch (error) {
      setLoadError(error);
    }
  }, []);

  useEffect(() => { void reload(); }, [reload]);

  const open = (target: DeliveryCancelReason | 'new') => {
    setMutationError(null);
    setDraft(target === 'new' ? emptyDraft : {
      code: target.code, name_ru: target.name_ru, name_en: target.name_en, name_id: target.name_id,
      stock_disposition: target.stock_disposition, requires_comment: target.requires_comment, sort_order: target.sort_order,
    });
    setDialog(target);
  };

  const mutate = async (action: () => Promise<unknown>, afterClose = true) => {
    if (pending.current || !canManage) return;
    pending.current = true;
    setSaving(true);
    setMutationError(null);
    try {
      await action();
      if (afterClose) setDialog(null);
      await reload();
    } catch (error) {
      setMutationError(error);
    } finally {
      pending.current = false;
      setSaving(false);
    }
  };

  const save = () => {
    const { code, ...body } = draft;
    const payload = { ...body, name_ru: body.name_ru.trim(), name_en: body.name_en.trim(), name_id: body.name_id.trim() };
    return mutate(() => (dialog === 'new' ? createDeliveryCancelReason({ code: code.trim(), ...payload }) : updateDeliveryCancelReason((dialog as DeliveryCancelReason).id, payload)));
  };

  const toggleActive = (reason: DeliveryCancelReason) => mutate(() => updateDeliveryCancelReason(reason.id, { active: !reason.active }), false);

  const nameOf = (reason: DeliveryCancelReason) => (locale === 'ru' ? reason.name_ru : locale === 'id' ? reason.name_id : reason.name_en);
  const isNew = dialog === 'new';
  const issues = draftIssues(draft, isNew);

  const columns: DataTableColumn<DeliveryCancelReason>[] = [
    { key: 'name', header: t('pricing.cancelReasons.columns.name'), render: (reason) => canManage
      ? <button type="button" className="ui-link text-left font-semibold" onClick={() => open(reason)}>{nameOf(reason)}</button>
      : <span className="font-semibold">{nameOf(reason)}</span> },
    { key: 'code', header: t('pricing.cancelReasons.columns.code'), render: (reason) => <span className="font-mono text-xs">{reason.code}</span> },
    { key: 'stock', header: t('pricing.cancelReasons.columns.stock'), render: (reason) => t(`pricing.cancelReasons.stock.${reason.stock_disposition}`) },
    { key: 'comment', header: t('pricing.cancelReasons.columns.comment'), render: (reason) => (reason.requires_comment ? t('pricing.cancelReasons.commentRequired') : '—') },
    { key: 'status', header: t('pricing.cancelReasons.columns.status'), render: (reason) => <StatusBadge tone={reason.active ? 'success' : 'neutral'}>{t(reason.active ? 'pricing.cancelReasons.active' : 'pricing.cancelReasons.inactive')}</StatusBadge> },
    { key: 'actions', header: t('pricing.cancelReasons.columns.actions'), align: 'right', render: (reason) => (
      <span className="inline-flex gap-1">
        <IconButton icon={Pencil} label={t('pricing.cancelReasons.edit').replace('{name}', nameOf(reason))} disabled={!canManage} onClick={() => open(reason)} />
        <IconButton icon={XCircle} label={t(reason.active ? 'pricing.cancelReasons.deactivate' : 'pricing.cancelReasons.activate').replace('{name}', nameOf(reason))} disabled={!canManage || saving} onClick={() => void toggleActive(reason)} />
      </span>
    ) },
  ];

  return (
    <section className="space-y-3" aria-label={t('pricing.cancelReasons.title')}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-pos-text-primary">{t('pricing.cancelReasons.title')}</h2>
          <p className="mt-1 text-xs text-pos-text-secondary">{t('pricing.cancelReasons.description')}</p>
        </div>
        <Button variant="primary" icon={Plus} disabled={!canManage} onClick={() => open('new')}>{t('pricing.cancelReasons.create')}</Button>
      </div>
      {loadError ? <SafeErrorBanner error={loadError} /> : null}
      {mutationError && dialog === null ? <SafeErrorBanner error={mutationError} /> : null}
      {reasons === null && !loadError ? <LoadingSkeleton cards={2} className="grid gap-3" /> : null}
      {reasons !== null && reasons.length === 0 ? <EmptyState title={t('pricing.cancelReasons.emptyTitle')} description={t('pricing.cancelReasons.emptyDescription')} /> : null}
      {reasons !== null && reasons.length > 0 ? <DataTable columns={columns} rows={reasons} rowKey={(reason) => reason.id} emptyLabel={t('pricing.cancelReasons.emptyTitle')} /> : null}

      <Modal open={dialog !== null} onClose={() => { if (!saving) setDialog(null); }} title={t(isNew ? 'pricing.cancelReasons.modal.createTitle' : 'pricing.cancelReasons.modal.editTitle')} closeLabel={t('pricing.cancelReasons.close')} footer={(
        <>
          <Button disabled={saving} onClick={() => setDialog(null)}>{t('pricing.cancelReasons.cancel')}</Button>
          <Button variant="primary" disabled={saving || issues.length > 0} onClick={() => void save()}>{saving ? t('ui.loading') : t('pricing.cancelReasons.save')}</Button>
        </>
      )}>
        {mutationError ? <SafeErrorBanner error={mutationError} /> : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('pricing.cancelReasons.form.code')} htmlFor="cancel-reason-code" required hint={t('pricing.cancelReasons.form.codeHint')} error={isNew && draft.code !== '' && issues.includes('code') ? t('pricing.cancelReasons.form.codeInvalid') : undefined}>
            <input id="cancel-reason-code" className={fieldControlClass()} value={draft.code} disabled={saving || !isNew} onChange={(event) => setDraft({ ...draft, code: event.target.value })} />
          </Field>
          <Field label={t('pricing.cancelReasons.form.sortOrder')} htmlFor="cancel-reason-sort" required>
            <input id="cancel-reason-sort" className={fieldControlClass()} inputMode="numeric" value={String(draft.sort_order)} disabled={saving} onChange={(event) => setDraft({ ...draft, sort_order: Number(event.target.value.replace(/\D/g, '') || 0) })} />
          </Field>
          <Field label={t('pricing.cancelReasons.form.nameRu')} htmlFor="cancel-reason-name-ru" required><input id="cancel-reason-name-ru" className={fieldControlClass()} value={draft.name_ru} disabled={saving} maxLength={200} onChange={(event) => setDraft({ ...draft, name_ru: event.target.value })} /></Field>
          <Field label={t('pricing.cancelReasons.form.nameEn')} htmlFor="cancel-reason-name-en" required><input id="cancel-reason-name-en" className={fieldControlClass()} value={draft.name_en} disabled={saving} maxLength={200} onChange={(event) => setDraft({ ...draft, name_en: event.target.value })} /></Field>
          <Field label={t('pricing.cancelReasons.form.nameId')} htmlFor="cancel-reason-name-id" required><input id="cancel-reason-name-id" className={fieldControlClass()} value={draft.name_id} disabled={saving} maxLength={200} onChange={(event) => setDraft({ ...draft, name_id: event.target.value })} /></Field>
          <Field label={t('pricing.cancelReasons.form.stock')} htmlFor="cancel-reason-stock" hint={t('pricing.cancelReasons.form.stockHint')}>
            <select id="cancel-reason-stock" className={fieldControlClass()} value={draft.stock_disposition} disabled={saving} onChange={(event) => setDraft({ ...draft, stock_disposition: event.target.value as Draft['stock_disposition'] })}>
              {dispositions.map((value) => <option key={value} value={value}>{t(`pricing.cancelReasons.stock.${value}`)}</option>)}
            </select>
          </Field>
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input type="checkbox" checked={draft.requires_comment} disabled={saving} onChange={(event) => setDraft({ ...draft, requires_comment: event.target.checked })} />
            {t('pricing.cancelReasons.form.requiresComment')}
          </label>
        </div>
      </Modal>
    </section>
  );
}
