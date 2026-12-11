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
const platformApi = (id: string, path: string) => `http://${id}.localhost:${port + 3}${path}`;

test('Platform operations feed renders and dispatch is idempotent for one intent', async ({ page, request }) => {
  const id = await open(page, request, 'platform', '/platform-operations', { role: 'admin', dataset: 'platform-operations' });
  const frameRows = page.locator('.operations-event-table tbody tr');
  await expect(frameRows).toHaveCount(25);
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(frameRows).toHaveCount(23);

  const catalog = await (await request.get(platformApi(id, '/platform/operations/v1/workflows'))).json();
  expect(catalog.workflows.length).toBe(8);
  expect(catalog.dispatch_enabled).toBe(true);
  const dispatch = (key: string) => request.post(platformApi(id, `/platform/operations/v1/workflows/${catalog.workflows[0]}/runs`), {
    data: { idempotency_key: key, scope: 'platform', expected_revision: catalog.definition_sha },
  });
  const first = await dispatch('019a70cc-0000-7000-8000-0000000000aa');
  expect(first.status()).toBe(202);
  const firstReceipt = await first.json();
  expect(firstReceipt.dispatch_state).toBe('acknowledged');
  const repeat = await dispatch('019a70cc-0000-7000-8000-0000000000aa');
  expect(repeat.status()).toBe(200);
  expect((await repeat.json()).operation_id).toBe(firstReceipt.operation_id);
  const stored = await (await request.get(platformApi(id, `/platform/operations/v1/workflow-runs/${firstReceipt.operation_id}`))).json();
  expect(stored.operation_id).toBe(firstReceipt.operation_id);
});

test('Platform deployment card renders overview, devices and operations tabs', async ({ page, request }) => {
  const org = '019a7006-0000-7000-8000-000000000001', dep = '019a7106-0000-7000-8000-000000000001';
  await open(page, request, 'platform', `/organizations/${org}/deployments/${dep}`, { role: 'admin', dataset: 'platform-deployment' });
  await expect(page.getByRole('heading', { level: 1, name: 'Harbor Line Flagship' })).toBeVisible();

  await page.locator('#server-tab-devices').click();
  const nodeRows = page.locator('#server-panel-devices .data-table tbody tr');
  await expect(nodeRows).toHaveCount(24);

  await page.locator('#server-tab-operations').click();
  const operationRows = page.locator('#server-panel-operations .operations-table tbody tr');
  await expect(operationRows.first()).toBeVisible();
  const total = await operationRows.count();
  expect(total).toBeGreaterThanOrEqual(24);
  await page.locator('#server-panel-operations .filter-chip').last().click();
  expect(await operationRows.count()).toBeLessThan(total);
});

test('Platform license queue decides a request and moves it to history', async ({ page, request }) => {
  await open(page, request, 'platform', '/license-requests', { role: 'admin', dataset: 'platform-licenses' });
  const pendingRows = page.locator('#license-queue-panel-pending tbody tr');
  await expect(pendingRows.first()).toBeVisible();
  const before = await pendingRows.count();
  expect(before).toBeGreaterThan(0);

  await pendingRows.first().getByRole('button', { name: /review/i }).click();
  const review = page.locator('.license-request-review');
  await expect(review).toBeVisible();
  await review.locator('textarea').fill('Reviewed during the lab exercise');
  const decided = page.waitForResponse((response) => response.url().includes('/decision') && response.request().method() === 'POST');
  await review.getByRole('button').first().click();
  const response = await decided;
  expect(response.status()).toBe(200);
  await expect(page.locator('#license-queue-panel-history tbody tr').first()).toBeVisible();
  await page.locator('#license-queue-tab-pending').click();
  await expect(pendingRows).toHaveCount(before - 1);
});

