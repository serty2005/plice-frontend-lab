import type { CancelReasonInput, DeliveryCancelReason } from '../../shared/api/deliverySchemas';
import { useI18n } from '../../shared/i18n/I18nProvider';

const fieldClass = 'w-full min-h-12 rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)] px-3 py-2 text-sm text-[var(--pos-text-primary)] outline-none focus:ring-2 focus:ring-[var(--pos-focus-ring)]';
const labelClass = 'block text-xs font-semibold text-[var(--pos-text-secondary)] mb-1';

/** cancelReasonName возвращает название причины на языке интерфейса; неизвестная локаль падает на код. */
export function cancelReasonName(reason: DeliveryCancelReason, locale: string): string {
  if (locale === 'ru') return reason.name_ru;
  if (locale === 'id') return reason.name_id;
  if (locale === 'en') return reason.name_en;
  return reason.code;
}

/**
 * isCancelReasonComplete сообщает, достаточно ли ввода для отправки: причина выбрана и активна,
 * комментарий есть, если справочник его требует, а для причин `ask` выбрано решение о списании.
 * Это только UX-подсказка: окончательно ввод проверяет backend.
 */
export function isCancelReasonComplete(reasons: DeliveryCancelReason[], input: CancelReasonInput): boolean {
  const reason = reasons.find((item) => item.active && item.code === input.code);
  if (!reason) return false;
  if (reason.requires_comment && !input.comment.trim()) return false;
  if (reason.stock_disposition === 'ask' && !input.stockDisposition) return false;
  return true;
}

type Props = {
  reasons: DeliveryCancelReason[];
  value: CancelReasonInput;
  onChange: (value: CancelReasonInput) => void;
  disabled?: boolean;
};

/**
 * CancelReasonPicker — единый выбор причины отмены, отказа или проблемы из справочника Cloud.
 * Решение о списании у фиксированных причин показывается справочно, у причин `ask` выбирается
 * сотрудником; свободный комментарий дополняет причину и обязателен только когда её флаг так требует.
 */
export function CancelReasonPicker({ reasons, value, onChange, disabled }: Props) {
  const { t, locale } = useI18n();
  const active = reasons.filter((reason) => reason.active);
  const selected = active.find((reason) => reason.code === value.code);
  if (!active.length) {
    return <p role="alert" className="text-sm text-[var(--pos-status-danger)]">{t('delivery.cancelReason.empty')}</p>;
  }
  return (
    <div className="space-y-3">
      <label className="block">
        <span className={labelClass}>{t('delivery.cancelReason.label')}</span>
        <select className={fieldClass} value={value.code} disabled={disabled}
          onChange={(event) => onChange({ code: event.target.value, comment: value.comment })}>
          <option value="">{t('delivery.cancelReason.placeholder')}</option>
          {active.map((reason) => <option key={reason.id} value={reason.code}>{cancelReasonName(reason, locale)}</option>)}
        </select>
      </label>
      {selected?.stock_disposition === 'ask' && (
        <fieldset className="space-y-1">
          <legend className={labelClass}>{t('delivery.cancelReason.stock.label')}</legend>
          {(['write_off', 'no_write_off'] as const).map((option) => (
            <label key={option} className="flex min-h-12 items-center gap-2 text-sm text-[var(--pos-text-primary)]">
              <input type="radio" name="delivery-stock-disposition" checked={value.stockDisposition === option} disabled={disabled}
                onChange={() => onChange({ ...value, stockDisposition: option })} />
              {t(`delivery.cancelReason.stock.${option}`)}
            </label>
          ))}
        </fieldset>
      )}
      {selected && selected.stock_disposition !== 'ask' && (
        <p className="text-xs text-[var(--pos-text-muted)]">{t(`delivery.cancelReason.stock.fixed.${selected.stock_disposition}`)}</p>
      )}
      <label className="block">
        <span className={labelClass}>{t(selected?.requires_comment ? 'delivery.cancelReason.commentRequired' : 'delivery.cancelReason.comment')}</span>
        <input className={fieldClass} value={value.comment} maxLength={1000} disabled={disabled}
          onChange={(event) => onChange({ ...value, comment: event.target.value })} />
      </label>
    </div>
  );
}
