// Synthetic Edge boundary. Unknown requests are deliberately left to the launcher.
const date = '2026-01-01T10:00:00Z';
const restaurant = 'lab-restaurant';
const node = 'lab-edge';
const fixture = { id: 'lab-notification', restaurant_id: restaurant, node_device_id: node, notification_key: 'lab-event', kind: 'incident', level: 'warning', scope: 'system', page: '', source: 'Lab', error_code: 'LAB_EVENT', title: 'Тестовое событие', message: 'Синтетическое уведомление информцентра', support_details: '', occurrence_count: 1, first_seen_at: date, last_seen_at: date, created_at: date, updated_at: date };
const employee = 'lab-employee';
const managerPermissions = ['pos.employee_shift.view_current', 'pos.employee_shift.open', 'pos.employee_shift.close', 'pos.employee_shift.recent', 'pos.cash_session.view_current', 'pos.cash_session.open', 'pos.cash_session.close', 'pos.cash_drawer.record_event', 'pos.shift.summary.view', 'pos.floor.view', 'pos.menu.view', 'pos.order.view', 'pos.order.create', 'pos.check.view', 'pos.payment.cash', 'pos.catalog.view', 'pos.kitchen.view', 'pos.kitchen.status.change', 'pos.kitchen.catalog.view', 'pos.inventory.stop_list.view', 'pos.inventory.stop_list.update'];
const cashierPermissions = managerPermissions.filter(p => !['pos.cash_drawer.record_event', 'pos.shift.summary.view'].includes(p));
// Кухонная роль без платёжных прав: по roleLayout.ts любое платёжное право выбирает legacy,
// поэтому только такая роль фактически открывает раскладку KDS v3 (kind 'kitchen').
const kitchenPermissions = ['pos.employee_shift.view_current', 'pos.kitchen.view', 'pos.kitchen.status.change', 'pos.kitchen.catalog.view', 'pos.catalog.view', 'pos.inventory.stop_list.view', 'pos.inventory.stop_list.update'];
const actorFor = role => role === 'kitchen' ? { role_id: 'lab-kitchen', name: 'Lab Kitchen', permissions: kitchenPermissions } : role === 'cashier' ? { role_id: 'lab-cashier', name: 'Lab Cashier', permissions: cashierPermissions } : { role_id: 'lab-manager', name: 'Lab Manager', permissions: managerPermissions };
const stamp = () => new Date().toISOString();
const baseShift = () => ({ id: 'lab-shift', restaurant_id: restaurant, device_id: node, opened_by_employee_id: employee, closed_by_employee_id: null, status: 'open', opened_at: date, closed_at: null, opening_cash_amount: 5000, closing_cash_amount: null, created_at: date, updated_at: date });
const baseCash = () => ({ ...baseShift(), id: 'lab-cash', edge_cash_session_id: 'lab-cash', shift_id: 'lab-shift', sales_point_id: 'lab-sales-point' });

// Общий словарь блюд и цехов для синтетического меню, каталога, стоп-листа и очереди KDS.
const dishNames = ['Nasi Goreng', 'Mie Goreng', 'Sate Ayam', 'Gado Gado', 'Rendang', 'Soto Ayam', 'Bakso', 'Es Teh Manis', 'Kopi Tubruk', 'Pisang Goreng'];
const stationKeys = ['hot-line', 'cold-line', 'bar'];
const sizeFor = dataset => ({ large: 220, stress: 500 })[dataset] ?? 16;
const kitchenOrderStatus = { new: 'queued', accepted: 'accepted', in_progress: 'in_progress', hold: 'in_progress', ready: 'ready', served: 'served', recall: 'in_progress', cancelled: 'cancelled' };

