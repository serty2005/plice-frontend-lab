import { chromium } from '@playwright/test';

const port = Number(process.env.LAB_PORT ?? 4170);
const viewport = { width: 1440, height: 900 };
const browser = await chromium.launch();
const result = { browser: browser.version(), viewport, mode: 'compiled app with external HTTP mock' };
const failures = [];
const suites = {
  cloud: { offset: 1, start: '/?route=catalog&restaurant=restaurant-1', settings: { role: 'organization_manage', dataset: 'stress' } },
  edge: { offset: 2, start: '/', settings: { role: 'manager', dataset: 'large', scenario: 'burst', events: 600 } },
  platform: { offset: 3, start: '/platform-overview', settings: { role: 'admin', dataset: 'large' } },
};

async function measure(area, action) {
  const { offset, start, settings } = suites[area];
  const control = await fetch('http://127.0.0.1:' + port + '/__lab/sessions', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ area, settings }),
  });
  if (!control.ok) throw new Error('Cannot create a local mock session');
  const { id } = await control.json();
  const app = 'http://' + id + '.localhost:' + (port + offset);
  const page = await browser.newPage({ viewport, locale: 'en-US' });
  await page.addInitScript(() => {
    window.labCommitCount = 0;
    window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
      supportsFiber: true,
      inject: () => 1,
      onCommitFiberRoot: () => window.labCommitCount++,
    };
  });
  const api = [];
  page.on('response', response => {
    const url = new URL(response.url());
    if (/^\/(?:api|platform)\//.test(url.pathname)) api.push({ path: url.pathname, status: response.status() });
  });
  page.on('pageerror', error => failures.push(error.message));
  page.on('request', request => { if (!request.url().startsWith(app + '/')) failures.push(new URL(request.url()).origin); });
  await page.goto(app + '/__lab/launch?' + new URLSearchParams({ id, start }));
  try {
    const data = await action(page, api);
    return { ...data, commits: await page.evaluate(() => window.labCommitCount), apiResponses: api.length, unhandled: api.filter(row => row.status === 501).length };
  } finally { await page.context().close(); }
}

try {
  result.cloud = await measure('cloud', async page => {
    await page.getByRole('row', { name: /Nasi Goreng/ }).first().waitFor();
    const rowsBefore = await page.locator('tbody tr').count();
    const started = Date.now();
    await page.getByPlaceholder('Search by name, SKU or category', { exact: true }).first().fill('Nasi Goreng');
    await page.getByRole('row', { name: /Nasi Goreng/ }).first().waitFor();
    return { rowsBefore, rowsAfter: await page.locator('tbody tr').count(), elapsedMs: Date.now() - started };
  });
  result.edge = await measure('edge', async (page, api) => {
    for (let i = 0; i < 4; i++) await page.locator('[data-skbtn="1"]').first().click();
    await page.getByRole('button', { name: /^Info Center/i }).click();
    await page.getByRole('dialog', { name: 'Info Center', exact: true }).waitFor();
    const initial = await page.evaluate(() => window.labCommitCount);
    const readsBefore = api.filter(row => row.path === '/api/v1/ui/notifications').length;
    const frameP95Ms = await page.evaluate(async () => {
      const samples = [];
      const start = performance.now();
      let previous = start;
      await new Promise(resolve => {
        function frame(time) {
          samples.push(time - previous);
          previous = time;
          if (time - start < 5000) requestAnimationFrame(frame);
          else resolve();
        }
        requestAnimationFrame(frame);
      });
      return samples.sort((a, b) => a - b)[Math.ceil(samples.length * .95) - 1];
    });
    return { eventRatePerMinute: 600, windowMs: 5000, frameP95Ms,
      windowCommits: await page.evaluate(() => window.labCommitCount) - initial,
      notificationReads: api.filter(row => row.path === '/api/v1/ui/notifications').length - readsBefore };
  });
  result.platform = await measure('platform', async page => {
    await page.getByRole('heading', { name: 'Platform overview' }).waitFor();
    const started = Date.now();
    await page.getByRole('link', { name: 'Monitoring', exact: true }).first().click();
    await page.getByRole('table').waitFor();
    return { rows: await page.locator('tbody tr').count(), elapsedMs: Date.now() - started };
  });
  if (failures.length) throw new Error(JSON.stringify(failures));
  console.log(JSON.stringify(result, null, 2));
} finally { await browser.close(); }
