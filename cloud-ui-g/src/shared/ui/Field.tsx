import type { ReactNode } from 'react';
import InfoTip from './InfoTip';

type FieldProps = {
  label: string;
  htmlFor: string;
  required?: boolean;
  error?: string;
  hint?: string;
  /** Пояснение в иконке «i» рядом с заголовком вместо строки под полем. */
  info?: string;
  children: ReactNode;
};

// Field всегда связывает label с контролом через htmlFor/id — устраняет находку аудита
// про инпуты без программной связи с подписью (POS-94 / CLOUD-API-DESIGN-BRIEF.md §10).
export default function Field({ label, htmlFor, required, error, hint, info, children }: FieldProps) {
  return (
    <div className="ui-field">
      <div className="flex items-center gap-1">
        <label htmlFor={htmlFor} className="text-xs text-pos-text-secondary">
          {label}
          {required ? <span className="text-pos-danger"> *</span> : null}
        </label>
        {info ? <InfoTip text={info} label={`${label}: ${info}`} /> : null}
      </div>
      {children}
      {error ? (
        <p className="text-xs text-pos-danger">{error}</p>
      ) : hint ? (
        <p className="text-xs text-pos-text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

// fieldControlClass — общий визуальный контракт для input/select/textarea вне Field
// (например, внутри Modal, где нужен тот же вид без обёртки).
export function fieldControlClass(hasError = false) {
  return `ui-input disabled:cursor-not-allowed ${hasError ? 'border-pos-danger' : ''}`;
}

/** Большое текстовое поле использует тот же контракт, сохраняя высоту по содержимому. */
export function fieldTextareaClass(hasError = false) {
  return `${fieldControlClass(hasError)} h-auto min-h-24 py-2`;
}
