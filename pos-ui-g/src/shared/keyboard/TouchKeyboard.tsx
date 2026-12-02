import React, { useEffect, useMemo, useRef, useState } from 'react';
import Keyboard from 'react-simple-keyboard';
// react-simple-keyboard НЕ подключает свой CSS автоматически (несмотря на импорт в .d.ts) —
// базовые стили (.hg-theme-default/.hg-row/.hg-button flex-раскладка) нужно подключать явно,
// иначе клавиши рендерятся как блочные div и схлопывают раскладку в одну колонку.
import 'react-simple-keyboard/build/css/index.css';
import './touchKeyboard.css';
import { useI18n } from '../i18n/I18nProvider';
import {
  applyKeyboardButton,
  defaultTextLayoutName,
  enterSymbols,
  exitSymbols,
  isLayoutControlButton,
  layoutAfterCharacter,
  specialButtons,
  toggleCase,
  toggleLanguage,
  type TextLayoutName,
  type TouchKeyboardKind,
} from './keyboardInput';
import { languageToggleLabel, layoutConfigFor } from './layouts';

export interface TouchKeyboardProps {
  kind: TouchKeyboardKind;
  value: string;
  onValueChange: (next: string) => void;
  maxLength?: number;
  decimalSeparator?: string;
  /** Только для kind='currency' — показывать ли клавишу разделителя дробной части. */
  showDecimal?: boolean;
  disabled?: boolean;
  className?: string;
}

/**
 * Тонкая обёртка над react-simple-keyboard: раскладка/регистр/язык — внутреннее
 * React-состояние компонента, а значение поля всегда приходит и уходит через
 * value/onValueChange, как у обычного controlled input. Сама библиотека не
 * подключена к DOM инпута (без inputName/onChange от simple-keyboard), поэтому
 * физическая клавиатура и экранная клавиатура не могут задвоить ввод.
 */
export const TouchKeyboard: React.FC<TouchKeyboardProps> = ({
  kind,
  value,
  onValueChange,
  maxLength,
  decimalSeparator,
  showDecimal = true,
  disabled = false,
  className = '',
}) => {
  const { locale, t } = useI18n();
  const [textLayoutName, setTextLayoutName] = useState<TextLayoutName>(() => defaultTextLayoutName(locale));
  const rememberedLayoutRef = useRef<TextLayoutName>(textLayoutName);

  // Смена locale в Settings во время работы клавиатуры сбрасывает язык раскладки
  // на дефолт новой locale — ручной выбор внутри уже открытой клавиатуры не переживает
  // смену Edge-locale, т.к. это редкое settings-действие, а не typing-flow.
  useEffect(() => {
    setTextLayoutName(defaultTextLayoutName(locale));
  }, [locale]);

  const { layout, display } = useMemo(() => layoutConfigFor(kind, showDecimal), [kind, showDecimal]);
  const activeLayoutName = kind === 'text' ? textLayoutName : 'default';

  const resolvedDisplay = useMemo(() => {
    if (kind !== 'text') return display;
    return { ...display, '{lang}': languageToggleLabel(textLayoutName) };
  }, [display, kind, textLayoutName]);

  const handleKeyPress = (button: string) => {
    if (disabled) return;

    if (kind === 'text') {
      if (button === specialButtons.shift) {
        setTextLayoutName((current) => toggleCase(current));
        return;
      }
      if (button === specialButtons.lang) {
        setTextLayoutName((current) => toggleLanguage(current));
        return;
      }
      if (button === specialButtons.symbols) {
        rememberedLayoutRef.current = textLayoutName;
        setTextLayoutName(enterSymbols());
        return;
      }
      if (button === specialButtons.abc) {
        setTextLayoutName(exitSymbols(rememberedLayoutRef.current));
        return;
      }
    }

    const next = applyKeyboardButton(value, button, { kind, maxLength, decimalSeparator });
    if (next !== value) onValueChange(next);

    if (
      kind === 'text' &&
      !isLayoutControlButton(button) &&
      button !== specialButtons.backspace &&
      button !== specialButtons.clear
    ) {
      setTextLayoutName((current) => layoutAfterCharacter(current));
    }
  };

  return (
    <div className={`pos-touch-keyboard-wrap ${kind === 'text' ? 'pos-touch-keyboard-text' : ''} ${disabled ? 'pos-touch-keyboard-disabled' : ''} ${className}`}>
      <Keyboard
        useButtonTag
        buttonAttributes={[
          { attribute: 'type', value: 'button' },
          ...(disabled ? [{ attribute: 'disabled', value: 'true' }] : []),
          { attribute: 'aria-label', value: t('common.clear'), buttons: '{clear}' },
          { attribute: 'aria-label', value: t('keyboard.backspace'), buttons: '{bksp}' },
          { attribute: 'aria-label', value: t('keyboard.space'), buttons: '{space}' },
          { attribute: 'aria-label', value: t('keyboard.shift'), buttons: '{shift}' },
          { attribute: 'aria-label', value: t('keyboard.symbols'), buttons: '{symbols}' },
          { attribute: 'aria-label', value: t('keyboard.language'), buttons: '{lang}' },
          { attribute: 'aria-label', value: t('keyboard.letters'), buttons: '{abc}' },
        ]}
        layout={layout}
        layoutName={activeLayoutName}
        display={resolvedDisplay}
        onKeyPress={handleKeyPress}
        theme="hg-theme-default pos-touch-keyboard"
        disableCaretPositioning
        physicalKeyboardHighlight={false}
        preventMouseDownDefault
      />
    </div>
  );
};
