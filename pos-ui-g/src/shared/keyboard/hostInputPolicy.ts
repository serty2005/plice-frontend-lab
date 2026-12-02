import type { TouchKeyboardKind } from './keyboardInput';

/**
 * Токен User-Agent, которым Android-хост (System WebView / GeckoView) обозначает себя.
 * Хост задаёт его платформенной настройкой browser surface: ни query-параметров, ни JS/CSS
 * и DOM-патчей для этого не используется. Обычные браузеры и Windows-хост токена не имеют.
 */
export const androidHostUserAgentToken = 'PliceEdgeAndroid';

const androidHostPattern = new RegExp(`\\b${androidHostUserAgentToken}(?:/|\\b)`);

/**
 * Работает ли UI внутри Android-хоста. Такой хост использует штатную Android-клавиатуру
 * (IME) для текстовых полей, поэтому плавающая экранная клавиатура POS для них не
 * открывается: две клавиатуры одновременно занимали бы большую часть небольшого экрана.
 * PIN-клавиатура и keypad оплаты остаются: это inline-кнопки без текстового поля, штатная
 * IME для них не вызывается и другого способа ввода у них нет.
 */
export function isAndroidHostUserAgent(userAgent: string | undefined): boolean {
  return androidHostPattern.test(userAgent ?? '');
}

/** Читает User-Agent текущего окружения; вне браузера (SSR/тесты без navigator) хостом не считается. */
export function isAndroidHost(): boolean {
  return typeof navigator !== 'undefined' && isAndroidHostUserAgent(navigator.userAgent);
}

/**
 * Подсказка штатной клавиатуре: раскладка по типу поля. Явно заданный `inputMode`
 * поля имеет приоритет над этой подсказкой.
 */
export function nativeInputModeForKind(kind: TouchKeyboardKind): 'numeric' | 'decimal' | 'text' {
  switch (kind) {
    case 'numeric':
    case 'pin':
      return 'numeric';
    case 'currency':
      return 'decimal';
    default:
      return 'text';
  }
}
