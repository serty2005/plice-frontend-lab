import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

type Area = 'cloud' | 'edge' | 'platform';
const port = Number(process.env.LAB_TEST_PORT ?? 4270);
async function session(request: APIRequestContext, area: Area, settings: Record<string, unknown> = {}) {
  const response = await request.post('/__lab/sessions', { data: { area, settings } });
  expect(response.status()).toBe(201);
  return (await response.json()).id as string;
}
function start(page: Page, area: Area, id: string, route: string) {
  const appPort = port + { cloud: 1, edge: 2, platform: 3 }[area];
  return page.goto('http://' + id + '.localhost:' + appPort + '/__lab/launch?' + new URLSearchParams({ id, start: route }));
}
function watch(page: Page) {
  const failures: string[] = [];
  page.on('pageerror', error => failures.push(error.message));
  page.on('request', request => {
    const url = new URL(request.url());
    if (!['http:', 'ws:'].includes(url.protocol) || (!url.hostname.endsWith('.localhost') && url.hostname !== '127.0.0.1')) failures.push(url.origin);
  });
  return failures;
}

test('launcher opens the original Cloud workspace in its own session', async ({ page }) => {
  const failures = watch(page);
  await page.goto('/');
  await page.locator('[data-area="cloud"]').click();
  await page.getByRole('button', { name: 'Launch app' }).click();
  await expect(page.getByRole('link', { name: 'Open original app' })).toHaveAttribute('href', new RegExp(`^http://[a-f0-9-]+\\.localhost:${port + 1}/`));
  const frame = page.frameLocator('iframe[title="Cloud UI"]');
  await expect(frame.getByRole('tab', { name: 'Catalog', exact: true })).toBeVisible();
  expect(failures).toEqual([]);
});

