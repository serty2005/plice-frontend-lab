import type { TouchKeyboardKind, TextLayoutName } from './keyboardInput';

interface KeyboardLayoutConfig {
  layout: Record<string, string[]>;
  display: Record<string, string>;
}

const numericLayout: KeyboardLayoutConfig = {
  layout: {
    default: [
      '1 2 3',
      '4 5 6',
      '7 8 9',
      '{clear} 0 {bksp}',
    ],
  },
  display: {
    '{clear}': 'C',
    '{bksp}': '⌫',
  },
};

// PIN-раскладка визуально идентична numeric — отдельный тип нужен только для
// маскировки значения (см. TouchKeyboard/PosTouchInput), клавиши те же.
const pinLayout: KeyboardLayoutConfig = numericLayout;

function buildCurrencyLayout(showDecimal: boolean): KeyboardLayoutConfig {
  return {
    layout: {
      default: [
        '1 2 3',
        '4 5 6',
        '7 8 9',
        showDecimal ? '{clear} 0 . {bksp}' : '{clear} 0 {bksp}',
      ],
    },
    display: {
      '{clear}': 'C',
      '{bksp}': '⌫',
    },
  };
}

const latinRows = {
  default: ['q w e r t y u i o p', 'a s d f g h j k l', '{shift} z x c v b n m {bksp}'],
  shift: ['Q W E R T Y U I O P', 'A S D F G H J K L', '{shift} Z X C V B N M {bksp}'],
};

// Раскладка ЙЦУКЕН — стандартная русская клавиатура.
const cyrillicRows = {
  default: ['й ц у к е н г ш щ з х ъ', 'ф ы в а п р о л д ж э', '{shift} я ч с м и т ь б ю {bksp}'],
  shift: ['Й Ц У К Е Н Г Ш Щ З Х Ъ', 'Ф Ы В А П Р О Л Д Ж Э', '{shift} Я Ч С М И Т Ь Б Ю {bksp}'],
};

const textControlRow = '{symbols} {lang} {space}';
const symbolsControlRow = '{abc} {space}';

const textLayout: KeyboardLayoutConfig = {
  layout: {
    'latin-default': [...latinRows.default, textControlRow],
    'latin-shift': [...latinRows.shift, textControlRow],
    'cyrillic-default': [...cyrillicRows.default, textControlRow],
    'cyrillic-shift': [...cyrillicRows.shift, textControlRow],
    symbols: [
      '1 2 3 4 5 6 7 8 9 0',
      '- _ / : ; ( ) $ & @',
      '. , ? ! \' " * # % {bksp}',
      symbolsControlRow,
    ],
  },
  display: {
    '{shift}': '⇧',
    '{bksp}': '⌫',
    '{space}': ' ',
    '{symbols}': '#+=',
    '{abc}': 'ABC',
  },
};

export function layoutConfigFor(kind: TouchKeyboardKind, showDecimal: boolean): KeyboardLayoutConfig {
  switch (kind) {
    case 'numeric':
      return numericLayout;
    case 'pin':
      return pinLayout;
    case 'currency':
      return buildCurrencyLayout(showDecimal);
    case 'text':
      return textLayout;
  }
}

/** Динамический display для {lang} — показывает язык, НА КОТОРЫЙ произойдёт переключение. */
export function languageToggleLabel(current: TextLayoutName): string {
  if (current === 'symbols') return 'ABC/РУС';
  // Latin используется и для English, и для Bahasa Indonesia, это алфавит,
  // а не переключение UI-локали или утверждение, что вводится только English.
  return current.startsWith('latin') ? 'РУС' : 'ABC';
}
