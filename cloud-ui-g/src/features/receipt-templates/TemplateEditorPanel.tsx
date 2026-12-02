import { useEffect, useRef, useState } from 'react';
import { Copy, RefreshCw } from 'lucide-react';
import { previewReceiptTemplate, createReceiptTemplate, updateReceiptTemplate, deactivateReceiptTemplate } from '../printing';
import type { ReceiptTemplate, ReceiptTemplateDocumentType } from '../printing';
import { useDraftGuard } from '../../shared/navigation/DraftGuard';
import { useI18n } from '../../shared/i18n/I18nProvider';
import SafeErrorBanner from '../../shared/ui/SafeErrorBanner';
import Button from '../../shared/ui/Button';
import Badge from '../../shared/ui/Badge';
import StatusBadge from '../../shared/ui/StatusBadge';
import ConfirmDialog from '../../shared/ui/ConfirmDialog';
import Toast, { useToast } from '../../shared/ui/Toast';
import { fieldControlClass, fieldTextareaClass } from '../../shared/ui/Field';
import {
  buildCreateTemplatePayload,
  buildUpdateTemplatePayload,
  CPL_OPTIONS,
  defaultTemplateFormValues,
  toTemplateFormValues,
  validateTemplateForm,
  type ReceiptTemplateFormValues,
} from './receiptTemplateForms';

type Props = {
  documentTypes: ReceiptTemplateDocumentType[];
  onDocumentTypeChange: (type: ReceiptTemplateDocumentType) => void;
  template: ReceiptTemplate | null;
  onSaved: (template: ReceiptTemplate) => void | Promise<void>;
  onDeactivated: (template: ReceiptTemplate) => void | Promise<void>;
  onSavingChange?: (saving: boolean) => void;
  onClose?: () => void;
};

const PREVIEW_DEBOUNCE_MS = 600;

