import { useCallback, useId, useRef } from 'react';
import { AlertTriangle } from 'lucide-react';
import Button from './Button';
import { useDialogFocus } from './useDialogFocus';

type Props = { open: boolean; onCancel: () => void; onConfirm: () => void; title: string; description: string; confirmLabel: string; cancelLabel: string; tone?: 'danger' | 'default'; disabled?: boolean };

/** Подтверждение удерживает фокус поверх редактора и не закрывает underlying draft по Escape. */
export default function ConfirmDialog({ open, onCancel, onConfirm, title, description, confirmLabel, cancelLabel, tone = 'danger', disabled = false }: Props) {
  const ref = useRef<HTMLDivElement>(null); const cancelRef = useRef(onCancel); cancelRef.current = onCancel;
  const cancel = useCallback(() => { if (!disabled) cancelRef.current(); }, [disabled]); const titleId = useId(); const descriptionId = useId();
  useDialogFocus(open, ref, cancel);
  if (!open) return null;
  return <div role="presentation" onClick={cancel} className="ui-dialog-backdrop z-[70]">
    <div ref={ref} tabIndex={-1} role="alertdialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={descriptionId} onClick={(event) => event.stopPropagation()} className="ui-dialog">
      <div className="ui-dialog-header"><AlertTriangle className={`h-4 w-4 shrink-0 ${tone === 'danger' ? 'text-pos-danger' : 'text-pos-accent'}`} aria-hidden="true" /><h2 id={titleId} className="flex-1">{title}</h2></div>
      <div className="ui-dialog-body"><p id={descriptionId}>{description}</p></div>
      <div className="ui-dialog-footer"><Button onClick={onCancel} disabled={disabled}>{cancelLabel}</Button><Button variant={tone === 'danger' ? 'destructive' : 'primary'} onClick={onConfirm} disabled={disabled}>{confirmLabel}</Button></div>
    </div>
  </div>;
}
