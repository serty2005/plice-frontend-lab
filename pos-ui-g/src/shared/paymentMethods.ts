import type { Messages } from './i18n/ru';
import type { BackendPaymentMethodRef } from './api/schemas';

export function builtinPaymentMethods(messages: Messages): BackendPaymentMethodRef[] {
  return [
    {
      code: 'cash',
      name: messages.modals.paymentMethodCash,
      kind: 'cash',
      enabled: true,
      requires_provider: false,
      affects_cash_drawer: true,
      sort_order: 0,
    },
    {
      code: 'card',
      name: messages.modals.paymentMethodCard,
      kind: 'card',
      enabled: true,
      requires_provider: false,
      affects_cash_drawer: false,
      sort_order: 10,
    },
    {
      code: 'other',
      name: messages.modals.paymentMethodOther,
      kind: 'other',
      enabled: true,
      requires_provider: false,
      affects_cash_drawer: false,
      sort_order: 20,
    },
  ];
}

export function paymentMethodDisplayName(messages: Messages, code: string, name?: string) {
  if (name?.trim()) return name;
  switch (code) {
    case 'cash':
      return messages.modals.paymentMethodCash;
    case 'card':
      return messages.modals.paymentMethodCard;
    case 'other':
      return messages.modals.paymentMethodOther;
    default:
      return code;
  }
}

export function paymentMethodDomId(code: string) {
  return code.toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '') || 'custom';
}
