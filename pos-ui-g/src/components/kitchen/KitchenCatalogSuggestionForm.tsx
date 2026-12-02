import { CheckCircle2, Send } from 'lucide-react';

import { useI18n } from '../../shared/i18n/I18nProvider';
import { PosButton, PosFormRow, PosTouchInput } from '../../shared/ui';
import type { CatalogSuggestionState } from './kitchenHelpers';

export function KitchenCatalogSuggestionForm({
  form,
  busy,
  onChange,
  onSubmit,
}: {
  form: CatalogSuggestionState;
  busy: boolean;
  onChange: (patch: Partial<CatalogSuggestionState>) => void;
  onSubmit: () => void;
}) {
  const { t } = useI18n();
  return (
    <form className="rounded-[10px] border border-[var(--pos-border)] bg-[var(--pos-surface)] p-4 grid gap-1 md:grid-cols-2 md:gap-x-4" onSubmit={(event) => { event.preventDefault(); onSubmit(); }}>
      <div className="md:col-span-2 flex items-center gap-2 mb-2">
        <CheckCircle2 className="w-5 h-5 text-[var(--pos-status-success)]" />
        <h3 className="font-sans tabular-nums text-sm font-semibold">{t('kitchen.suggestCatalogItem')}</h3>
      </div>
      <PosFormRow id="catalog-name" label={t('kitchen.name')}>
        <PosTouchInput id="catalog-name" keyboardKind="text" label={t('kitchen.name')} className={inputClassName} value={form.name} onChange={(value) => onChange({ name: value })} />
      </PosFormRow>
      <PosFormRow id="catalog-base-unit" label={t('kitchen.baseUnit')}>
        <PosTouchInput id="catalog-base-unit" keyboardKind="text" label={t('kitchen.baseUnit')} className={inputClassName} value={form.baseUnit} onChange={(value) => onChange({ baseUnit: value })} />
      </PosFormRow>
      <div className="md:col-span-2">
        <PosFormRow id="catalog-reason" label={t('kitchen.reason')}>
          <textarea id="catalog-reason" rows={4} className={textareaClassName} value={form.reason} onChange={(event) => onChange({ reason: event.target.value })} />
        </PosFormRow>
      </div>
      <div className="md:col-span-2">
        <PosButton fullWidth variant="primary" disabled={busy} icon={<Send className="w-4 h-4" />}>{t('kitchen.submit')}</PosButton>
      </div>
    </form>
  );
}

const inputClassName = 'h-12 w-full rounded-md border border-[var(--pos-border)] bg-[var(--pos-surface-raised)] px-3 text-sm text-[var(--pos-text-primary)] outline-none focus:ring-2 focus:ring-[var(--pos-focus-ring)]';
const textareaClassName = 'w-full rounded-md border border-[var(--pos-border)] bg-[var(--pos-surface-raised)] px-3 py-2 text-sm text-[var(--pos-text-primary)] outline-none focus:ring-2 focus:ring-[var(--pos-focus-ring)] resize-none';
