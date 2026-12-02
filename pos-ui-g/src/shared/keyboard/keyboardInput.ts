import type { Locale } from '../i18n/locales';

// Чистые функции применения нажатий react-simple-keyboard к контролируемому value.
// Виртуальная клавиатура никогда не трогает DOM инпута напрямую (нет inputName/onChange
// от simple-keyboard) — onKeyPress лишь вычисляет следующее значение через эти функции
// и передаёт его в тот же setValue, что и физическая клавиатура (event.target.value).
// Это исключает дублирование ввода при одновременной работе физической и экранной клавиатуры.

export type TouchKeyboardKind = 'numeric' | 'pin' | 'currency' | 'text';

export type TextCase = 'default' | 'shift';
export type TextLanguage = 'latin' | 'cyrillic';
export type TextLayoutName = `${TextLanguage}-${TextCase}` | 'symbols';

export const specialButtons = {
  backspace: '{bksp}',
  clear: '{clear}',
  space: '{space}',
  shift: '{shift}',
  lang: '{lang}',
  symbols: '{symbols}',
  abc: '{abc}',
} as const;

const controlButtons = new Set<string>([
  specialButtons.shift,
  specialButtons.lang,
  specialButtons.symbols,
  specialButtons.abc,
]);

/** Кнопки-модификаторы раскладки, которые не должны попадать в значение поля. */
export function isLayoutControlButton(button: string): boolean {
  return controlButtons.has(button);
}

export interface ApplyKeyOptions {
  kind: TouchKeyboardKind;
  maxLength?: number;
  decimalSeparator?: string;
}

/** Применяет одно нажатие клавиатуры к текущему value поля. Побочных эффектов нет. */
export function applyKeyboardButton(value: string, button: string, options: ApplyKeyOptions): string {
  if (button === specialButtons.backspace) return value.slice(0, -1);
  if (button === specialButtons.clear) return '';
  if (isLayoutControlButton(button)) return value;

  const char = button === specialButtons.space ? ' ' : button;
  if (options.maxLength !== undefined && value.length >= options.maxLength) return value;

  if (options.kind === 'numeric' || options.kind === 'pin') {
    return /^[0-9]$/.test(char) ? value + char : value;
  }

  if (options.kind === 'currency') {
    const separator = options.decimalSeparator ?? '.';
    if (char === separator) return value.includes(separator) ? value : value + char;
    return /^[0-9]$/.test(char) ? value + char : value;
  }

  // text: символ уже приходит из раскладки в нужном регистре/алфавите — доверяем ему.
  return value + char;
}

/** Однократный shift: заглавная буква набирается один раз, затем регистр сбрасывается. */
export function layoutAfterCharacter(name: TextLayoutName): TextLayoutName {
  if (name === 'symbols') return name;
  const [lang] = name.split('-') as [TextLanguage, TextCase];
  return `${lang}-default`;
}

export function toggleCase(name: TextLayoutName): TextLayoutName {
  if (name === 'symbols') return name;
  const [lang, kase] = name.split('-') as [TextLanguage, TextCase];
  return `${lang}-${kase === 'default' ? 'shift' : 'default'}`;
}

export function toggleLanguage(name: TextLayoutName): TextLayoutName {
  if (name === 'symbols') return name;
  const [lang, kase] = name.split('-') as [TextLanguage, TextCase];
  return `${lang === 'latin' ? 'cyrillic' : 'latin'}-${kase}`;
}

export function enterSymbols(): TextLayoutName {
  return 'symbols';
}

/** Возврат из символьной раскладки к ранее запомненному языку/регистру. */
export function exitSymbols(rememberedName: TextLayoutName): TextLayoutName {
  return rememberedName === 'symbols' ? 'latin-default' : rememberedName;
}

export function defaultTextLayoutName(locale: Locale): TextLayoutName {
  return locale === 'ru' ? 'cyrillic-default' : 'latin-default';
}
