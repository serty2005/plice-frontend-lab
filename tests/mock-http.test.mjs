import { describe, expect, it } from 'vitest';
import { createSessions, readSettings } from '../lab/mock-http.mjs';
import { safeStart } from '../lab/config.mjs';

describe('mock HTTP sessions', () => {
  const modules = { cloud: { createState: () => ({ count: 0 }) }, edge: { createState: () => ({ count: 0 }) } };

  it('isolates app sessions and restores the dataset on reset', () => {
    const sessions = createSessions(modules);
    const first = sessions.open('cloud', { role: 'organization_manage' });
    const second = sessions.open('cloud', { role: 'reader' });
    first.state.count = 4;
    expect(second.state.count).toBe(0);
    expect(sessions.get(first.id, 'edge')).toBeUndefined();
    sessions.update(first, { scenario: 'validation' });
    expect(first.state.count).toBe(4);
    sessions.update(first, {}, true);
    expect(first.state.count).toBe(0);
  });

  it('normalizes unsafe settings and rejects external redirect paths', () => {
    expect(readSettings('cloud', { scenario: 'invalid', delay: 90000, locale: 'fake' }))
      .toMatchObject({ scenario: 'normal', delay: 15000, locale: 'en' });
    expect(safeStart('//example.invalid', '/')).toBe('/');
    expect(safeStart('/\\example.invalid', '/')).toBe('/');
    expect(safeStart('/?route=catalog', '/')).toBe('/?route=catalog');
  });
});
