import { test, expect } from '@playwright/test';

const org = '019a7009-0000-7000-8000-000000000001';
const deployment = '019a7109-0000-7000-8000-000000000001';
const members = `/platform/organizations/v1/organizations/${org}/memberships`;
const cases = [
  { path: '/', data: /Harbor Line Flagship/, empty: /You have no servers yet/ },
  { path: '/deployments', data: /Harbor Line Flagship/, empty: /This organization has no servers yet/ },
  { path: `/deployments/${deployment}`, data: /Harbor Line Flagship/, empty: /This server is not available in the current organization/ },
  { path: '/licenses', data: /Modules of “Harbor Line Flagship”/, empty: /You have no servers yet/ },
  { path: '/team', data: /owner@example\.test/, empty: /Members: 0/ },
];
for (const item of cases) for (const state of ['data', 'empty', 'error', 'denied'] as const) {
  test(`customer ${item.path}: ${state}`, async ({ page }) => {
    const responses: Array<{status: number; path: string}> = [];
    page.on('response', response => {
      const path = new URL(response.url()).pathname;
      if (path.startsWith('/platform/')) responses.push({ status: response.status(), path });
    });
    const dataset = state === 'empty' ? (item.path === '/team' ? 'platform-customer-empty-team' : 'platform-customer-empty') : 'platform-customer';
    const scenario = state === 'error' ? 'unavailable' : state === 'denied' ? 'forbidden' : 'normal';
    const params = new URLSearchParams({ area: 'platform', role: 'customer', start: item.path, dataset, scenario, faultPath: state === 'error' || state === 'denied' ? members : '' });
    await page.goto('/?' + params);
    await page.getByRole('button', { name: 'Launch app' }).click();
    const frame = page.frameLocator('iframe[title="Platform UI"]');
    if (state === 'data' || state === 'empty') await expect(frame.getByText(item[state]).first()).toBeVisible();
    else {
      await expect(frame.getByRole('alert')).toContainText('Members are unavailable');
      expect(responses).toContainEqual({ status: state === 'denied' ? 403 : 503, path: members });
    }
    await page.waitForTimeout(300);
    expect(responses.filter(response => response.status === 501)).toEqual([]);
    if (item.path === `/deployments/${deployment}` && state === 'data') {
      await expect(frame.locator('body')).not.toContainText(/implementationEvidence\.|deploymentClasses\./);
      await expect(frame.getByText('The address is published and the public check passed.')).toBeVisible();
    }
    if (item.path === '/' && state === 'data') {
      const result = await frame.locator('body').evaluate(async () => { const r = await fetch('/platform/lab-unhandled'); return [r.status, (await r.json()).error.code]; });
      expect(result).toEqual([501, 'MOCK_UNHANDLED']);
    }
  });
}
const launches = [
  ['PLATFORM-01', '/organizations', 'large', /Example restaurant/],
  ['PLATFORM-02', '/platform-monitoring', 'partial', /Stored incident receipts/],
  ['PLATFORM-03', '/platform-monitoring', 'stress', /Stored incident receipts/],
  ['PLATFORM-04', '/organizations', 'platform-xl', /Showing 25 of 500 matching organizations/],
  ['PLATFORM-05', '/platform-operations', 'platform-operations', /Queue a read-only workflow/],
  ['PLATFORM-06', '/organizations/019a7006-0000-7000-8000-000000000001/deployments/019a7106-0000-7000-8000-000000000001', 'platform-deployment', /Harbor Line Flagship/],
  ['PLATFORM-07', '/license-requests', 'platform-licenses', /Awaiting decision/],
] as const;
for (const [id, start, dataset, visible] of launches) test(`admin ${id}`, async ({ page }) => {
  const unexpected: string[] = [];
  page.on('response', response => { if (response.status() === 501) unexpected.push(response.url()); });
  const params = new URLSearchParams({ area: 'platform', role: 'admin', start, dataset, scenario: id === 'PLATFORM-02' ? 'partial' : 'normal' });
  await page.goto('/?' + params);
  await page.getByRole('button', { name: 'Launch app' }).click();
  const frame = page.frameLocator('iframe[title="Platform UI"]');
  await expect(frame.getByText(visible).first()).toBeVisible();
  if (id === 'PLATFORM-04') {
    const names = ['Кофейня Север', 'Bistro Meridian', 'Семейный ресторан Уют', 'The Long Table Kitchen and Bakery'];
    const expected = Array.from({ length: 500 }, (_, index) => `${names[index % names.length]} ${String(index + 1).padStart(3, '0')}`)
      .sort((left, right) => left.localeCompare(right)).slice(0, 25);
    await expect(frame.locator('tbody .registry-name strong')).toHaveText(expected);
  }
  await page.waitForTimeout(300);
  expect(unexpected).toEqual([]);
});


test('admin without license.manage sees an unavailable state', async ({ page }) => {
  let requestedQueue = false;
  page.on('request', request => { if (new URL(request.url()).pathname === '/platform/licenses/v1/requests') requestedQueue = true; });
  await page.route('**/platform/bff/v1/session', async route => {
    const response = await route.fetch();
    const session = await response.json();
    expect(session.platform_admin).toBe(true);
    expect(session.caller_permissions).toContain('license.manage');
    session.caller_permissions = session.caller_permissions.filter((permission: string) => permission !== 'license.manage');
    await route.fulfill({ response, json: session });
  });
  await page.goto('/?' + new URLSearchParams({ area: 'platform', role: 'admin', dataset: 'platform-licenses', start: '/license-requests' }));
  await page.getByRole('button', { name: 'Launch app' }).click();
  const frame = page.frameLocator('iframe[title="Platform UI"]');
  await expect(frame.getByRole('alert')).toHaveText('License requests are unavailable.');
  expect(requestedQueue).toBe(false);
});