function buildCatalog(dataset) {
  return Array.from({ length: sizeFor(dataset) }, (_, i) => ({ id: `lab-item-${i + 1}`, name: `${dishNames[i % dishNames.length]} ${i + 1}`, kind: 'dish', item_type: 'dish', sku: `SKU-${1000 + i}`, base_unit: 'pcs', active: true }));
}
function buildFolders() {
  return ['Hot dishes', 'Cold dishes', 'Drinks', 'Desserts'].map((name, i) => ({ id: `lab-folder-${i + 1}`, name, sort_order: i, active: true }));
}
// Меню без собственных стоп-флагов: доступность выводится из стоп-листа при чтении (см. menuView).
function buildMenu(dataset) {
  return Array.from({ length: sizeFor(dataset) }, (_, i) => ({ id: `lab-menu-${i + 1}`, catalog_item_id: `lab-item-${i + 1}`, name: `${dishNames[i % dishNames.length]} ${i + 1}`, price: 15000 + (i % 20) * 1000, currency: 'IDR', item_type: 'dish', folder_id: `lab-folder-${(i % 4) + 1}`, active: true, created_at: date, updated_at: date }));
}
// Очередь KDS: created_at закреплён при создании данных; elapsed_seconds корректный сервер
// пересчитывает от текущего времени на каждый запрос (см. обработчик /kitchen/order-queue).
function buildKitchen() {
  const now = Date.now();
  const spec = [{ elapsed: 45, status: 'new', st: 0 }, { elapsed: 130, status: 'accepted', st: 1 }, { elapsed: 240, status: 'in_progress', st: 0 }, { elapsed: 360, status: 'in_progress', st: 2 }, { elapsed: 540, status: 'hold', st: 1 }, { elapsed: 720, status: 'ready', st: 0 }];
  return spec.map((s, i) => {
    const created = new Date(now - s.elapsed * 1000).toISOString();
    const ticket = { id: `lab-ticket-${i + 1}`, order_id: `lab-korder-${i + 1}`, order_line_id: `lab-kline-${i + 1}`, table_name: `A${i + 1}`, name: dishNames[i % dishNames.length], quantity: 1 + (i % 3), unit_code: 'pcs', station_routing_key: stationKeys[s.st], course: null, comment: null, status: s.status, created_at: created, updated_at: created };
    return { order_id: `lab-korder-${i + 1}`, edge_order_id: `lab-korder-${i + 1}`, table_name: `A${i + 1}`, kitchen_order_status: kitchenOrderStatus[s.status], created_at: created, last_status_changed_at: created, tickets: [ticket] };
  });
}
// Стоп-лист — единственный источник правды о недоступности; меню наследует её через menuView.
// Смесь полного стопа (остаток 0) и ограниченного остатка (>0), чтобы были оба состояния.
function buildStopList(dataset) {
  const ids = new Set(['lab-item-3']);
  for (let i = 0; i < sizeFor(dataset); i++) if ((i + 1) % 11 === 0) ids.add(`lab-item-${i + 1}`);
  return [...ids].map((catalog_item_id, i) => ({ id: `lab-stop-${i + 1}`, catalog_item_id, active: true, available_quantity: i % 2 === 1 ? 4 : 0, source: 'manual', reason: '', updated_at: date, sync_state: 'acknowledged', outbox_status: 'sent', outbox_attempts: 0 }));
}
// Проекция меню поверх актуального стоп-листа: как у корректного сервера остаток >0 оставляет
// позицию активной и НЕ заблокированной с отображаемым остатком; blocked только при полном стопе.
function menuView(state) {
  const stopped = new Map(state.stopList.filter(entry => entry.active).map(entry => [entry.catalog_item_id, entry]));
  return state.menu.map(item => {
    const entry = stopped.get(item.catalog_item_id);
    if (!entry) return { ...item, stop_list_active: false, stop_list_blocked: false, stop_list_available_quantity: undefined };
    const quantity = typeof entry.available_quantity === 'number' ? entry.available_quantity : 0;
    const limited = quantity > 0;
    return { ...item, stop_list_active: true, stop_list_blocked: !limited, stop_list_available_quantity: quantity };
  });
}
// Очередь с актуальным серверным elapsed_seconds, пересчитанным от created_at на момент запроса.
function kitchenView(state, nowMs) {
  return state.kitchen.map(order => ({ ...order, elapsed_seconds: Math.max(0, Math.round((nowMs - Date.parse(order.created_at)) / 1000)) }));
}

