import { z } from 'zod';
import { apiBase, request, requestOptional } from '../../shared/api/client';
import { Restaurant } from '../organization';
import { sectionPrintRouteSchema, SectionPrintRoute, printerSchema, Printer, printerConflictSchema, PrinterConflict, receiptTemplateSchema, ReceiptTemplate } from './schemas';
type Payload = Record<string, unknown>;

function post<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'POST', body: JSON.stringify(payload) }); }
function patch<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'PATCH', body: JSON.stringify(payload) }); }
function put<T>(path: string, schema: z.ZodType<T>, payload: Payload) { return request(path, schema, { method: 'PUT', body: JSON.stringify(payload) }); }
function query(restaurantId: string) { return `restaurant_id=${encodeURIComponent(restaurantId)}`; }
function optionalRestaurantQuery(restaurantId?: string) { const trimmed = restaurantId?.trim() ?? ''; return trimmed ? `?${query(trimmed)}` : ''; }

export function listReceiptTemplates(filter?: { restaurant_id?: string; document_type?: string }): Promise<ReceiptTemplate[]> {
  const params = new URLSearchParams();
  if (filter?.restaurant_id) params.set('restaurant_id', filter.restaurant_id);
  if (filter?.document_type) params.set('document_type', filter.document_type);
  const qs = params.toString();
  return request(`/receipt-templates${qs ? `?${qs}` : ''}`, z.array(receiptTemplateSchema));
}

export function createReceiptTemplate(payload: Payload): Promise<ReceiptTemplate> {
  return post('/receipt-templates', receiptTemplateSchema, payload);
}

export function updateReceiptTemplate(id: string, payload: Payload): Promise<ReceiptTemplate> {
  return patch(`/receipt-templates/${encodeURIComponent(id)}`, receiptTemplateSchema, payload);
}

export function deactivateReceiptTemplate(id: string): Promise<ReceiptTemplate> {
  return post(`/receipt-templates/${encodeURIComponent(id)}/deactivate`, receiptTemplateSchema, {});
}

// buildReceiptPreviewContext предоставляет валидный демонстрационный контекст
// для каждого поддержанного document_type, чтобы preview не зависел от live-заказа.
export function buildReceiptPreviewContext(documentType: string) {
  const base = {
    restaurant_name: 'Demo Restaurant',
    restaurant_address: 'Jl. Sudirman 1',
    cashier_name: 'Cashier',
    shift_number: 1,
    business_date: '2026-07-06',
    printed_at: '2026-07-06 12:00',
    currency_code: 'IDR',
    currency_symbol: 'Rp',
    currency_minor_unit_digits: 0,
    lines: [
      { name: 'Adult ticket', quantity: 2, total_minor: 300000, unit_price_minor: 150000, modifiers: [] },
    ],
    subtotal_minor: 300000,
    discount_total_minor: 0,
    tax_total_minor: 0,
    total_minor: 300000,
  };
  switch (documentType) {
    case 'ticket':
      return {
        ...base,
        ticket_display_number: '0001',
        qr_payload: 'MHT1:018f0000-0000-7000-8000-000000000001',
        service_name: 'Adult ticket',
        category_name: 'Tickets',
        sale_date_local: '2026-07-06',
        sale_time_local: '12:00:00',
        price_minor: 150000,
        validity_date_local: '2026-07-06',
      };
    case 'report':
      return {
        ...base,
        sales_point_name: 'Main cashier',
        session_number: 'CS-001',
        device_name: 'Edge 1',
        opened_at: '2026-07-06 10:00',
        closed_at: '2026-07-06 12:00',
        payment_methods: [{ method_name: 'Cash', method: 'cash', captured_minor: 300000 }],
        gross_minor: 300000,
        refund_minor: 0,
        cancellation_minor: 0,
        net_minor: 300000,
        check_count: 1,
        refunded_check_count: 0,
        cancelled_operation_count: 0,
        cash_drawer_in_minor: 300000,
        cash_drawer_out_minor: 0,
        cash_drawer_event_count: 1,
        opening_cash_minor: 0,
        expected_cash_before_withdrawal_minor: 300000,
        withdrawal_mode: 'none',
        withdrawal_amount_minor: 0,
        expected_cash_after_withdrawal_minor: 300000,
        has_actual_cash: true,
        actual_cash_minor: 300000,
        has_variance: false,
        variance_minor: 0,
        cashier_confirmed: true,
        incomplete: false,
        is_copy: false,
      };
    case 'cash_in_out':
      return {
        ...base,
        movement_type: 'cash_in',
        amount_minor: 100000,
        reason: 'Opening float',
      };
    default:
      return {
        ...base,
        precheck_number: 'P-0001',
        sales_point_name: 'Main cashier',
        cash_session_short_id: 'CS-001',
        device_id: 'edge-1',
        opened_at: '2026-07-06 10:00',
        expected_cash_minor: 300000,
        opening_cash_minor: 0,
        gross_minor: 300000,
        net_minor: 300000,
        check_count: 1,
        payment_methods: [{ method_name: 'Cash', method: 'cash', captured_minor: 300000 }],
      };
  }
}

export async function previewReceiptTemplate(payload: {
  content: string;
  document_type: string;
  cpl: number;
}): Promise<string> {
  const res = await fetch(`${apiBase}/receipts/preview`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({
      template_content: payload.content,
      document_type: payload.document_type,
      cpl: payload.cpl,
      print_context: buildReceiptPreviewContext(payload.document_type),
    }),
  });
  if (!res.ok) throw new Error(`Preview failed: ${res.status}`);
  return res.text();
}

export function listPrinters(restaurantId: string): Promise<Printer[]> {
  return request(`/printers?${query(restaurantId)}`, z.array(printerSchema));
}

export function createPrinter(payload: Payload): Promise<Printer> {
  return post('/printers', printerSchema, payload);
}

export function updatePrinter(id: string, payload: Payload): Promise<Printer> {
  return patch(`/printers/${encodeURIComponent(id)}`, printerSchema, payload);
}

export function deactivatePrinter(id: string): Promise<Printer> {
  return request(`/printers/${encodeURIComponent(id)}`, printerSchema, { method: 'DELETE' });
}

export function listPrinterConflicts(restaurantId: string): Promise<PrinterConflict[]> {
  return request(`/printer-conflicts?${query(restaurantId)}`, z.array(printerConflictSchema));
}

export function resolvePrinterConflict(id: string, choice: 'cloud' | 'edge' | 'merge', merged?: Printer): Promise<PrinterConflict> {
  return post(`/printer-conflicts/${encodeURIComponent(id)}/resolve`, printerConflictSchema, { choice, merged });
}

/** Читает ресторанную проекцию Edge-local маршрутов, не отправляя назначений. */
export function listSectionPrintRoutes(restaurantId:string):Promise<SectionPrintRoute[]> {
 return request(`/section-print-routes?${query(restaurantId)}`,z.array(sectionPrintRouteSchema));
}
