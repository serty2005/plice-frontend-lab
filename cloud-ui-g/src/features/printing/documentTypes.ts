import { hasEntitlement, type ProductModuleId } from '../../shared/licenseModules';
import type { ReceiptTemplateDocumentType } from './schemas';

const requirements: Partial<Record<ReceiptTemplateDocumentType, ProductModuleId>> = {
  precheck: 'table-mode', ticket: 'ticket-mode', kitchen_service: 'kitchen-mode',
};
const types: ReceiptTemplateDocumentType[] = ['precheck', 'check_nonfiscal', 'ticket', 'kitchen_service', 'report', 'cash_in_out', 'acceptance'];

/** Известные типы печати используют текущую projection; базовая печать не требует модуля. */
export function selectReceiptTemplateTypes(entitlements: Record<string, boolean>): ReceiptTemplateDocumentType[] {
  return types.filter(type => !requirements[type] || hasEntitlement(entitlements, requirements[type]));
}
