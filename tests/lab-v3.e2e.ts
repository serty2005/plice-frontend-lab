import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

const port = Number(process.env.LAB_TEST_PORT ?? 4270);

async function open(page: Page, request: APIRequestContext, area: 'edge' | 'platform', start: string, settings: Record<string, unknown>) {
  const response = await request.post('/__lab/sessions', { data: { area, settings } });
  expect(response.status()).toBe(201);
  const { id } = await response.json();
  await page.goto(`http://${id}.localhost:${port + (area === 'edge' ? 2 : 3)}/__lab/launch?` + new URLSearchParams({ id, start }));
  return id as string;
}

test('scenario links preserve the cash reconciliation setup', async ({ page }) => {
  await page.goto('/?area=edge');
  await page.getByText('Launch catalog', { exact: true }).click();
  await page.locator('article').filter({ hasText: 'EDGE-03' }).getByRole('button', { name: 'Load launch' }).click();
  const params = new URL(page.url()).searchParams;
  expect(Object.fromEntries(params)).toMatchObject({ exercise: 'EDGE-03', version: 'lab-v0.3.0', role: 'manager',
    start: '/', viewport: 'terminal', dataset: 'standard', scenario: 'conflict', faultPath: '/api/v1/cash-shifts/lab-cash/close' });
  await page.reload();
  await expect(page.getByRole('combobox', { name: /^Scenario/ })).toHaveValue('conflict');
  await expect(page.getByRole('combobox', { name: /^Role/ })).toHaveValue('manager');
});

test('Platform Monitoring pages, reports a load error, and recovers on refresh', async ({ page, request }) => {
  const path = '/platform/observability/v1/incidents';
  const id = await open(page, request, 'platform', '/platform-monitoring', { role: 'admin', dataset: 'stress' });
  const rows = page.locator('tbody tr');
  await expect(rows).toHaveCount(25);
  const first = await rows.first().locator('code').first().innerText();
  const next = page.waitForResponse(response => response.url().includes('cursor=25') && response.ok());
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await next;
  await expect(rows.first().locator('code').first()).not.toHaveText(first);
  await page.getByRole('button', { name: 'Previous', exact: true }).click();
  await expect(rows.first().locator('code').first()).toHaveText(first);
  await request.post(`/__lab/sessions/${id}`, { data: { scenario: 'unavailable', faultPath: path, delay: 100 } });
  const failure = page.waitForResponse(response => new URL(response.url()).pathname === path && response.status() === 503);
  await page.getByRole('button', { name: 'Refresh', exact: true }).click();
  await failure;
  await expect(page.getByRole('alert')).toBeVisible();
  await request.post(`/__lab/sessions/${id}`, { data: { scenario: 'normal' } });
  await page.getByRole('button', { name: 'Refresh', exact: true }).click();
  await expect(rows).toHaveCount(25);
});

const edgeApi = (id: string, path: string) => `http://${id}.localhost:${port + 2}/api/v1${path}`;

test('Edge POS and KDS launches load with their presets', async ({ page }) => {
  await page.goto('/?area=edge');
  await page.getByText('Launch catalog', { exact: true }).click();
  const expected: Record<string, Record<string, string>> = {
    'EDGE-07': { exercise: 'EDGE-07', role: 'manager', start: '/', viewport: 'touch', events: '120' },
    'EDGE-08': { exercise: 'EDGE-08', role: 'manager', start: '/', viewport: 'touch', dataset: 'large' },
    'EDGE-09': { exercise: 'EDGE-09', role: 'manager', start: '/', viewport: 'terminal' },
    'EDGE-10': { exercise: 'EDGE-10', role: 'manager', start: '/mobile/waiter', viewport: 'touch', dataset: 'large' },
  };
  for (const [id, match] of Object.entries(expected)) {
    await page.locator('article').filter({ hasText: id }).getByRole('button', { name: 'Load launch' }).click();
    expect(Object.fromEntries(new URL(page.url()).searchParams)).toMatchObject(match);
  }
});

test('Edge kitchen queue mock serves multiple stations and a role-layout flag', async ({ page, request }) => {
  const classic = await open(page, request, 'edge', '/', { role: 'manager', events: 120 });
  const queue = await (await request.get(edgeApi(classic, '/kitchen/order-queue'))).json();
  expect(queue.orders.length).toBeGreaterThan(1);
  const stations = new Set(queue.orders.flatMap((order: { tickets: { station_routing_key: string }[] }) => order.tickets.map(ticket => ticket.station_routing_key)));
  expect(stations.size).toBeGreaterThanOrEqual(2);
  expect((await (await request.get(edgeApi(classic, '/ui/settings'))).json()).role_layouts_enabled).toBe(false);
  const v3 = await open(page, request, 'edge', '/', { role: 'manager', dataset: 'edge' });
  expect((await (await request.get(edgeApi(v3, '/ui/settings'))).json()).role_layouts_enabled).toBe(true);
});

test('Edge stop list and large waiter menu mocks respond in a session', async ({ page, request }) => {
  const kitchen = await open(page, request, 'edge', '/', { role: 'manager', dataset: 'large' });
  const catalog = await (await request.get(edgeApi(kitchen, '/catalog/items'))).json();
  expect(catalog.length).toBe(220);
  const stop = await request.post(edgeApi(kitchen, '/kitchen/stop-list-updates'), { data: { catalog_item_id: 'lab-item-5', active: true, reason: 'test', available_quantity: 0 } });
  expect(stop.ok()).toBe(true);
  const stopList = await (await request.get(edgeApi(kitchen, '/kitchen/stop-list'))).json();
  expect(stopList.some((entry: { catalog_item_id: string; active: boolean }) => entry.catalog_item_id === 'lab-item-5' && entry.active)).toBe(true);
  const waiter = await open(page, request, 'edge', '/mobile/waiter', { role: 'manager', dataset: 'large' });
  const menu = await (await request.get(edgeApi(waiter, '/menu/items'))).json();
  expect(menu.length).toBe(220);
  expect(menu.some((item: { stop_list_active?: boolean }) => item.stop_list_active)).toBe(true);
});

test('Edge uses the cashier actor, opens Info Center and reloads after local SSE', async ({ page, request }) => {
  await open(page, request, 'edge', '/', { role: 'cashier', scenario: 'burst', events: 600 });
  const login = page.waitForResponse(response => response.url().endsWith('/api/v1/auth/pin-login') && response.ok());
  for (let i = 0; i < 4; i++) await page.locator('[data-skbtn="1"]').first().click();
  const { actor } = await (await login).json();
  expect(actor.name).toBe('Lab Cashier');
  expect(actor.permissions).not.toContain('pos.shift.summary.view');
  await expect(page.getByRole('button', { name: /Table · A1 · Free/ }).first()).toBeVisible();
  await page.getByRole('button', { name: /^Info Center/i }).click();
  await expect(page.getByRole('dialog', { name: 'Info Center', exact: true })).toBeVisible();
  const notifications = page.waitForResponse(response => response.url().endsWith('/api/v1/ui/notifications') && response.ok());
  await notifications;
});