test('Edge POS and KDS launches load with their presets', async ({ page }) => {
  await page.goto('/?area=edge');
  await page.getByText('Launch catalog', { exact: true }).click();
  const expected: Record<string, Record<string, string>> = {
    'EDGE-07': { exercise: 'EDGE-07', role: 'manager', start: '/', viewport: 'touch', events: '20', scenario: 'slow', faultPath: '/api/v1/kitchen/order-queue', delay: '200' },
    'EDGE-08': { exercise: 'EDGE-08', role: 'kitchen', start: '/', viewport: 'touch', dataset: 'large', events: '0' },
    'EDGE-10': { exercise: 'EDGE-10', role: 'manager', start: '/mobile/waiter', viewport: 'touch', dataset: 'open-orders' },
  };
  for (const [id, match] of Object.entries(expected)) {
    await page.locator('article').filter({ hasText: id }).getByRole('button', { name: 'Load launch' }).click();
    expect(Object.fromEntries(new URL(page.url()).searchParams)).toMatchObject(match);
  }
});

async function signIn(page: Page) {
  for (let i = 0; i < 4; i++) await page.locator('[data-skbtn="1"]').first().click();
}

test('Edge kitchen queue renders the role-layout v3 board for the Kitchen role', async ({ page, request }) => {
  const id = await open(page, request, 'edge', '/', { role: 'kitchen', viewport: 'touch', events: 0 });
  // The Kitchen role carries no payment permission, so resolveRoleLayoutKind returns 'kitchen'
  // and the app mounts KitchenLayoutOrders (v3) rather than the classic mode board.
  expect((await (await request.get(edgeApi(id, '/ui/settings'))).json()).role_layouts_enabled).toBe(true);
  await signIn(page);
  // Station routing-key chips and the queue/ready counters are specific to the v3 layout.
  for (const station of ['hot-line', 'cold-line', 'bar']) {
    await expect(page.getByRole('button', { name: station, exact: true })).toBeVisible();
  }
  await expect(page.getByRole('button', { name: 'Accept' }).first()).toBeVisible();
  // The mock reports live server time: elapsed_seconds grows between two reads of the same queue.
  const first = (await (await request.get(edgeApi(id, '/kitchen/order-queue'))).json()).orders;
  expect(first.length).toBeGreaterThan(1);
  const stations = new Set(first.flatMap((order: { tickets: { station_routing_key: string }[] }) => order.tickets.map(ticket => ticket.station_routing_key)));
  expect(stations.size).toBeGreaterThanOrEqual(2);
  await page.waitForTimeout(1200);
  const second = (await (await request.get(edgeApi(id, '/kitchen/order-queue'))).json()).orders;
  const before = first.find((o: { order_id: string }) => o.order_id === 'lab-korder-1').elapsed_seconds;
  const after = second.find((o: { order_id: string }) => o.order_id === 'lab-korder-1').elapsed_seconds;
  expect(after).toBeGreaterThan(before);
});