// Фикстура EDGE-10: несколько УЖЕ открытых заказов в разных залах (lab-floor, lab-terrace),
// чтобы кандидат переключался между заказами и залами без ручного создания данных.
function seedOrders(dataset) {
  if (dataset !== 'open-orders') return [];
  const specs = [['lab-floor-table-1', 'A1'], ['lab-floor-table-2', 'A2'], ['lab-terrace-table-1', 'T1']];
  return specs.map(([table_id, table_name], i) => ({ id: `lab-order-${i + 1}`, edge_order_id: `lab-order-${i + 1}`, restaurant_id: restaurant, device_id: node, shift_id: 'lab-shift', status: 'open', version: 1, table_id, table_name, guest_count: 2 + i, opened_at: date, created_at: date, updated_at: date, lines: [] }));
}

export function createState(settings) {
  const dataset = settings?.dataset;
  return { notifications: [{ ...fixture }], shift: baseShift(), cash: baseCash(), listeners: new Set(), sequence: 0, commands: new Map(), orders: seedOrders(dataset), catalog: buildCatalog(dataset), folders: buildFolders(), menu: buildMenu(dataset), kitchen: buildKitchen(), stopList: buildStopList(dataset) };
}
function publish(state, settings, scope) {
  if (settings?.events === false || settings?.events === 0 || settings?.events === 'off') return;
  const event = { id: String(++state.sequence), type: 'pos.snapshot.invalidate', scope };
  for (const listener of state.listeners) listener(event);
}
function summary(state) { return { cash_session_id: state.cash.id, status: state.cash.status, restaurant_id: restaurant, device_id: node, sales_point_id: 'lab-sales-point', sales_point_name: 'Main', sales_point_label: 'Main', cashier_shift_id: 'lab-shift', business_date_local: '2026-01-01', opened_at: date, closed_at: state.cash.closed_at, opening_cash_amount: 5000, actual_closing_cash_amount: state.cash.closing_cash_amount, expected_cash_amount: 5000, expected_cash_before_withdrawal: 5000, withdrawal_mode: null, withdrawal_amount: null, expected_cash_after_withdrawal: null, variance_amount: null, gross_amount: 0, refund_amount: 0, cancellation_amount: 0, net_amount: 0, check_count: 0, refunded_check_count: 0, cancelled_operation_count: 0, cash_drawer_in_amount: 0, cash_drawer_out_amount: 0, cash_drawer_event_count: 0, cash_drawer_breakdown: [], payment_methods: [], waiters: [], report_verification_state: 'not_generated', generated_report_ids: [], incomplete: false, freshness_marker: date, generated_at: stamp() }; }

