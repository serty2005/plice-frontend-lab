import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState, handle } from './mock.mjs';

test('large registry and incident pages retain every linked record', async () => {
  const settings = { dataset: 'platform-xl', role: 'admin' }, state = createState(settings);
  const get = async (path, params = {}) => (await handle({ method: 'GET', path, query: new URLSearchParams({ limit: '25', ...params }), settings, state })).body;
  const collect = async (path, key, params = {}) => {
    const rows = []; let cursor = '';
    do { const result = await get(path, { ...params, ...(cursor ? { cursor } : {}) }); rows.push(...result[key]); cursor = result.next_cursor; } while (cursor);
    return rows;
  };
  const orgPath = '/platform/organizations/v1/organizations', incidentsPath = '/platform/observability/v1/incidents';
  const orgs = await collect(orgPath, 'organizations', { sort: 'name', order: 'asc' });
  assert.equal(orgs.length, 500); assert.equal(new Set(orgs.map(row => row.organization_id)).size, 500);
  assert.ok(orgs.some(row => /[А-Яа-я]/.test(row.display_name))); assert.ok(orgs.some(row => /[A-Za-z]/.test(row.display_name)));
  const descending = await collect(orgPath, 'organizations', { sort: 'name', order: 'desc' });
  assert.deepEqual(descending.map(row => row.organization_id), orgs.map(row => row.organization_id).reverse());
  const searched = await get(orgPath, { q: 'кофейня' }); assert.ok(searched.total > 0 && searched.total < 500); assert.ok(searched.organizations.every(row => row.display_name.toLowerCase().includes('кофейня')));
  const first = await get(orgPath, { sort: 'name', order: 'asc' });
  const invalid = await handle({ method: 'GET', path: orgPath, query: new URLSearchParams({ limit: '25', sort: 'name', order: 'asc', q: 'кофейня', cursor: first.next_cursor }), settings, state });
  assert.equal(invalid.status, 400);
  const incidents = await collect(incidentsPath, 'incidents'); assert.equal(incidents.length, 500); assert.equal(new Set(incidents.map(row => row.incident_id)).size, 500);
  const names = new Map(orgs.map(row => [row.organization_id, row.display_name]));
  for (const incident of incidents) { assert.ok(incident.deployment_id); assert.ok(names.has(incident.organization_id)); }
  const detail = await get(`${orgPath}/${incidents[0].organization_id}`); assert.equal(detail.display_name, names.get(incidents[0].organization_id));
});
