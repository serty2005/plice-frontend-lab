import { describe, expect, it } from 'vitest';
import { launches } from '../lab/tasks/launches';
import { datasets, scenarios, sizes } from '../packages/mock-runtime';

describe('launch catalog', () => {
  it('covers the three workspaces', () => {
    const byWorkspace = new Set(launches.map(launch => launch.workspace));
    expect([...byWorkspace].sort()).toEqual(['cloud', 'edge', 'platform']);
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

  it('carries no acceptance, expected or timer fields', () => {
    for (const launch of launches) {
      const record = launch as Record<string, unknown>;
      expect(record.acceptance).toBeUndefined();
      expect(record.expected).toBeUndefined();
      expect(record.minutes).toBeUndefined();
      expect(record.level).toBeUndefined();
    }
  });
});
