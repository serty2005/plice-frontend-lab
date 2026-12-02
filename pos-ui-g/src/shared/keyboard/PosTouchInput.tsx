import React, { forwardRef, useEffect } from 'react';
import type { TouchKeyboardKind } from './keyboardInput';
import { isAndroidHost, nativeInputModeForKind } from './hostInputPolicy';
import { useTouchKeyboardContext } from './TouchKeyboardContext';

export interface PosTouchInputProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  keyboardKind: TouchKeyboardKind;
  /** Заголовок поля, показываемый в шапке плавающей панели клавиатуры. */
  label?: string;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  maxLength?: number;
  decimalSeparator?: string;
  /** Только kind='currency' — показывать ли клавишу разделителя дробной части. */
  showDecimal?: boolean;
  /** PIN/пароль — маскирует значение как native type=password, ничего не открывает заранее. */
  masked?: boolean;
  autoComplete?: string;
  autoFocus?: boolean;
  onKeyDown?: React.KeyboardEventHandler<HTMLInputElement>;
  onBlur?: React.FocusEventHandler<HTMLInputElement>;
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
}

/**
 * Контролируемый input, замена raw <input> для Edge text/numeric полей: физическая
 * клавиатура продолжает работать как обычно (это обычный <input>), а фокус дополнительно
 * открывает общую плавающую TouchKeyboardPanel, привязанную к этому же value/onChange —
 * оба источника ввода сходятся в одном setValue, поэтому дублирования быть не может.
 *
 * В Android-хосте (см. hostInputPolicy) панель не открывается: поле работает со штатной
 * Android-клавиатурой, а `inputMode` выбирается по типу поля, если не задан явно.
 */
export const PosTouchInput = forwardRef<HTMLInputElement, PosTouchInputProps>(
  (
    {
      id,
      value,
      onChange,
      keyboardKind,
      label,
      placeholder,
      className = '',
      disabled = false,
      maxLength,
      decimalSeparator,
      showDecimal = true,
      masked = false,
      autoComplete,
      autoFocus,
      onKeyDown,
      onBlur,
      inputMode,
    },
    ref,
  ) => {
    const { activeField, openField, syncActiveValue, closeFieldIfActive } = useTouchKeyboardContext();
    const isActive = activeField?.id === id;
    const nativeKeyboard = isAndroidHost();

    // Значение поля может меняться извне (сброс формы, форматирование при blur) —
    // держим панель клавиатуры синхронизированной, пока именно это поле активно.
    useEffect(() => {
      if (isActive) syncActiveValue(id, value);
    }, [value, isActive, id, syncActiveValue]);

    useEffect(() => {
      return () => closeFieldIfActive(id);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    const handleFocus = () => {
      if (disabled || nativeKeyboard) return;
      openField({ id, kind: keyboardKind, value, onValueChange: onChange, maxLength, decimalSeparator, showDecimal, label });
    };

    return (
      <input
        ref={ref}
        id={id}
        aria-label={label}
        type={masked ? 'password' : 'text'}
        inputMode={inputMode ?? (nativeKeyboard ? nativeInputModeForKind(keyboardKind) : undefined)}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onFocus={handleFocus}
        // Повторный тап по уже сфокусированному полю не даёт события focus, поэтому
        // клавиатура, закрытая тапом вне панели, иначе не открывалась бы обратно.
        onClick={handleFocus}
        onBlur={onBlur}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        disabled={disabled}
        autoComplete={autoComplete}
        autoFocus={autoFocus}
        maxLength={maxLength}
        className={`w-full min-h-[52px] rounded-[var(--pos-radius-control)] border border-[var(--pos-border)] bg-[var(--pos-surface)] px-3 font-sans text-base text-[var(--pos-text-primary)] outline-none focus:border-[var(--pos-border-strong)] ${className}`}
        data-touch-keyboard-field="true"
      />
    );
  },
);

PosTouchInput.displayName = 'PosTouchInput';
