import { sizes } from '../../packages/mock-runtime';

const catalog = '/?route=catalog&restaurant=restaurant-1';
const modifiers = catalog + '&tab=modifiers';
const menu = catalog;
const monitoring = '/platform-monitoring';

type Preset = {
  kind: 'Reproduced defect' | 'UX exercise' | 'Performance exercise' | 'Guided walkthrough';
  start: string;
  role?: string;
  dataset?: string;
  scenario?: string;
  faultPath?: string;
  delay?: number;
  events?: number;
  viewport?: keyof typeof sizes;
};

export const presets: Record<string, Preset> = {
  'CLOUD-01': { kind: 'Performance exercise', start: catalog, dataset: 'stress' },
  'CLOUD-02': { kind: 'UX exercise', start: catalog, scenario: 'validation', faultPath: '/api/v1/master-data/catalog/items' },
  'CLOUD-03': { kind: 'UX exercise', start: modifiers },
  'CLOUD-04': { kind: 'UX exercise', start: modifiers, dataset: 'large' },
  'CLOUD-05': { kind: 'UX exercise', start: menu },
  'CLOUD-06': { kind: 'UX exercise', start: catalog },
  'EDGE-01': { kind: 'Performance exercise', start: '/', role: 'manager', scenario: 'burst', events: 600, viewport: 'terminal' },
  'EDGE-02': { kind: 'Performance exercise', start: '/', role: 'manager', scenario: 'burst', events: 600, viewport: 'terminal' },
  'EDGE-03': { kind: 'Reproduced defect', start: '/', role: 'manager', scenario: 'conflict', faultPath: '/api/v1/cash-shifts/lab-cash/close', viewport: 'terminal' },
  'EDGE-04': { kind: 'UX exercise', start: '/', role: 'manager', viewport: 'phone' },
  'EDGE-05': { kind: 'UX exercise', start: '/', role: 'cashier', viewport: 'terminal' },
  'EDGE-06': { kind: 'Performance exercise', start: '/', role: 'cashier', dataset: 'stress', viewport: 'touch' },
  'PLATFORM-01': { kind: 'Guided walkthrough', start: '/organizations', dataset: 'large' },
  'PLATFORM-02': { kind: 'Guided walkthrough', start: monitoring, scenario: 'partial', dataset: 'partial' },
  'PLATFORM-03': { kind: 'Performance exercise', start: monitoring, dataset: 'stress' },
};