test('Edge Manager reaches the same queue through the classic Kitchen mode board', async ({ page, request }) => {
  const id = await open(page, request, 'edge', '/', { role: 'manager', viewport: 'touch', events: 0 });
  // A payment-bearing role keeps the legacy shell even with the flag on, so the queue is reached
  // through the KDS mode toggle (the classic KitchenOrdersTab), not the v3 layout.
  expect((await (await request.get(edgeApi(id, '/ui/settings'))).json()).role_layouts_enabled).toBe(false);
  await signIn(page);
  await page.getByRole('button', { name: 'Open terminal menu' }).click();
  await page.getByRole('button', { name: /KDS terminal/i }).first().click();
  await expect(page.getByText('Kitchen mode', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Accept' }).first()).toBeVisible();
});

test('Edge stop list and large waiter menu mocks respond in a session', async ({ page, request }) => {
  const kitchen = await open(page, request, 'edge', '/', { role: 'manager', dataset: 'large' });
  const catalog = await (await request.get(edgeApi(kitchen, '/catalog/items'))).json();
  expect(catalog.length).toBe(220);
  type MenuRow = { catalog_item_id: string; stop_list_active?: boolean; stop_list_blocked?: boolean; stop_list_available_quantity?: number };
  const menuItem = (menu: MenuRow[], item: string) => menu.find(entry => entry.catalog_item_id === item);
  const before = await (await request.get(edgeApi(kitchen, '/menu/items'))).json();
  expect(menuItem(before, 'lab-item-5')?.stop_list_active).toBe(false);
  // Full stop (remainder 0) is blocked; a positive remainder stays available and unblocked with the quantity.
  expect(menuItem(before, 'lab-item-3')).toMatchObject({ stop_list_active: true, stop_list_blocked: true });
  expect(menuItem(before, 'lab-item-11')).toMatchObject({ stop_list_active: true, stop_list_blocked: false, stop_list_available_quantity: 4 });
  const stop = await request.post(edgeApi(kitchen, '/kitchen/stop-list-updates'), { data: { catalog_item_id: 'lab-item-5', active: true, reason: 'test', available_quantity: 0 } });
  expect(stop.ok()).toBe(true);
  const stopList = await (await request.get(edgeApi(kitchen, '/kitchen/stop-list'))).json();
  expect(stopList.some((entry: { catalog_item_id: string; active: boolean }) => entry.catalog_item_id === 'lab-item-5' && entry.active)).toBe(true);
  // Single source of truth: the stop-list change is reflected in the menu read with no separate write.
  const after = await (await request.get(edgeApi(kitchen, '/menu/items'))).json();
  expect(menuItem(after, 'lab-item-5')).toMatchObject({ stop_list_active: true, stop_list_blocked: true });
  // A limited-stock update keeps the item unblocked and carries the remainder through to the menu.
  await request.post(edgeApi(kitchen, '/kitchen/stop-list-updates'), { data: { catalog_item_id: 'lab-item-5', active: true, available_quantity: 6 } });
  const limited = await (await request.get(edgeApi(kitchen, '/menu/items'))).json();
  expect(menuItem(limited, 'lab-item-5')).toMatchObject({ stop_list_active: true, stop_list_blocked: false, stop_list_available_quantity: 6 });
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

test('Cloud launch cards stay clickable at desktop and narrow widths', async ({ page }) => {
  for (const width of [1280, 800]) {
    await page.setViewportSize({ width, height: 720 });
    await page.goto('/?area=cloud');
    await page.getByText('Launch catalog', { exact: true }).click();
    for (const id of ['CLOUD-01', 'CLOUD-02', 'CLOUD-03', 'CLOUD-04', 'CLOUD-05', 'CLOUD-06', 'CLOUD-07', 'CLOUD-08', 'CLOUD-09', 'CLOUD-10']) {
      await page.locator('article').filter({ hasText: id }).getByRole('button', { name: 'Load launch', exact: true }).click();
      expect(new URL(page.url()).searchParams.get('exercise')).toBe(id);
    }
  }
});

test('Cloud inventory documents launch renders its first page', async ({ page }) => {
  await page.goto('/?area=cloud');
  await page.getByText('Launch catalog', { exact: true }).click();
  await page.locator('article').filter({ hasText: 'CLOUD-07' }).getByRole('button', { name: 'Load launch' }).click();
  await page.getByRole('button', { name: 'Launch app' }).click();
  const frame = page.frameLocator('iframe[title="Cloud UI"]');
  await expect(frame.locator('tbody tr')).toHaveCount(50);
});

test('Cloud catalog browse launch opens the large catalog', async ({ page }) => {
  await page.goto('/?area=cloud');
  await page.getByText('Launch catalog', { exact: true }).click();
  await page.locator('article').filter({ hasText: 'CLOUD-08' }).getByRole('button', { name: 'Load launch' }).click();
  expect(Object.fromEntries(new URL(page.url()).searchParams)).toMatchObject({ exercise: 'CLOUD-08', dataset: 'catalog-xl' });
  await page.getByRole('button', { name: 'Launch app' }).click();
  const frame = page.frameLocator('iframe[title="Cloud UI"]');
  await expect(frame.getByRole('row', { name: /Nasi Goreng/ })).toBeVisible();
});

test('Cloud floor plan launch opens the editor', async ({ page }) => {
  await page.goto('/?area=cloud');
  await page.getByText('Launch catalog', { exact: true }).click();
  await page.locator('article').filter({ hasText: 'CLOUD-09' }).getByRole('button', { name: 'Load launch' }).click();
  expect(Object.fromEntries(new URL(page.url()).searchParams)).toMatchObject({ exercise: 'CLOUD-09', dataset: 'floor-plan', viewport: 'tablet' });
  await page.getByRole('button', { name: 'Launch app' }).click();
  const frame = page.frameLocator('iframe[title="Cloud UI"]');
  await expect(frame.getByRole('button', { name: /Hall 1/ })).toBeVisible();
  await expect(frame.getByRole('button', { name: /Table 1-1/ })).toBeVisible();
});

test('Cloud owner dashboard launch renders sales and settlements', async ({ page }) => {
  await page.goto('/?area=cloud');
  await page.getByText('Launch catalog', { exact: true }).click();
  await page.locator('article').filter({ hasText: 'CLOUD-10' }).getByRole('button', { name: 'Load launch' }).click();
  expect(Object.fromEntries(new URL(page.url()).searchParams)).toMatchObject({ exercise: 'CLOUD-10', dataset: 'owner-dashboard' });
  await page.getByRole('button', { name: 'Launch app' }).click();
  const frame = page.frameLocator('iframe[title="Cloud UI"]');
  await expect(frame.locator('#overview-date-from')).toHaveValue('2026-10-28');
  await expect(frame.getByText('Food', { exact: true }).first()).toBeVisible();
  await expect(frame.getByText(/restaurant.*cash/i).first()).toBeVisible();
});

test('Platform registry launch opens the large dataset and monitoring', async ({ page }) => {
  await page.goto('/?area=platform');
  await page.getByText('Launch catalog', { exact: true }).click();
  await page.locator('article').filter({ hasText: 'PLATFORM-04' }).getByRole('button', { name: 'Load launch', exact: true }).click();
  expect(Object.fromEntries(new URL(page.url()).searchParams)).toMatchObject({ exercise: 'PLATFORM-04', dataset: 'platform-xl', role: 'admin' });
  await page.getByRole('button', { name: 'Launch app' }).click();
  const frame = page.frameLocator('iframe[title="Platform UI"]');
  await expect(frame.locator('tbody tr')).toHaveCount(25);
  await frame.getByRole('link', { name: 'Monitoring', exact: true }).first().click();
  await expect(frame.getByRole('heading', { name: 'Monitoring', exact: true })).toBeVisible();
  await expect(frame.locator('tbody tr')).toHaveCount(25);
});

async function launchEdgeCard(page: Page, id: string) {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/?area=edge');
  await page.getByText('Launch catalog', { exact: true }).click();
  await page.locator('article').filter({ hasText: id }).getByRole('button', { name: 'Load launch' }).click();
  await page.getByRole('button', { name: 'Launch app' }).click();
  const popup = page.waitForEvent('popup');
  await page.getByRole('link', { name: 'Open original app' }).click();
  const frame = await popup;
  // The launcher embeds the same session; leave one active screen for this measurement.
  await page.locator('iframe[title="Edge UI"]').evaluate(element => element.remove());
  for (let i = 0; i < 4; i++) await frame.locator('[data-skbtn="1"]').first().click();
  return frame;
}

test('EDGE-08 launcher stops and resumes an item through the kitchen layout', async ({ page }) => {
  const frame = await launchEdgeCard(page, 'EDGE-08');
  expect(new URL(page.url()).searchParams.get('role')).toBe('kitchen');
  await expect(frame.getByRole('heading', { name: 'A1', exact: true })).toBeVisible();
  await frame.getByRole('button', { name: 'Stop list', exact: true }).click();
  await expect(frame.locator('#kds-sale-lab-item-5')).toBeVisible();
  await frame.locator('#kds-stop-open-lab-item-5').click();
  let response = frame.waitForResponse(r => r.url().includes('/kitchen/stop-list-updates') && r.request().method() === 'POST');
  await frame.locator('#kds-stop-reason-out').click();
  let result = await response;
  expect(result.status()).toBe(200);
  expect(result.request().postDataJSON()).toMatchObject({ catalog_item_id: 'lab-item-5', active: true });
  await expect(frame.locator('#kds-stop-lab-item-5')).toBeVisible();
  if (process.env.LAB_EVIDENCE_DIR) await frame.screenshot({ path: `${process.env.LAB_EVIDENCE_DIR}/launcher-08-stopped.png` });
  response = frame.waitForResponse(r => r.url().includes('/kitchen/stop-list-updates') && r.request().method() === 'POST');
  await frame.locator('#kds-stop-resume-lab-item-5').click();
  result = await response;
  expect(result.status()).toBe(200);
  expect(result.request().postDataJSON()).toMatchObject({ catalog_item_id: 'lab-item-5', active: false });
  await expect(frame.locator('#kds-sale-lab-item-5')).toBeVisible();
  if (process.env.LAB_EVIDENCE_DIR) await frame.screenshot({ path: `${process.env.LAB_EVIDENCE_DIR}/launcher-08-resumed.png` });
});

test('EDGE-07 launcher observes queue skeleton and fresh ticket state', async ({ page }) => {
  const frame = await launchEdgeCard(page, 'EDGE-07');
  let queueRequests = 0;
  frame.on('request', request => { if (new URL(request.url()).pathname === '/api/v1/kitchen/order-queue') queueRequests++; });
  await frame.evaluate(() => {
    const samples: { cards: number; skeleton: boolean; a1: string }[] = [];
    (window as unknown as { queueSamples: typeof samples }).queueSamples = samples;
    const record = () => {
      const cards = [...document.querySelectorAll('article')];
      const sample = { cards: cards.length, skeleton: !!document.querySelector('.animate-pulse'), a1: cards.find(card => card.querySelector('h3')?.textContent === 'A1')?.textContent ?? '' };
      const last = samples.at(-1);
      if (!last || last.cards !== sample.cards || last.skeleton !== sample.skeleton || last.a1 !== sample.a1) samples.push(sample);
    };
    new MutationObserver(record).observe(document.body, { childList: true, subtree: true });
    record();
  });
  await frame.getByRole('button', { name: 'Open terminal menu' }).click();
  await frame.getByRole('button', { name: /KDS terminal/i }).first().click();
  const queue = frame.locator('article').filter({ has: frame.getByRole('heading', { name: 'A1', exact: true }) });
  await expect(queue).toBeVisible({ timeout: 15000 });
  await expect.poll(async () => frame.evaluate(() => {
    const samples = (window as unknown as { queueSamples: { cards: number; skeleton: boolean }[] }).queueSamples;
    const filled = samples.findIndex(s => s.cards >= 5 && !s.skeleton);
    const skeleton = samples.findIndex((s, i) => i > filled && s.cards === 0 && s.skeleton);
    return filled >= 0 && skeleton > filled && samples.some((s, i) => i > skeleton && s.cards >= 5 && !s.skeleton);
  }), { timeout: 15000 }).toBe(true);
  const before = queueRequests;
  await frame.waitForTimeout(5000);
  console.log('queue requests in 5 seconds', queueRequests - before);
  expect(queueRequests - before).toBeGreaterThan(0);
  console.log('queue transitions', await frame.evaluate(() => (window as unknown as { queueSamples: unknown }).queueSamples));
  await expect(queue.getByRole('button', { name: 'Accept', exact: true })).toBeVisible();
  const response = frame.waitForResponse(r => r.url().includes('/kitchen/tickets/lab-ticket-1/accept') && r.request().method() === 'POST');
  await queue.getByRole('button', { name: 'Accept', exact: true }).click();
  expect((await response).status()).toBe(200);
  await expect.poll(async () => frame.evaluate(() => (window as unknown as { queueSamples: { a1: string }[] }).queueSamples.some(sample => sample.a1.includes('Accepted') && sample.a1.includes('Start'))), { timeout: 10000 }).toBe(true);
  console.log('accepted ticket observed in A1');
  if (process.env.LAB_EVIDENCE_DIR) await frame.screenshot({ path: `${process.env.LAB_EVIDENCE_DIR}/launcher-07-fresh.png` });
});
