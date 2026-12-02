export const minPinLength = 4;
export const maxPinLength = 12;

export function canSubmitPin(pin: string) {
  return pin.length >= minPinLength;
}

// Попытка входа не блокирует дальнейший ввод и не ждёт debounce — единственная
// защита от повторной сетевой попытки: тот же PIN уже был отправлен последним.
export function shouldAttemptPinLogin(pin: string, lastAttempt: string) {
  return canSubmitPin(pin) && lastAttempt !== pin;
}

export function pinIndicatorCount(pin: string) {
  return Math.max(minPinLength, Math.min(pin.length, maxPinLength));
}