export default function TemplateEditorPanel({ documentTypes, onDocumentTypeChange, template, onSaved, onDeactivated, onSavingChange, onClose }: Props) {
  const { t } = useI18n();
  const { toastMessage, showToast } = useToast();
  const [values, setValues] = useState<ReceiptTemplateFormValues>(defaultTemplateFormValues);
  const [previewSvg, setPreviewSvg] = useState<string>('');
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<unknown>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<unknown>(null);
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const baseline = useRef(JSON.stringify(defaultTemplateFormValues));
  const mutation = useRef(false);
  const dirty = JSON.stringify(values) !== baseline.current;
  useDraftGuard(dirty, () => setValues(template ? toTemplateFormValues(template) : defaultTemplateFormValues));
  useEffect(() => { onSavingChange?.(saving); }, [saving, onSavingChange]);
  const isNew = template === null;
  const isSystem = template?.is_system === true;
  const isApplied = template?.is_default === true;
  const canEdit = isNew || !isSystem;

  useEffect(() => {
    if (template) {
      const next = toTemplateFormValues(template); setValues(next); baseline.current = JSON.stringify(next);
    } else {
      setValues(defaultTemplateFormValues); baseline.current = JSON.stringify(defaultTemplateFormValues);
    }
    setPreviewSvg('');
    setPreviewError(null);
    setSaveError(null);
  }, [template]);

  useEffect(() => {
    if (!values.content.trim()) {
      setPreviewSvg('');
      return;
    }
    let current = true;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setPreviewLoading(true);
      setPreviewError(null);
      previewReceiptTemplate({
        content: values.content,
        document_type: values.document_type,
        cpl: values.cpl,
      })
        .then((svg) => { if (current) { setPreviewSvg(svg); setPreviewLoading(false); } })
        .catch((err) => { if (current) { setPreviewError(err); setPreviewLoading(false); } });
    }, PREVIEW_DEBOUNCE_MS);

    return () => { current = false; if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [values.content, values.document_type, values.cpl]);

  const set = <K extends keyof ReceiptTemplateFormValues>(key: K, val: ReceiptTemplateFormValues[K]) =>
    setValues((prev) => ({ ...prev, [key]: val }));

  const fieldErrors = validateTemplateForm(values);
  const canSave = canEdit && dirty && fieldErrors.length === 0 && !saving;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave || mutation.current) return;
    mutation.current = true;
    setSaving(true);
    setSaveError(null);
    try {
      const saved = isNew
        ? await createReceiptTemplate(buildCreateTemplatePayload(values))
        : await updateReceiptTemplate(template.id, buildUpdateTemplatePayload(values));
      baseline.current = JSON.stringify(toTemplateFormValues(saved)); setValues(toTemplateFormValues(saved));
      await onSaved(saved);
      showToast(t('receiptTemplates.saved'));
    } catch (err) {
      setSaveError(err);
    } finally {
      mutation.current = false;
      setSaving(false);
    }
  };

  const handleDeactivate = async () => {
    if (isNew || !template || mutation.current) return;
    mutation.current = true;
    setSaving(true);
    setSaveError(null);
    try {
      const updated = await deactivateReceiptTemplate(template.id);
      await onDeactivated(updated);
      setConfirmDeactivate(false);
      showToast(t('receiptTemplates.deactivated'));
    } catch (err) {
      setSaveError(err);
      setConfirmDeactivate(false);
    } finally {
      mutation.current = false;
      setSaving(false);
    }
  };

  const handleActivate = async () => {
    if (isNew || !template || isApplied || mutation.current) return;
    mutation.current = true;
    setSaving(true);
    setSaveError(null);
    try {
      const updated = await updateReceiptTemplate(template.id, { is_default: true });
      await onSaved(updated);
      showToast(t('receiptTemplates.saved'));
    } catch (err) {
      setSaveError(err);
    } finally {
      mutation.current = false;
      setSaving(false);
    }
  };

  const handleCopy = async () => {
    if (!template || mutation.current) return;
    mutation.current = true;
    setSaving(true);
    setSaveError(null);
    try {
      const saved = await createReceiptTemplate({
        ...buildCreateTemplatePayload(values),
        name: `${values.name.trim()} ${t('receiptTemplates.copySuffix')}`.trim(),
        is_default: false,
      });
      baseline.current = JSON.stringify(toTemplateFormValues(saved)); setValues(toTemplateFormValues(saved));
      await onSaved(saved);
      showToast(t('receiptTemplates.saved'));
    } catch (err) {
      setSaveError(err);
    } finally {
      mutation.current = false;
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        {!isNew ? (
          <div className="mt-2 flex flex-wrap gap-2">
            {isApplied ? <StatusBadge tone="success">{t('receiptTemplates.appliedBadge')}</StatusBadge> : null}
            {isSystem ? <Badge tone="neutral">{t('receiptTemplates.systemReadOnly')}</Badge> : null}
          </div>
        ) : null}
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        {/* Форма */}
        <form
          className="space-y-4"
          onSubmit={(e) => { void handleSave(e); }}
        >
          <div>
            <label htmlFor="receipt-template-name" className="mb-1 block text-xs font-semibold text-pos-text-secondary">
              {t('receiptTemplates.form.name')}
            </label>
            <input
              id="receipt-template-name"
              value={values.name}
              onChange={(e) => set('name', e.target.value)}
              className={fieldControlClass()}
              disabled={saving}
              readOnly={!canEdit}
              required
            />
          </div>

          <div>
            <label htmlFor="receipt-template-description" className="mb-1 block text-xs font-semibold text-pos-text-secondary">
              {t('receiptTemplates.form.description')}
            </label>
            <input
              id="receipt-template-description"
              value={values.description}
              onChange={(e) => set('description', e.target.value)}
              className={fieldControlClass()}
              disabled={saving}
              readOnly={!canEdit}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="receipt-template-documentType" className="mb-1 block text-xs font-semibold text-pos-text-secondary">
                {t('receiptTemplates.form.documentType')}
              </label>
              <select
                id="receipt-template-documentType"
                value={values.document_type}
                onChange={(e) => { const type = e.target.value as ReceiptTemplateFormValues['document_type']; set('document_type', type); onDocumentTypeChange(type); }}
                className={fieldControlClass()}
                disabled={saving || !canEdit}
              >
                {documentTypes.map((dt) => (
                  <option key={dt} value={dt}>
                    {t(`receiptTemplates.documentTypes.${dt}`)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="receipt-template-cpl" className="mb-1 block text-xs font-semibold text-pos-text-secondary">
                {t('receiptTemplates.form.cpl')}
              </label>
              <select
                id="receipt-template-cpl"
                value={values.cpl}
                onChange={(e) => set('cpl', Number(e.target.value))}
                className={fieldControlClass()}
                disabled={saving || !canEdit}
              >
                {CPL_OPTIONS.map((cpl) => (
                  <option key={cpl} value={cpl}>{cpl}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="receipt-template-content" className="mb-1 block text-xs font-semibold text-pos-text-secondary">
              {t('receiptTemplates.form.content')}
            </label>
            <textarea
              id="receipt-template-content"
              value={values.content}
              onChange={(e) => set('content', e.target.value)}
              rows={12}
              className={`${fieldTextareaClass()} font-mono text-xs`}
              disabled={saving}
              readOnly={!canEdit}
              spellCheck={false}
            />
          </div>

          {saveError ? <SafeErrorBanner error={saveError} /> : null}

          <div className="ring-savebar flex flex-wrap gap-2">
            {canEdit ? (
              <Button variant="primary" type="submit" disabled={!canSave}>
                {saving ? t('ui.loading') : t('receiptTemplates.saveTemplate')}
              </Button>
            ) : null}
            {onClose ? <Button variant="secondary" disabled={saving} onClick={onClose}>{t(canEdit ? 'staff.common.cancel' : 'common.close')}</Button> : null}
            {!isNew && !isApplied ? (
              <Button variant="secondary" disabled={saving} onClick={() => { void handleActivate(); }}>
                {t('receiptTemplates.activate')}
              </Button>
            ) : null}
            {!isNew ? (
              <Button variant="secondary" icon={Copy} disabled={saving} onClick={() => { void handleCopy(); }}>
                {t('receiptTemplates.copyTemplate')}
              </Button>
            ) : null}
            {!isNew && template?.is_active && !isSystem ? (
              <Button variant="destructive" disabled={saving} onClick={() => setConfirmDeactivate(true)}>
                {t('receiptTemplates.deactivate')}
              </Button>
            ) : null}
          </div>
        </form>

        {/* SVG превью */}
        <div className="ring-section">
          <div className="flex items-center justify-between border-b border-pos-border px-4 py-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-pos-text-muted">
              {t('receiptTemplates.previewTitle')}
            </h3>
            {previewLoading ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin text-pos-text-muted" />
            ) : null}
          </div>
          <details className="border-b border-pos-border bg-pos-surface px-4 py-3 text-xs text-pos-text-secondary">
            <summary className="cursor-pointer font-semibold text-pos-text-primary">{t('receiptTemplates.legendTitle')}</summary>
            <div className="mt-2 grid gap-1 sm:grid-cols-2">
              <span>{t('receiptTemplates.legendVariables')}</span>
              <span>{t('receiptTemplates.legendEach')}</span>
              <span>{t('receiptTemplates.legendIf')}</span>
              <span>{t('receiptTemplates.legendFormat')}</span>
              <span>{t('receiptTemplates.legendQR')}</span>
              <span>{t('receiptTemplates.legendCut')}</span>
            </div>
          </details>
          <div className="flex max-h-[60vh] justify-center overflow-auto bg-pos-surface-raised p-3">
            {previewError ? (
              <div className="w-full max-w-sm rounded border border-pos-danger bg-pos-danger-soft p-4">
                <p className="text-xs font-semibold text-pos-danger">{t('receiptTemplates.previewError')}</p>
              </div>
            ) : previewSvg ? (
              <img alt={t('receiptTemplates.previewTitle')} className="max-w-full" src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(previewSvg)}`} />
            ) : (
              <p className="text-sm text-pos-text-muted">{t('receiptTemplates.previewEmpty')}</p>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDeactivate}
        disabled={saving}
        onCancel={() => setConfirmDeactivate(false)}
        onConfirm={() => void handleDeactivate()}
        title={t('receiptTemplates.confirmDeactivateTitle')}
        description={t('receiptTemplates.confirmDeactivateBody')}
        confirmLabel={t('receiptTemplates.deactivate')}
        cancelLabel={t('catalog.shared.cancel')}
        tone="danger"
      />

      <Toast message={toastMessage} />
    </div>
  );
}