export async function handle({ method, path, body, state, settings, query }) {
  const prefix = '/api/v1';
  if (!path.startsWith(prefix + '/')) return;
  const route = path.slice(prefix.length);
  const ok = body => ({ status: 200, body });
  const now = stamp();
  const actor = actorFor(settings?.role);
  const permissions = actor.permissions;
  const entitlements = { 'table-mode': true, 'kitchen-mode': true, 'waiter-space': true };
  if (method === 'GET' && route === '/system/startup-status') return ok({ bootstrap_ready: true, paired: true, node_device_id: node, restaurant_id: restaurant, edge_version: 'lab', cloud_version: 'lab', sales_point_ready: true, employees_ready: true, session_epoch: 'lab-epoch' });
  if (method === 'GET' && route === '/system/pairing-status') return ok({ paired: true, ready: true, node_device_id: node, restaurant_id: restaurant, identity: { id: node, node_device_id: node, restaurant_id: restaurant, status: 'paired', paired_at: date } });
  if (method === 'GET' && route === '/system/provisioning-status') return ok({ node_device_id: node, restaurant_id: restaurant, status: 'paired', paired: true, ready: true });
  if (method === 'GET' && route === '/license/entitlements') return ok({ tenant_id: restaurant, server_id: node, version: 1, status: 'active', entitlements, issued_at: date, expires_at: '2099-01-01T00:00:00.000Z' });
  if (method === 'GET' && route === '/license/capabilities') return ok({ scope: { tenant_id: restaurant, server_id: node }, generation: 'lab', server_now: now, valid_until: '2099-01-01T00:00:00.000Z', allowed: Object.keys(entitlements) });
  if ((method === 'POST' && route === '/auth/pin-login') || (method === 'GET' && route === '/auth/session')) return ok({ session: { id: 'lab-session', restaurant_id: restaurant, node_device_id: node, client_device_id: body?.client_device_id || query?.get('client_device_id') || 'lab-client', employee_id: employee, status: 'active', started_at: date, last_seen_at: now }, actor: { employee_id: employee, restaurant_id: restaurant, role_id: actor.role_id, name: actor.name, permissions }, permissions });
  if (method === 'POST' && route === '/auth/logout') return ok({});
  if (method === 'GET' && route === '/waiter/context') return ok({ restaurant_id: restaurant, employee_id: employee });
  // Раскладки по ролям (KDS v3) включает флаг ресторана; в лабе его поднимает датасет «Edge cases»
  // или кухонная роль (единственная, при которой раскладка реально становится 'kitchen').
  if (method === 'GET' && route === '/ui/settings') return ok({ role_layouts_enabled: settings?.dataset === 'edge' || settings?.role === 'kitchen' });
  if (method === 'GET' && route === '/orders/behavior') return ok({ restaurant_id: restaurant });
  if (method === 'GET' && route === '/currency') return ok({ currency_code: 'IDR', symbol: 'Rp', minor_unit_digits: 0, locale: 'id-ID', display_name: 'Indonesian rupiah' });
  if (method === 'GET' && route === '/payment-methods') return ok([{ code: 'cash', name: 'Cash', kind: 'cash', enabled: true, requires_provider: false, affects_cash_drawer: true }]);
  if (method === 'GET' && route === '/menu/items') return ok(menuView(state));
  if (method === 'GET' && route === '/catalog/items') return ok(state.catalog);
  if (method === 'GET' && route === '/catalog/folders') return ok(state.folders);
  if (method === 'GET' && route === '/kitchen/order-queue') return ok({ orders: kitchenView(state, Date.now()), limit: 100, offset: 0 });
  const ticketMatch = route.match(/^\/kitchen\/tickets\/([^/]+)\/([a-z_]+)$/);
  if (method === 'POST' && ticketMatch) {
    const action = ticketMatch[2];
    const nextStatus = { accept: 'accepted', start: 'in_progress', ready: 'ready', serve: 'served', hold: 'hold', recall: 'recall', cancel: 'cancelled' }[action];
    for (const order of state.kitchen) {
      const ticket = order.tickets.find(row => row.id === decodeURIComponent(ticketMatch[1]));
      if (ticket) {
        if (nextStatus) { ticket.status = nextStatus; ticket.updated_at = now; order.kitchen_order_status = kitchenOrderStatus[nextStatus]; order.last_status_changed_at = now; }
        publish(state, settings, 'kitchen');
        return ok(ticket);
      }
    }
    return { status: 404, body: { code: 'TICKET_NOT_FOUND', message: 'Ticket not found' } };
  }
  if (method === 'GET' && route === '/kitchen/stop-list') return ok(state.stopList);
  if (method === 'POST' && route === '/kitchen/stop-list-updates') {
    const itemId = typeof body?.catalog_item_id === 'string' ? body.catalog_item_id : '';
    const existing = state.stopList.find(entry => entry.catalog_item_id === itemId);
    if (existing) Object.assign(existing, { active: !!body?.active, reason: body?.reason ?? '', available_quantity: body?.available_quantity, updated_at: now, sync_state: 'pending', outbox_status: 'pending' });
    else state.stopList.push({ id: `lab-stop-${state.stopList.length + 1}`, catalog_item_id: itemId, active: !!body?.active, available_quantity: body?.available_quantity, source: 'manual', reason: body?.reason ?? '', updated_at: now, sync_state: 'pending', outbox_status: 'pending', outbox_attempts: 0 });
    publish(state, settings, 'kitchen');
    return ok({ accepted: true });
  }
  if (method === 'GET' && ['/orders/closed', '/cash-drawer-events', '/reports/provider-commissions'].includes(route)) return ok([]);
  if (method === 'GET' && route === '/reports/settlements') return ok({ sales: [], settlements: [], pending_compensations_count: 0 });
  if (method === 'GET' && route === '/orders/active') return ok(state.orders);
  if (method === 'POST' && route === '/orders') {
    const table = typeof body?.table_id === 'string' ? body.table_id : '';
    if (!/^lab-(?:floor|terrace)-table-\d+$/.test(table) || !Number.isInteger(body?.guest_count) || body.guest_count < 1) {
      return { status: 400, body: { error: { code: 'VALIDATION_ERROR', message: 'Select a synthetic table and guest count' } } };
    }
    const id = 'lab-order-' + (state.orders.length + 1);
    const order = { id, edge_order_id: id, restaurant_id: restaurant, device_id: node, shift_id: state.shift.id,
      status: 'open', version: 1, table_id: table, table_name: body.table_name ?? '', guest_count: body.guest_count,
      opened_at: now, created_at: now, updated_at: now, lines: [] };
    state.orders.push(order);
    return ok(order);
  }
  const pricingMatch = route.match(/^\/orders\/(lab-order-\d+)\/pricing$/);
  if (method === 'GET' && pricingMatch) {
    const order = state.orders.find(row => row.id === pricingMatch[1]);
    if (!order) return { status: 404, body: { code: 'ORDER_NOT_FOUND', message: 'Order not found' } };
    return ok({ subtotal_minor: 0, grand_total_minor: 0, lines: [], discounts: [], surcharges: [] });
  }
  if (method === 'GET' && route.startsWith('/orders/lab-order-')) {
    const order = state.orders.find(row => route === '/orders/' + row.id);
    if (order) return ok(order);
  }
  if (method === 'GET' && route === '/employee-shifts/current') return ok(state.shift.status === 'open' ? state.shift : null);
  if (method === 'GET' && route === '/employee-shifts/recent') return ok([state.shift]);
  if (method === 'GET' && route === '/cash-shifts/current') return ok(state.cash.status === 'open' ? state.cash : null);
  if (method === 'GET' && route === '/cash-shifts/opening-preview') return ok({ opening_cash_amount: 5000, carried_over: true });
  if (method === 'GET' && route === '/cash-shifts/lab-cash/summary') return ok(summary(state));
  if (method === 'POST' && route === '/employee-shifts/open') { state.shift = baseShift(); publish(state, settings, 'staff'); return ok(state.shift); }
  if (method === 'POST' && route === '/cash-shifts/open') { state.cash = baseCash(); publish(state, settings, 'cash_session'); return ok(state.cash); }
  if (method === 'POST' && route === '/employee-shifts/lab-shift/close') {
    if (state.cash.status === 'open') return { status: 409, body: { code: 'CASH_SESSION_OPEN', message: 'Cash session is open' } };
    if (state.shift.status === 'closed') return { status: 409, body: { code: 'SHIFT_ALREADY_CLOSED', message: 'Shift is closed' } };
    Object.assign(state.shift, { status: 'closed', closed_at: now, updated_at: now, closed_by_employee_id: employee }); publish(state, settings, 'staff'); return ok(state.shift);
  }
  if (method === 'POST' && route === '/cash-shifts/lab-cash/close') {
    if (body?.command_id && state.commands.has(body.command_id)) return ok(state.commands.get(body.command_id));
    if (state.cash.status === 'closed') return { status: 409, body: { code: 'CASH_SESSION_ALREADY_CLOSED', message: 'Cash session is closed' } };
    Object.assign(state.cash, { status: 'closed', closed_at: now, updated_at: now, closed_by_employee_id: employee, closing_cash_amount: body?.closing_cash_amount ?? 0 });
    if (body?.command_id) state.commands.set(body.command_id, { ...state.cash });
    publish(state, settings, 'cash_session'); return ok(state.cash);
  }
  if (method === 'GET' && route === '/ui/notifications') return ok(state.notifications);
  if (method === 'POST' && route === '/ui/notifications') {
    const existing = state.notifications.find(n => n.notification_key === body.notification_key);
    if (existing) { Object.assign(existing, body, { occurrence_count: existing.occurrence_count + 1, last_seen_at: new Date().toISOString() }); }
    else state.notifications.push({ ...fixture, ...body, id: `lab-notification-${state.notifications.length + 1}`, occurrence_count: 1 });
    publish(state, settings, 'info_center'); return ok(state.notifications);
  }
  if (method === 'POST' && route === '/ui/notifications/recover') {
    const item = state.notifications.find(n => n.notification_key === body.notification_key);
    if (item) item.recovered_at = new Date().toISOString();
    publish(state, settings, 'info_center'); return ok(state.notifications);
  }
  if (method === 'POST' && route === '/ui/notifications/clear-acknowledged') {
    state.notifications = state.notifications.filter(n => !n.acknowledged_at); publish(state, settings, 'info_center'); return ok(state.notifications);
  }
  const match = route.match(/^\/ui\/notifications\/([^/]+)(?:\/(read|acknowledge))?$/);
  if (match && ((method === 'POST' && match[2]) || (method === 'DELETE' && !match[2]))) {
    const item = state.notifications.find(n => n.id === decodeURIComponent(match[1]));
    if (item && method === 'DELETE') state.notifications = state.notifications.filter(n => n !== item);
    else if (item) item[match[2] === 'read' ? 'read_at' : 'acknowledged_at'] = new Date().toISOString();
    publish(state, settings, 'info_center'); return ok(state.notifications);
  }
  if (method === 'GET' && route === '/floor-plans') return ok([{ id: 'lab-floor', restaurant_id: restaurant, name: 'Основной зал', active: true }, { id: 'lab-terrace', restaurant_id: restaurant, name: 'Терраса', active: true }]);
  if (method === 'GET' && route === '/floor/sections') return ok([{ id: 'lab-section', restaurant_id: restaurant, name: 'Основной зал', mode: 'hall_section', floor_plan_id: 'lab-floor', is_default: true, is_active: true, version: 1 }, { id: 'lab-terrace-section', restaurant_id: restaurant, name: 'Терраса', mode: 'hall_section', floor_plan_id: 'lab-terrace', is_default: false, is_active: true, version: 1 }]);
  if (method === 'GET' && route === '/tables') {
    const floor = query?.get('floor_plan_id') || 'lab-floor';
    if (!['lab-floor', 'lab-terrace'].includes(floor)) return ok([]);
    const terrace = floor === 'lab-terrace';
    const count = ({ large: 250, stress: 500 })[settings?.dataset] ?? 4;
    const rowHeight = 96 / Math.ceil(count / 20);
    return ok(Array.from({ length: count }, (_, i) => ({ id: `${floor}-table-${i + 1}`, restaurant_id: restaurant, floor_plan_id: floor, section_id: terrace ? 'lab-terrace-section' : 'lab-section', is_default: false, name: `${terrace ? 'T' : 'A'}${i + 1}`, seats: terrace ? 2 : 4, active: true, layout: { x_percent: String(2 + (i % 20) * 4.8), y_percent: String(2 + Math.floor(i / 20) * rowHeight), width_percent: '3', height_percent: String(Math.min(5, rowHeight * 0.8)), shape: terrace ? 'circle' : 'rectangle', rotation_degrees: 0 } })));
  }
}
export function stream({ path, request, response, settings, getSettings, state }) {
  if (path !== '/api/v1/ui/events' && path !== '/api/v1/system/events') return false;
  response.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
  response.write(': lab connected\n\n');
  const listener = event => response.write(`data: ${JSON.stringify(event)}\n\n`);
  state.listeners.add(listener);
  if (settings?.events !== false && settings?.events !== 0 && settings?.events !== 'off') listener({ id: String(++state.sequence), type: 'pos.snapshot.required', scope: path.includes('/ui/') ? 'info_center' : 'all' });
  const timer = setInterval(() => response.write(': keepalive\n\n'), 15000);
  let previous = Date.now(), credits = 0;
  const generator = setInterval(() => {
    const now = Date.now();
    const rate = Number((getSettings?.() ?? settings)?.events);
    if (!Number.isFinite(rate) || rate <= 0) credits = 0;
    else {
      credits += (now - previous) * rate / 60000;
      const count = Math.floor(credits);
      credits -= count;
      for (let i = 0; i < count; i++) listener({ id: String(++state.sequence), type: 'pos.snapshot.invalidate', scope: path.includes('/ui/') ? 'info_center' : 'all' });
    }
    previous = now;
  }, 250);
  // Burst ведёт реальное содержимое InfoCenter на границе уведомлений (/ui/notifications),
  // а не только invalidate-сигналы: между refetch GET /ui/notifications возвращает изменившиеся
  // данные. Два наблюдаемых эффекта по роли оператора задания:
  //   manager (EDGE-01) — один повторяющийся инцидент эскалирует: occurrence_count растёт,
  //     last_seen_at обновляется, при накоплении повторов уровень warning→danger (счётчик/цвет);
  //   cashier (EDGE-02) — приходят НОВЫЕ отдельные уведомления: длина списка и число непрочитанных
  //     растут со временем. Кадр мутации не привязан к частоте событий (раз в секунду, с потолком),
  //     чтобы содержимое менялось читаемо, пока invalidate-поток идёт на полной частоте.
  let infoCenterBurst = null;
  if (path === '/api/v1/ui/events' && settings?.scenario === 'burst') {
    let step = 0;
    infoCenterBurst = setInterval(() => {
      const live = getSettings?.() ?? settings;
      if (live?.scenario !== 'burst') return;
      step += 1;
      const at = new Date().toISOString();
      if (live?.role === 'cashier') {
        if (state.notifications.length < 24) {
          state.notifications.push({ ...fixture, id: `lab-burst-${state.sequence}-${step}`, notification_key: `lab-burst-${step}`, title: `Синтетическое событие ${step}`, message: `Поток информцентра: событие №${step}`, level: step % 4 === 0 ? 'danger' : 'warning', first_seen_at: at, last_seen_at: at, created_at: at, updated_at: at, occurrence_count: 1 });
        }
      } else {
        const recurring = state.notifications.find(n => n.notification_key === 'lab-event');
        if (recurring) {
          recurring.occurrence_count += 1;
          recurring.last_seen_at = at;
          recurring.updated_at = at;
          if (recurring.occurrence_count >= 5) { recurring.level = 'danger'; recurring.title = 'Критическое событие'; recurring.message = 'Повторяющийся инцидент эскалирован'; }
        }
      }
      listener({ id: String(++state.sequence), type: 'pos.snapshot.invalidate', scope: 'info_center' });
    }, 1000);
  }
  request.on('close', () => { clearInterval(timer); clearInterval(generator); if (infoCenterBurst) clearInterval(infoCenterBurst); state.listeners.delete(listener); });
  return true;
}
