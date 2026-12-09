import type { sizes } from '../../packages/mock-runtime';

// A launch opens an original Plice screen in a state worth investigating.
// There is no acceptance list and no model answer: the candidate finds the
// problem on the screen, traces it into the source and explains it. Adding a
// launch for EDGE/CLOUD/PLATFORM is one record here plus any mock data it needs.
export type Workspace = 'cloud' | 'edge' | 'platform';

export type LaunchPreset = {
  // Where the original app opens and the local mock conditions it opens with.
  start: string;
  role?: string;
  viewport?: keyof typeof sizes;
  dataset?: string;
  scenario?: string;
  faultPath?: string;
  delay?: number;
  events?: number;
};

export type Launch = {
  id: string;
  workspace: Workspace;
  // A neutral name for the screen or mode. It names where you land, not a verdict.
  title: string;
  // The screen or feature area, used to group launches.
  area: string;
  preset: LaunchPreset;
  // How to reach the state and what to try as a user. No expected result.
  steps: string[];
  // Files or directories to start the code search from.
  codeEntry: string[];
  notes?: string;
};

export const launches: Launch[] = [
  {
    id: 'CLOUD-01',
    workspace: 'cloud',
    title: 'Catalog search on a large dataset',
    area: 'catalog',
    preset: { start: '/?route=catalog&restaurant=restaurant-1', dataset: 'stress' },
    steps: [
      'Open the catalog with the stress dataset.',
      'Search by a name such as `Demo item` and by an SKU such as `LAB-100`.',
      'Apply a folder filter and keep typing. Notice how the list responds.',
    ],
    codeEntry: ['cloud-ui-g/src/features/catalog/CatalogPage.tsx', 'cloud-ui-g/src/features/catalog/api.ts'],
  },
  {
    id: 'CLOUD-02',
    workspace: 'cloud',
    title: 'Catalog item form on a failed save',
    area: 'catalog',
    preset: { start: '/?route=catalog&restaurant=restaurant-1', scenario: 'validation', faultPath: '/api/v1/master-data/catalog/items' },
    steps: [
      'Open a new catalog item and fill its required fields.',
      'Save while the validation fault is active and read what the form does with your input.',
      'Switch the scenario to Normal, apply conditions, and retry the save.',
    ],
    codeEntry: ['cloud-ui-g/src/features/catalog/CatalogPage.tsx', 'cloud-ui-g/src/features/catalog/catalogForms.ts'],
  },
  {
    id: 'CLOUD-03',
    workspace: 'cloud',
    title: 'Modifier groups and options editor',
    area: 'modifiers',
    preset: { start: '/?route=catalog&restaurant=restaurant-1&tab=modifiers' },
    steps: [
      'Open the Modifiers tab and the Extras group.',
      'Create a group and an option, then look for the saved rows in the list.',
      'Trigger a save error and watch what happens to the values you entered.',
    ],
    codeEntry: ['cloud-ui-g/src/features/modifiers/ModifiersPage.tsx', 'cloud-ui-g/src/features/modifier/api.ts'],
  },
  {
    id: 'CLOUD-04',
    workspace: 'cloud',
    title: 'Modifier group with many options',
    area: 'modifiers',
    preset: { start: '/?route=catalog&restaurant=restaurant-1&tab=modifiers', dataset: 'large' },
    steps: [
      'Open the Extras group with the Large dataset and scroll its option list.',
      'Edit options inside a group that holds a hundred of them.',
      'Try a minimum greater than a nonzero maximum. A maximum of zero means unlimited.',
    ],
    codeEntry: ['cloud-ui-g/src/features/modifiers/ModifiersPage.tsx', 'cloud-ui-g/src/features/modifiers/modifierForms.ts'],
  },
  {
    id: 'CLOUD-05',
    workspace: 'cloud',
    title: 'Restaurant menu categories and items',
    area: 'menu',
    preset: { start: '/?route=catalog&restaurant=restaurant-1' },
    steps: [
      'Open Nasi Goreng and select its Menu positions.',
      'Compare the restaurant assignments and follow the link to the catalog item.',
      'Navigate between categories and items and judge how easy it is.',
    ],
    codeEntry: ['cloud-ui-g/src/features/menu/menuReadModel.ts', 'cloud-ui-g/src/features/catalog/CatalogPage.tsx'],
  },
  {
    id: 'CLOUD-06',
    workspace: 'cloud',
    title: 'Menu item price and availability',
    area: 'menu',
    preset: { start: '/?route=catalog&restaurant=restaurant-1' },
    steps: [
      'From Menu positions, edit the Demo Restaurant entry.',
      'Change the price and availability and save; try a negative price.',
      'Compare what a manager and a reader can do on the same screen.',
    ],
    codeEntry: ['cloud-ui-g/src/features/menu/menuForms.ts', 'cloud-ui-g/src/features/menu/api.ts'],
  },
  {
    id: 'EDGE-01',
    workspace: 'edge',
    title: 'Info Center under a notification burst',
    area: 'info',
    preset: { start: '/', role: 'manager', scenario: 'burst', events: 600, viewport: 'terminal' },
    steps: [
      'Sign in as Manager (fixture PIN `1111`) and open Info Center.',
      'Let the notification workload run and interact with the list.',
      'Acknowledge and remove notifications while events keep arriving.',
    ],
    codeEntry: ['pos-ui-g/src/context/InfoCenterContext.tsx', 'pos-ui-g/src/app/InfoCenterAccess.tsx'],
  },
  {
    id: 'EDGE-02',
    workspace: 'edge',
    title: 'Info Center at sustained event rates',
    area: 'info',
    preset: { start: '/', role: 'manager', scenario: 'burst', events: 600, viewport: 'terminal' },
    steps: [
      'Sign in as Manager and open Info Center.',
      'Run the workload at 600 and then at 1000 events per minute over the same period.',
      'Watch delivered events, the request log and how the frame keeps up.',
    ],
    codeEntry: ['pos-ui-g/src/context/InfoCenterContext.tsx', 'pos-ui-g/src/context/runtimeNotificationId.ts'],
  },
  {
    id: 'EDGE-03',
    workspace: 'edge',
    title: 'Cash session close under a write conflict',
    area: 'shift',
    preset: { start: '/', role: 'manager', scenario: 'conflict', faultPath: '/api/v1/cash-shifts/lab-cash/close', viewport: 'terminal' },
    steps: [
      'Sign in as Manager, open Cash and start the close reconciliation.',
      'Enter a reconciliation note and confirm the close; the close returns 409.',
      'Reopen the dialog and see what happened to the dialog and your note.',
    ],
    codeEntry: ['pos-ui-g/src/components/cash/POSCashSection.tsx', 'pos-ui-g/src/features/cash/useCash.tsx'],
  },
  {
    id: 'EDGE-04',
    workspace: 'edge',
    title: 'Cash close dialog focus and small viewports',
    area: 'shift',
    preset: { start: '/', role: 'manager', viewport: 'phone' },
    steps: [
      'Sign in as Manager, open Cash and focus the amount field.',
      'Use the touch keyboard at the Phone and Touch sizes with a value entered.',
      'Resize the viewport and check Tab, Escape, focus restoration and entered values.',
    ],
    codeEntry: ['pos-ui-g/src/components/cash/POSCashSection.tsx', 'pos-ui-g/src/shared/dialogs/CashDrawerEventDialog.tsx'],
  },
  {
    id: 'EDGE-05',
    workspace: 'edge',
    title: 'Floor tables states and selection',
    area: 'tables',
    preset: { start: '/', role: 'cashier', viewport: 'terminal' },
    steps: [
      'Sign in as Cashier and switch between the two halls.',
      'Select tables with the keyboard and compare free and occupied tiles.',
      'Judge whether states and accessible names read without relying on color.',
    ],
    codeEntry: ['pos-ui-g/src/shared/ui/PosTableTile.tsx', 'pos-ui-g/src/components/floor/POSFloorSection.tsx'],
  },
  {
    id: 'EDGE-06',
    workspace: 'edge',
    title: 'Floor with many tables',
    area: 'tables',
    preset: { start: '/', role: 'cashier', dataset: 'stress', viewport: 'touch' },
    steps: [
      'Sign in as Cashier and open a hall with the Stress fixture at Touch size.',
      'Select tables repeatedly and watch the interaction cost on 500 tables.',
      'Keep statuses and accessible names in view while you measure.',
    ],
    codeEntry: ['pos-ui-g/src/components/floor/FloorPlanCanvas.tsx', 'pos-ui-g/src/shared/ui/PosTableTile.tsx'],
  },
  {
    id: 'PLATFORM-01',
    workspace: 'platform',
    title: 'Organization registry scanning',
    area: 'organizations',
    preset: { start: '/organizations', dataset: 'large' },
    steps: [
      'Open the Organizations registry with the Large dataset.',
      'Find `Example restaurant` by name using the keyboard.',
      'Read its active status in the list and judge how discoverable it is.',
    ],
    codeEntry: ['platform-ui-g/src/features/organizations/OrganizationsRegistry.tsx'],
  },
  {
    id: 'PLATFORM-02',
    workspace: 'platform',
    title: 'Monitoring with partial coverage',
    area: 'monitoring',
    preset: { start: '/platform-monitoring', scenario: 'partial', dataset: 'partial' },
    steps: [
      'Open Monitoring with Partial coverage and inspect a synthetic incident.',
      'Read its organization, deployment and severity.',
      'See how, or whether, the screen marks that records are incomplete.',
    ],
    codeEntry: ['platform-ui-g/src/features/monitoring/MonitoringPage.tsx', 'platform-ui-g/src/features/monitoring/incidentApi.ts'],
    notes: 'Training exercise with synthetic records; do not infer production status.',
  },
  {
    id: 'PLATFORM-03',
    workspace: 'platform',
    title: 'Monitoring refresh and paging under load',
    area: 'monitoring',
    preset: { start: '/platform-monitoring', dataset: 'stress' },
    steps: [
      'Open Monitoring with the Stress dataset.',
      'Refresh the list and move with Next and Previous.',
      'Watch rendered rows, load time and requests while the previous-page workflow must still hold.',
    ],
    codeEntry: ['platform-ui-g/src/features/monitoring/MonitoringPage.tsx', 'platform-ui-g/src/features/monitoring/incidentApi.ts'],
  },
];
