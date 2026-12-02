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
  await page.getByText('Candidate tasks', { exact: true }).click();
  await page.locator('article').filter({ hasText: 'EDGE-03' }).getByRole('button', { name: 'Use scenario' }).click();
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
