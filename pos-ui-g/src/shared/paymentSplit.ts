// Чистая модель split-оплаты заказа: несколько строк оплаты по одному заказу.
// Backend принимает частичные оплаты одного precheck (`ApplyCapturedPayment`), но
// запрещает переплату: сумма всех captured не может превысить total. Поэтому UI
// отделяет "внесено оператором" (tendered) от "проведено" (captured): избыток
// допускается только по наличным и возвращается сдачей, а план capture никогда
// не отправляет на backend больше остатка.

/** Строка оплаты, добавленная оператором в модалке. */
export interface PaymentDraft {
  id: string;
  methodCode: string;
  /** Kind способа оплаты из backend payment-methods read model. */
  methodKind: string;
  /** Внесенная сумма в minor units; для наличных может превышать остаток. */
  amountMinor: number;
}

/** Одна финансовая мутация, отправляемая на backend. */
export interface PaymentCaptureStep {
  draftId: string;
  method: string;
  amountMinor: number;
}

/** Только наличные допускают внесение сверх остатка — избыток становится сдачей. */
export function allowsOverTender(methodKind: string): boolean {
  return methodKind === 'cash';
}

/** Сумма, внесенная оператором по всем строкам (может превышать остаток). */
export function tenderedTotal(drafts: PaymentDraft[]): number {
  return drafts.reduce((sum, draft) => sum + Math.max(0, draft.amountMinor), 0);
}

/**
 * Остаток, который еще не покрыт другими строками. Используется и как значение
 * по умолчанию для новой строки, и как верхняя граница для безналичной строки.
 */
export function remainingForDraft(dueMinor: number, drafts: PaymentDraft[], draftId?: string): number {
  const covered = drafts
    .filter((draft) => draft.id !== draftId)
    .reduce((sum, draft) => sum + Math.max(0, draft.amountMinor), 0);
  return Math.max(0, dueMinor - covered);
}

/** Непокрытая часть заказа: пока она больше нуля, оплату проводить нельзя. */
export function uncoveredTotal(dueMinor: number, drafts: PaymentDraft[]): number {
  return Math.max(0, dueMinor - tenderedTotal(drafts));
}

/** Сдача = превышение внесенного над суммой к оплате. */
export function changeTotal(dueMinor: number, drafts: PaymentDraft[]): number {
  return Math.max(0, tenderedTotal(drafts) - dueMinor);
}

/**
 * Оплата разрешена, когда есть положительная сумма к оплате, хотя бы одна строка
 * с положительной суммой и внесенного хватает на весь остаток.
 */
export function canSubmitPayment(dueMinor: number, drafts: PaymentDraft[]): boolean {
  if (dueMinor <= 0) return false;
  if (!drafts.some((draft) => draft.amountMinor > 0)) return false;
  return uncoveredTotal(dueMinor, drafts) === 0;
}

/**
 * Верхняя граница для суммы строки: безналичные строки нельзя вводить сверх
 * остатка, иначе backend отклонит capture переплатой, а молча урезать сумму
 * карточного платежа нельзя — это исказило бы финансовую операцию.
 */
export function maxAmountForDraft(dueMinor: number, drafts: PaymentDraft[], draft: PaymentDraft): number | null {
  if (allowsOverTender(draft.methodKind)) return null;
  return remainingForDraft(dueMinor, drafts, draft.id);
}

/**
 * План capture: строки проводятся по порядку, каждая — не больше непроведенного
 * остатка. Урезание затрагивает только наличные (безналичные ограничены вводом),
 * строки с нулевым captured пропускаются — backend требует положительную сумму.
 */
export function buildCapturePlan(dueMinor: number, drafts: PaymentDraft[]): PaymentCaptureStep[] {
  let remaining = Math.max(0, dueMinor);
  const steps: PaymentCaptureStep[] = [];
  for (const draft of drafts) {
    if (remaining <= 0) break;
    const amountMinor = Math.min(Math.max(0, draft.amountMinor), remaining);
    if (amountMinor <= 0) continue;
    steps.push({ draftId: draft.id, method: draft.methodCode, amountMinor });
    remaining -= amountMinor;
  }
  return steps;
}
