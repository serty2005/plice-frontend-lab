import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { launches } from '../lab/tasks/launches';
import { datasets, scenarios, sizes } from '../packages/mock-runtime';

describe('launch catalog', () => {
  it('covers the three workspaces', () => {
    const byWorkspace = new Set(launches.map(launch => launch.workspace));
    expect([...byWorkspace].sort()).toEqual(['cloud', 'edge', 'platform']);
  });

  it('lists every integrated launch in the catalog documentation', () => {
    const expected = [
      'CLOUD-02', 'CLOUD-07', 'CLOUD-09',
      'EDGE-01', 'EDGE-02', 'EDGE-03', 'EDGE-04', 'EDGE-06', 'EDGE-07', 'EDGE-08', 'EDGE-10',
      ...Array.from({ length: 16 }, (_, index) => `PLATFORM-${String(index + 1).padStart(2, '0')}`),
    ].sort();
    const documented = [...readFileSync(new URL('../docs/launches.md', import.meta.url), 'utf8')
      .matchAll(/^\| ((?:CLOUD|EDGE|PLATFORM)-\d+) \|/gm)].map(match => match[1]).sort();
    expect(launches.map(launch => launch.id).sort()).toEqual(expected);
    expect(documented).toEqual(expected);
  });

  it('has unique ids and required investigation fields', () => {
    const ids = launches.map(launch => launch.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const launch of launches) {
      expect(launch.title.length).toBeGreaterThan(0);
      expect(launch.area.length).toBeGreaterThan(0);
      expect(launch.preset.start.startsWith('/')).toBe(true);
      expect(launch.steps.length).toBeGreaterThan(0);
      expect(launch.codeEntry.length).toBeGreaterThan(0);
    }
  });

  it('references only known mock runtime presets', () => {
    for (const launch of launches) {
      const { scenario, dataset, viewport } = launch.preset;
      if (scenario) expect(Object.keys(scenarios)).toContain(scenario);
      if (dataset) expect(Object.keys(datasets)).toContain(dataset);
      if (viewport) expect(Object.keys(sizes)).toContain(viewport);
    }
  });

  it('gives every launch a distinct preset', () => {
    const stable = (preset: Record<string, unknown>) =>
      JSON.stringify(Object.fromEntries(Object.entries(preset).sort(([a], [b]) => a.localeCompare(b))));
    for (let i = 0; i < launches.length; i++) {
      for (let j = i + 1; j < launches.length; j++) {
        const same = stable(launches[i].preset) === stable(launches[j].preset);
        expect(same, `${launches[i].id} and ${launches[j].id} share a preset`).toBe(false);
      }
    }
  });

  it('adds the Edge POS and KDS launches', () => {
    const edge = new Map(launches.filter(launch => launch.workspace === 'edge').map(launch => [launch.id, launch]));
    for (const id of ['EDGE-07', 'EDGE-08', 'EDGE-10']) expect(edge.has(id)).toBe(true);
    expect(edge.get('EDGE-07')?.area).toBe('kitchen');
    expect(edge.get('EDGE-07')?.preset).toMatchObject({ events: 20, scenario: 'slow', delay: 200, faultPath: '/api/v1/kitchen/order-queue' });
    expect(edge.get('EDGE-08')?.area).toBe('kitchen');
    expect(edge.get('EDGE-08')?.preset.role).toBe('kitchen');
    expect(edge.has('EDGE-05')).toBe(false);
    expect(edge.has('EDGE-09')).toBe(false);
    expect(edge.get('EDGE-10')?.preset.start).toBe('/mobile/waiter');
  });

  it('carries no acceptance, scoring or timer fields', () => {
    for (const launch of launches) {
      const record = launch as Record<string, unknown>;
      expect(record.acceptance).toBeUndefined();
      expect(record.minutes).toBeUndefined();
      expect(record.level).toBeUndefined();
    }
  });

  it('gives every Cloud launch a full investigation brief', () => {
    const cloud = launches.filter(launch => launch.workspace === 'cloud');
    expect(cloud.map(launch => launch.id).sort()).toEqual(['CLOUD-02', 'CLOUD-07', 'CLOUD-09']);
    for (const launch of cloud) {
      expect(launch.problem?.length, `${launch.id} problem`).toBeGreaterThan(0);
      expect(launch.inputs?.length, `${launch.id} inputs`).toBeGreaterThan(0);
      expect(launch.steps.length, `${launch.id} steps`).toBeGreaterThan(0);
      expect(launch.edgeCases?.length, `${launch.id} edgeCases`).toBeGreaterThan(0);
      expect(launch.currentBehavior?.length, `${launch.id} currentBehavior`).toBeGreaterThan(0);
      expect(launch.expectedBehavior?.length, `${launch.id} expectedBehavior`).toBeGreaterThan(0);
      expect(launch.improvementCriteria?.length, `${launch.id} improvementCriteria`).toBeGreaterThan(0);
    }
  });

  it('keeps the three retained Cloud launches on their new datasets', () => {
    const byId = new Map(launches.map(launch => [launch.id, launch]));
    expect(byId.get('CLOUD-02')?.preset.dataset).toBe('catalog-10k');
    expect(byId.get('CLOUD-07')?.preset.dataset).toBe('inventory-xl');
    expect(byId.get('CLOUD-09')?.preset.dataset).toBe('floor-plan');
    for (const removed of ['CLOUD-01', 'CLOUD-03', 'CLOUD-04', 'CLOUD-05', 'CLOUD-06', 'CLOUD-08', 'CLOUD-10']) {
      expect(byId.has(removed), `${removed} removed`).toBe(false);
    }
  });

  it('gives every Edge launch a well-formed brief', () => {
    const edge = launches.filter(launch => launch.workspace === 'edge');
    expect(edge.length).toBeGreaterThan(0);
    for (const launch of edge) {
      const brief = launch.brief;
      expect(brief, `${launch.id} has no brief`).toBeDefined();
      if (!brief) continue;
      expect(brief.problem.length, `${launch.id} problem`).toBeGreaterThan(0);
      expect(brief.data.length, `${launch.id} data`).toBeGreaterThan(0);
      expect(brief.current.length, `${launch.id} current`).toBeGreaterThan(0);
      expect(brief.expected.length, `${launch.id} expected`).toBeGreaterThan(0);
      expect(brief.edgeCases.length, `${launch.id} edgeCases`).toBeGreaterThan(0);
      expect(brief.criteria.length, `${launch.id} criteria`).toBeGreaterThan(0);
      // The action sequence stays in `steps`; the brief supplies the other six
      // owner-required components. A brief never leaks the top-level answer shape.
      expect((launch as Record<string, unknown>).expected).toBeUndefined();
    }
  });
});