test('Cloud uses the original catalog and modifier tabs and HTTP client', async ({ page, request }) => {
  const id = await session(request, 'cloud', { role: 'organization_manage' });
  const errors = watch(page);
  const endpoint = page.waitForResponse(response => response.url().endsWith('/api/v1/master-data/catalog/items') && response.ok());
  await start(page, 'cloud', id, '/?route=catalog&restaurant=restaurant-1');
  await endpoint;
  await expect(page.getByRole('row', { name: /Nasi Goreng/ })).toBeVisible();
  const modifiers = page.waitForResponse(response => new URL(response.url()).pathname === '/api/v1/master-data/modifiers/groups' && response.ok());
  await page.getByRole('tab', { name: 'Modifiers', exact: true }).click();
  await modifiers;
  await expect(page.getByRole('tab', { name: 'Modifiers', exact: true })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByText('Extras', { exact: true }).first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('Edge signs in with the original PIN keyboard and opens floor and Info Center', async ({ page, request }) => {
  const id = await session(request, 'edge', { role: 'manager' });
  const errors = watch(page);
  await start(page, 'edge', id, '/');
  await expect(page.getByRole('heading', { name: 'Sign in to Plice' })).toBeVisible();
  const login = page.waitForResponse(response => response.url().endsWith('/api/v1/auth/pin-login') && response.ok());
  for (let i = 0; i < 4; i++) await page.locator('[data-skbtn="1"]').first().click();
  await login;
  await expect(page.getByRole('button', { name: /Table · A1 · Free/ }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Терраса', exact: true }).click();
  await expect(page.getByRole('button', { name: /Table · T1 · Free/ }).first()).toBeVisible();
  await page.getByRole('button', { name: /^Info Center/i }).click();
  const dialog = page.getByRole('dialog', { name: 'Info Center', exact: true });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(/Synthetic notification|Синтетическое уведомление/).first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('Platform uses native navigation, queries monitoring and fails closed', async ({ page, request }) => {
  const id = await session(request, 'platform', { role: 'admin' });
  const errors = watch(page);
  await start(page, 'platform', id, '/platform-overview');
  await expect(page.getByRole('heading', { name: 'Platform overview', exact: true })).toBeVisible();
  const monitoring = page.waitForResponse(response => response.url().includes('/platform/observability/v1/incidents') && response.ok());
  await page.getByRole('link', { name: 'Monitoring', exact: true }).first().click();
  await monitoring;
  await expect(page.getByRole('heading', { name: 'Monitoring', exact: true })).toBeVisible();
  await expect(page.getByRole('table')).toBeVisible();
  const unhandled = await page.evaluate(async () => {
    const response = await fetch('/platform/lab-unhandled');
    return [response.status, (await response.json()).error.code];
  });
  expect(unhandled).toEqual([501, 'MOCK_UNHANDLED']);
  expect(errors).toEqual([]);
});

test('Cloud opens the native editor and its commercial menu tab', async ({ page, request }) => {
  const id = await session(request, 'cloud', { role: 'organization_manage' });
  await start(page, 'cloud', id, '/?route=catalog&restaurant=restaurant-1');
  await page.getByRole('button', { name: 'Nasi Goreng', exact: true }).click();
  const dialog = page.getByRole('dialog').last();
  await expect(dialog.locator('form input').first()).toHaveValue('Nasi Goreng');
  await dialog.locator('[data-tab-id="menu"]').click();
  await expect(dialog.locator('[data-tab-id="menu"]')).toHaveAttribute('aria-selected', 'true');
  await expect(dialog.getByText('Nasi Goreng', { exact: true }).first()).toBeVisible();
});

test('Edge opens the original cash reconciliation with its touch input', async ({ page, request }) => {
  const id = await session(request, 'edge', { role: 'manager' });
  await start(page, 'edge', id, '/');
  for (let i = 0; i < 4; i++) await page.locator('[data-skbtn="1"]').first().click();
  await page.getByRole('button', { name: 'Cash', exact: true }).click();
  await page.locator('#cash-close-session-btn').click();
  const dialog = page.getByRole('dialog', { name: 'Cash session close reconciliation' });
  await expect(dialog).toBeVisible();
  const cash = dialog.locator('#cash-close-actual-input');
  await cash.focus();
  await expect(page.locator('#touch-keyboard-panel')).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Confirm close' })).toBeVisible();
});

test('Cloud handles an injected write conflict in the native catalog editor', async ({ page, request }) => {
  const id = await session(request, 'cloud', { role: 'organization_manage' });
  await start(page, 'cloud', id, '/?route=catalog&restaurant=restaurant-1');
  await page.getByRole('button', { name: 'Nasi Goreng', exact: true }).click();
  const dialog = page.getByRole('dialog').last();
  const name = dialog.locator('form input').first();
  await name.fill('Nasi Goreng Lab');
  const scope = '/api/v1/master-data/catalog/items/item-1';
  await request.post('/__lab/sessions/' + id, { data: { scenario: 'conflict', faultPath: scope } });
  const result = page.waitForResponse(response => new URL(response.url()).pathname === scope && response.request().method() === 'PATCH');
  await dialog.getByRole('button', { name: 'Save', exact: true }).click();
  expect((await result).status()).toBe(409);
  await expect(name).toHaveValue('Nasi Goreng Lab');
  await request.post('/__lab/sessions/' + id, { data: { scenario: 'normal', faultPath: scope } });
  const retry = page.waitForResponse(response => new URL(response.url()).pathname === scope && response.request().method() === 'PATCH');
  await dialog.getByRole('button', { name: 'Save', exact: true }).click();
  expect((await retry).status()).toBe(200);
  await expect(page.getByRole('button', { name: 'Nasi Goreng Lab', exact: true })).toBeVisible();
});

test('Edge reproduces loss of the cash close draft after a scoped 409', async ({ page, request }) => {
  const id = await session(request, 'edge', { role: 'manager' });
  await start(page, 'edge', id, '/');
  for (let i = 0; i < 4; i++) await page.locator('[data-skbtn="1"]').first().click();
  await page.getByRole('button', { name: 'Cash', exact: true }).click();
  await page.locator('#cash-close-session-btn').click();
  const dialog = page.getByRole('dialog', { name: 'Cash session close reconciliation' });
  const note = dialog.locator('#cash-close-note');
  await note.fill('Keep this reconciliation note');
  const scope = '/api/v1/cash-shifts/lab-cash/close';
  await request.post('/__lab/sessions/' + id, { data: { scenario: 'conflict', faultPath: scope } });
  const result = page.waitForResponse(response => new URL(response.url()).pathname === scope && response.request().method() === 'POST');
  await dialog.getByRole('button', { name: 'Confirm close' }).click();
  expect((await result).status()).toBe(409);
  await expect(dialog).toBeHidden();
  await page.locator('#cash-close-session-btn').click();
  await expect(note).toHaveValue('');
});

test('Cloud reader can inspect catalog and menu but cannot mutate', async ({ page, request }) => {
  const id = await session(request, 'cloud', { role: 'read-only' });
  await start(page, 'cloud', id, '/?route=catalog&restaurant=restaurant-1');
  await expect(page.getByRole('row', { name: /Nasi Goreng/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'New', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Nasi Goreng', exact: true }).click();
  const card = page.getByRole('dialog').last();
  await expect(card.getByRole('button', { name: 'Save', exact: true })).toHaveCount(0);
  await card.getByRole('tab', { name: 'Menu positions' }).click();
  await expect(card.getByRole('button', { name: 'Add to menu' })).toHaveCount(0);
});

test('Cloud manager saves catalog, menu and modifier changes through native UI', async ({ page, request }) => {
  const id = await session(request, 'cloud', { role: 'organization_manage' });
  await start(page, 'cloud', id, '/?route=catalog&restaurant=restaurant-1');
  await page.getByRole('button', { name: 'Nasi Goreng', exact: true }).click();
  let card = page.getByRole('dialog').last();
  await card.locator('form input').first().fill('Lab nasi');
  const catalogWrite = page.waitForResponse(r => r.request().method() === 'PATCH' && new URL(r.url()).pathname === '/api/v1/master-data/catalog/items/item-1');
  await card.getByRole('button', { name: 'Save', exact: true }).click();
  expect((await catalogWrite).status()).toBe(200);
  await page.getByRole('button', { name: 'Lab nasi', exact: true }).click();
  card = page.getByRole('dialog').last();
  await card.getByRole('tab', { name: 'Menu positions' }).click();
  await card.locator('article').filter({ hasText: 'Demo Restaurant' }).getByRole('button', { name: 'Edit' }).click();
  const menu = page.getByRole('dialog', { name: 'Edit menu item' });
  await menu.locator('#menu-price-menu-1').fill('50000');
  const menuWrite = page.waitForResponse(r => r.request().method() === 'PATCH' && new URL(r.url()).pathname === '/api/v1/master-data/menu/items/menu-1');
  await menu.getByRole('button', { name: 'Save', exact: true }).click();
  expect((await menuWrite).status()).toBe(200);
  await expect(menu).toBeHidden();
  await card.getByRole('button', { name: 'Cancel', exact: true }).last().click();
  await page.getByRole('tab', { name: 'Modifiers', exact: true }).click();
  await page.getByRole('row', { name: /^Extras / }).click();
  const group = page.getByRole('dialog', { name: 'Extras' });
  await group.getByLabel('Group name').fill('Lab extras');
  const groupWrite = page.waitForResponse(r => r.request().method() === 'PATCH' && new URL(r.url()).pathname === '/api/v1/master-data/modifiers/groups/group-1');
  await group.getByRole('button', { name: 'Save', exact: true }).click();
  expect((await groupWrite).status()).toBe(200);
  await expect(page.getByRole('row', { name: /^Lab extras / })).toBeVisible();
});
