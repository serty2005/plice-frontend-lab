import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createState, handle, stream } from './mock.mjs';
const settings = { events: true }, state = createState(settings);
const call = (method, path, body) => handle({method, path: `/api/v1${path}`, body, query: new URLSearchParams(), settings, state});
assert.equal((await call('GET', '/system/startup-status')).body.bootstrap_ready, true);
assert.equal((await call('POST', '/auth/pin-login', {client_device_id:'client'})).body.session.client_device_id, 'client');
assert.ok((await call('GET', '/license/capabilities')).body.allowed.includes('table-mode'));
assert.equal((await call('GET', '/tables')).body[0].layout.shape, 'rectangle');
const req = new EventEmitter(), frames = [];
const res = { writeHead(status, headers) { assert.equal(status, 200); assert.equal(headers['Content-Type'], 'text/event-stream'); }, write(frame) { frames.push(frame); } };
assert.equal(stream({path:'/api/v1/ui/events',request:req,response:res,settings,state}), true);
assert.equal(JSON.parse(frames.find(frame => frame.startsWith('data: ')).slice(6)).type, 'pos.snapshot.required');
assert.equal((await call('POST', '/employee-shifts/lab-shift/close', {})).status, 409);
const closed = await call('POST', '/cash-shifts/lab-cash/close', {command_id:'once', closing_cash_amount:5000});
assert.equal(closed.body.status, 'closed');
assert.deepEqual((await call('POST', '/cash-shifts/lab-cash/close', {command_id:'once'})).body, closed.body);
assert.equal((await call('POST', '/cash-shifts/lab-cash/close', {command_id:'other'})).status, 409);
assert.equal((await call('POST', '/employee-shifts/lab-shift/close', {})).body.status, 'closed');
assert.equal((await call('GET', '/employee-shifts/current')).body, null);
assert.ok(frames.some(frame => frame.includes('cash_session')));
req.emit('close'); assert.equal(state.listeners.size, 0);
assert.equal(await call('GET', '/unknown'), undefined);
assert.equal(createState(settings).cash.status, 'open');
console.log('Edge mock startup, login, floor, SSE, close/conflict, replay and reset passed');

const cashier = await handle({method:'POST', path:'/api/v1/auth/pin-login', body:{}, settings:{role:'cashier'}, state});
const manager = await handle({method:'POST', path:'/api/v1/auth/pin-login', body:{}, settings:{role:'manager'}, state});
assert.ok(manager.body.actor.permissions.includes('pos.cash_drawer.record_event'));
assert.ok(!cashier.body.actor.permissions.includes('pos.cash_drawer.record_event'));
assert.equal((await call('GET', '/currency')).body.currency_code, 'IDR');
for (const floor of ['lab-floor', 'lab-terrace']) {
  const result = await handle({method:'GET',path:'/api/v1/tables',query:new URLSearchParams({floor_plan_id:floor}),settings:{dataset:'large'},state});
  assert.equal(result.body.length, 250);
  assert.ok(result.body.every(table => table.floor_plan_id === floor));
}
let liveSettings = {events:0};
const liveRequest = new EventEmitter(), liveFrames = [];
stream({path:'/api/v1/ui/events',request:liveRequest,response:{writeHead(){},write(frame){liveFrames.push(frame);}},settings:liveSettings,getSettings:()=>liveSettings,state});
await new Promise(resolve=>setTimeout(resolve,300));
assert.equal(liveFrames.filter(frame=>frame.startsWith('data:')).length,0);
liveSettings = {events:1200};
await new Promise(resolve=>setTimeout(resolve,350));
assert.ok(liveFrames.some(frame=>frame.includes('pos.snapshot.invalidate')));
liveRequest.emit('close');
console.log('Roles, IDR, 500 scoped tables and live SSE rate passed');

// Проекция меню из стоп-листа: полный стоп (blocked) против ограниченного остатка (available, не blocked).
const menu = (await call('GET', '/menu/items')).body;
const fullStop = menu.find(item => item.catalog_item_id === 'lab-item-3');
assert.equal(fullStop.stop_list_active, true); assert.equal(fullStop.stop_list_blocked, true); assert.equal(fullStop.stop_list_available_quantity, 0);
const limited = menu.find(item => item.catalog_item_id === 'lab-item-11');
assert.equal(limited.stop_list_active, true); assert.equal(limited.stop_list_blocked, false); assert.equal(limited.stop_list_available_quantity, 4);
assert.equal(menu.find(item => item.catalog_item_id === 'lab-item-1').stop_list_active, false);
// Обновление стоп-листа — единый источник правды для меню.
await call('POST', '/kitchen/stop-list-updates', { catalog_item_id: 'lab-item-1', active: true, available_quantity: 7 });
const afterLimited = (await call('GET', '/menu/items')).body.find(item => item.catalog_item_id === 'lab-item-1');
assert.equal(afterLimited.stop_list_blocked, false); assert.equal(afterLimited.stop_list_available_quantity, 7);
await call('POST', '/kitchen/stop-list-updates', { catalog_item_id: 'lab-item-1', active: true, available_quantity: 0 });
assert.equal((await call('GET', '/menu/items')).body.find(item => item.catalog_item_id === 'lab-item-1').stop_list_blocked, true);
// elapsed_seconds — живое серверное время, растёт между запросами.
const first = (await call('GET', '/kitchen/order-queue')).body.orders.find(order => order.order_id === 'lab-korder-1').elapsed_seconds;
await new Promise(resolve => setTimeout(resolve, 1100));
const second = (await call('GET', '/kitchen/order-queue')).body.orders.find(order => order.order_id === 'lab-korder-1').elapsed_seconds;
assert.ok(second > first);
// Кухонная роль без платёжных прав — признак раскладки KDS v3.
const kitchen = await handle({ method: 'POST', path: '/api/v1/auth/pin-login', body: {}, settings: { role: 'kitchen' }, state });
assert.ok(!kitchen.body.actor.permissions.includes('pos.payment.cash'));
assert.ok(kitchen.body.actor.permissions.includes('pos.kitchen.view'));
assert.equal((await handle({ method: 'GET', path: '/api/v1/ui/settings', query: new URLSearchParams(), settings: { role: 'kitchen' }, state })).body.role_layouts_enabled, true);
console.log('Menu stop-list projection, live elapsed and kitchen role passed');

const orderState = createState({dataset:'open-orders'});
const pricing = await handle({method:'GET',path:'/api/v1/orders/lab-order-1/pricing',query:new URLSearchParams(),settings:{dataset:'open-orders'},state:orderState});
assert.equal(pricing?.status, 200);
assert.equal(pricing.body.grand_total_minor, 0);
assert.equal(pricing.body.subtotal_minor, 0);
assert.equal((await handle({method:'GET',path:'/api/v1/orders/lab-order-999/pricing',query:new URLSearchParams(),settings:{},state:orderState}))?.status, 404);
console.log('Open order pricing passed');
