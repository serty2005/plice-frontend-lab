import type { sizes } from '../../packages/mock-runtime';

// A launch opens an original Plice screen in a state worth investigating. The
// brief states the problem and what "better" looks like as user-visible
// behaviour; it never prescribes an implementation and never hints the answer in
// code. The candidate still has to find the cause in the source and decide how to
// fix it. Adding a launch for EDGE/CLOUD/PLATFORM is one record here plus any mock
// data it needs.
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
  // The concrete problem the candidate investigates on this screen.
  problem?: string;
  // The exact conditions the launch opens with: preset, role, dataset, viewport, fixture.
  inputs?: string[];
  // How to reach the state and what to try as a user.
  steps: string[];
  // Boundary and tricky cases worth checking.
  edgeCases?: string[];
  // What the screen actually does today, written only from observed behaviour.
  currentBehavior?: string[];
  // The outcome a good solution produces, as user-visible behaviour (no implementation).
  expectedBehavior?: string[];
  // Observable, checkable signals that the screen improved.
  improvementCriteria?: string[];
  // Files or directories to start the code search from.
  codeEntry: string[];
  notes?: string;
};

export const launches: Launch[] = [
  {
    id: 'CLOUD-02',
    workspace: 'cloud',
    title: 'Catalog with a very large item list',
    area: 'catalog',
    preset: { start: '/?route=catalog&restaurant=restaurant-1', dataset: 'catalog-10k' },
    problem:
      'The catalog opens with 10,000 items. Opening and working with a catalog this large has to stay fast and responsive; today the screen is slow to open and heavy to interact with.',
    inputs: [
      'Preset: catalog route at /?route=catalog&restaurant=restaurant-1.',
      'Role: default.',
      'Dataset: catalog-10k — 10,000 synthetic items (deterministic names, unique SKUs).',
      'Viewport: default (full width).',
      'Fixture: a single flat list under "All items"; the item tree reports the total count.',
    ],
    steps: [
      'Open the catalog and wait for the item list to appear.',
      'Scroll from the top to the bottom of the list.',
      'Search for an item (for example "Demo item 5000"), then clear the search.',
    ],
    edgeCases: [
      'Searching for an item near the end of the list (for example "Demo item 9999").',
      'Typing and deleting characters quickly in the search box.',
      'Clearing the search to return to the full list.',
    ],
    currentBehavior: [
      'Opening the catalog renders all 10,000 rows at once; the "All items" tree node reports 10000.',
      'The first row becomes visible roughly 5.4 s after the screen opens.',
      'The page holds about 190,000 DOM nodes, and the browser logs long main-thread tasks of up to ~2.2 s while the list settles.',
      'The catalog items request returns the whole collection in one response of about 2.9 MB (no server-side paging).',
      'Typing a query filters to the matching row in about 0.6 s.',
    ],
    expectedBehavior: [
      'The catalog becomes usable within a short, roughly constant time no matter how many items it holds.',
      'Scrolling and searching stay responsive, without multi-second pauses on the main thread.',
    ],
    improvementCriteria: [
      'Time to the first visible row and to interactivity stays low and does not grow with the number of items.',
      'No single task blocks the main thread for seconds while the list loads or while searching.',
      'Browser memory and DOM size do not scale linearly with the number of catalog items.',
    ],
    codeEntry: ['cloud-ui-g/src/features/catalog/CatalogPage.tsx', 'cloud-ui-g/src/shared/ui/DataTable.tsx'],
  },
  {
    id: 'CLOUD-07',
    workspace: 'cloud',
    title: 'Inventory documents list',
    area: 'inventory',
    preset: { start: '/?route=inventory&restaurant=restaurant-1', role: 'organization_manage', dataset: 'inventory-xl' },
    problem:
      'The inventory documents list is paged, and its text search only looks at the page currently on screen. Filters and search must consider the whole document set — including matches that start on later pages and words that appear inside a document’s item lines — and the operator needs to scan a large set without stepping through it one page at a time.',
    inputs: [
      'Preset: inventory route at /?route=inventory&restaurant=restaurant-1.',
      'Role: organization_manage.',
      'Dataset: inventory-xl — 140 synthetic documents across 3 warehouses and 4 document types.',
      'Viewport: default.',
      'Fixture: matches planted beyond the first page — supplier "Fjord Imports" on INV-096, an inventory count noting "Nasi Goreng" on INV-113, and external number INV-121-LATE.',
    ],
    steps: [
      'Open the inventory documents list and page through it with Next and Previous.',
      'Apply the Type and Status filters and read how the list changes.',
      'Search for "Fjord Imports" on the first page; then move to the page that contains it and search again.',
      'Open a document to look for its item lines.',
    ],
    edgeCases: [
      'A document that matches a filter or search but starts on a later page (INV-096, INV-113, INV-121-LATE).',
      'Combining a Type or Status filter with a text search.',
      'Reaching the last page, where Next is disabled.',
      'Searching for a word that would appear in a document’s item lines rather than its header.',
    ],
    currentBehavior: [
      'The list loads 50 documents per page and is paged with Next/Previous buttons; there are three pages (50, 50, 40) and Next is disabled on the last page — there is no infinite scroll.',
      'Each page is fetched from the server by offset/limit (offset=0, then offset=50 after Next).',
      'The free-text search filters only the rows of the page currently loaded: searching "Fjord Imports" on page 1 shows "No documents match the current filters", while the same search on page 2 (where INV-096 is) returns that one document. The screen itself states "Search applies only to the loaded document page".',
      'Type and Status are server-side filter dropdowns; the warehouse filter is a "Warehouses" control.',
      'There is no search by document position/item line, and in this fixture opening a document’s detail is not wired up (the detail and stock-ledger requests return 501), so the investigation stays on the list itself.',
    ],
    expectedBehavior: [
      'Filters and text search consider the whole document set, not only the rows of the page currently loaded.',
      'Searching by a word on a document’s item line finds the documents that contain it, wherever they are in the set.',
      'The operator can scan a large document set continuously, without manually stepping page by page.',
    ],
    improvementCriteria: [
      'A document that matches a filter or search is found even when it starts on a later page (for example INV-096 or INV-113).',
      'Searching a word that appears in a document’s item lines returns that document.',
      'Moving through the whole set is smooth and the list stays responsive as more rows are shown.',
    ],
    codeEntry: ['cloud-ui-g/src/features/inventory/documents/InventoryDocumentsWorkspace.tsx', 'cloud-ui-g/src/shared/ui/DataTable.tsx'],
  },
  {
    id: 'CLOUD-09',
    workspace: 'cloud',
    title: 'Restaurant floor plan editor',
    area: 'restaurants',
    preset: { start: '/?route=restaurants&section=floor&restaurant=restaurant-1', role: 'organization_manage', dataset: 'floor-plan', viewport: 'tablet' },
    problem:
      'Investigate the floor-plan editor: how halls and tables are presented, and how creating, placing and arranging tables behaves at the tablet viewport.',
    inputs: [
      'Preset: restaurants → floor at /?route=restaurants&section=floor&restaurant=restaurant-1.',
      'Role: organization_manage.',
      'Dataset: floor-plan.',
      'Viewport: tablet (800 × 600).',
      'Fixture: six halls, each holding three tables.',
    ],
    steps: [
      'Open the floor plans and switch between halls.',
      'Create or select a floor plan and add a table.',
      'Place a table on the plan, arrange it and save the layout.',
    ],
    edgeCases: [
      'A hall whose tables are all still unplaced.',
      'Working within the limited tablet canvas space.',
      'Adding and placing a table, then reopening the plan.',
    ],
    currentBehavior: [
      'The editor lists six sections, each with a floor plan (Hall 1 … Hall 6).',
      'Each hall holds three tables, and every table is shown as "Not placed" (for example "Table 1-1 · Not placed").',
      'The editor exposes Create floor plan, Create table and Add controls.',
      'Floor-plan, section and table data load successfully (floor-plans, restaurant-sections and tables all return 200).',
    ],
    expectedBehavior: [
      'Tables can be placed and arranged on the plan, and the layout the operator builds persists.',
      'The editor stays usable within the tablet viewport.',
    ],
    improvementCriteria: [
      'Placing or moving a table is reflected on the plan and survives reopening it.',
      'The editor remains usable and legible at the tablet size.',
    ],
    codeEntry: ['cloud-ui-g/src/features/floor/FloorPage.tsx', 'cloud-ui-g/src/features/topology/api.ts'],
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
    title: 'Info Center at the maximum event rate',
    area: 'info',
    preset: { start: '/', role: 'cashier', scenario: 'burst', events: 1000, viewport: 'touch' },
    steps: [
      'Sign in as Cashier and open Info Center on the touch terminal.',
      'Let the 1000 events-per-minute workload run over a fixed period.',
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
    title: 'Cash close dialog on small viewports',
    area: 'shift',
    preset: { start: '/', role: 'manager', viewport: 'phone' },
    steps: [
      'Sign in as Manager, open Cash and open the close reconciliation.',
      'Enter a value and use the touch keyboard at the Phone and Touch sizes.',
      'Resize the viewport and try Tab, Escape and returning to the amount field.',
    ],
    codeEntry: ['pos-ui-g/src/components/cash/POSCashSection.tsx', 'pos-ui-g/src/shared/dialogs/CashDrawerEventDialog.tsx'],
  },
  {
    id: 'EDGE-05',
    workspace: 'edge',
    title: 'Floor tables and halls',
    area: 'tables',
    preset: { start: '/', role: 'cashier', viewport: 'terminal' },
    steps: [
      'Sign in as Cashier and switch between the two halls.',
      'Select tables with the keyboard and with a pointer.',
      'Compare free and occupied tiles and read each tile’s accessible name.',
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
    id: 'EDGE-07',
    workspace: 'edge',
    title: 'Kitchen order queue board',
    area: 'kitchen',
    preset: { start: '/', role: 'kitchen', viewport: 'touch', events: 120 },
    steps: [
      'Sign in (fixture PIN `1111`). The Kitchen role opens the role-layout queue board directly.',
      'Watch the board while kitchen events keep arriving and compare the per-ticket timers against a wall clock.',
      'Act on a ticket across stations (hot, cold, bar) while events continue.',
      'Switch the Role to Manager and relaunch to reach the same queue through the classic Kitchen mode, and compare the two boards.',
    ],
    codeEntry: ['pos-ui-g/src/components/kitchen/KitchenOrdersTab.tsx', 'pos-ui-g/src/components/kitchen/useKitchenOrderQueue.ts', 'pos-ui-g/src/components/kitchen/KitchenLayoutOrders.tsx'],
  },
  {
    id: 'EDGE-08',
    workspace: 'edge',
    title: 'Stop list editor',
    area: 'kitchen',
    preset: { start: '/', role: 'manager', viewport: 'touch', dataset: 'large' },
    steps: [
      'Sign in as Manager and open Kitchen management, Stop list.',
      'Pick a catalog item to stop from the selector across the large catalog.',
      'Put the item on stop, then return it to sale, and watch how the selection and the current list respond.',
    ],
    codeEntry: ['pos-ui-g/src/components/kitchen/KitchenStopListTab.tsx', 'pos-ui-g/src/components/kitchen/KitchenManagementSection.tsx'],
  },
  {
    id: 'EDGE-09',
    workspace: 'edge',
    title: 'Cash close with a counted variance',
    area: 'shift',
    preset: { start: '/', role: 'manager', viewport: 'terminal' },
    steps: [
      'Sign in as Manager, open Cash and start the close reconciliation.',
      'Enter a counted amount that differs from the expected cash and read the dialog as the variance appears.',
      'Try to confirm the close, then provide what the dialog asks for and confirm again.',
    ],
    codeEntry: ['pos-ui-g/src/components/cash/POSCashSection.tsx', 'pos-ui-g/src/features/cash/useCash.tsx'],
  },
  {
    id: 'EDGE-10',
    workspace: 'edge',
    title: 'Waiter menu and order',
    area: 'waiter',
    preset: { start: '/mobile/waiter', role: 'manager', viewport: 'touch', dataset: 'large' },
    steps: [
      'Open the waiter space, pick a table and create an order.',
      'Open the Menu tab and scroll the large list; search by a name and by an SKU such as `SKU-1000`.',
      'Tap an item that is on the stop list and set a party size above twelve.',
    ],
    codeEntry: ['pos-ui-g/src/components/waiter/POSWaiterSection.tsx', 'pos-ui-g/src/components/menu/POSMenuCatalog.tsx'],
  },
  {
    id: 'PLATFORM-01',
    workspace: 'platform',
    title: 'Organization registry',
    area: 'organizations',
    preset: { start: '/organizations', dataset: 'large' },
    steps: [
      'Open the Organizations registry with the Large dataset.',
      'Find `Example restaurant` by name using the keyboard.',
      'Read its status from the list entry.',
    ],
    codeEntry: ['platform-ui-g/src/features/organizations/OrganizationsRegistry.tsx'],
  },
  {
    id: 'PLATFORM-02',
    workspace: 'platform',
    title: 'Monitoring incident detail',
    area: 'monitoring',
    preset: { start: '/platform-monitoring', scenario: 'partial', dataset: 'partial' },
    steps: [
      'Open Monitoring and select a synthetic incident.',
      'Read its organization, deployment and severity from the screen.',
      'Work through the incident list as an operator reviewing events.',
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
  {
    id: 'PLATFORM-04',
    workspace: 'platform',
    title: 'Organization registry at scale',
    area: 'organizations',
    preset: { start: '/organizations', role: 'admin', dataset: 'platform-xl', viewport: 'full' },
    steps: ['Open the organization registry and search for a name.', 'Move through the registry pages.', 'Open monitoring and move through the incident pages.'],
    codeEntry: ['platform-ui-g/src/features/organizations/OrganizationsRegistry.tsx', 'platform-ui-g/src/features/monitoring/MonitoringPage.tsx'],
  },
  {
    id: 'PLATFORM-05',
    workspace: 'platform',
    title: 'Operations feed and workflow dispatch',
    area: 'operations',
    preset: { start: '/platform-operations', role: 'admin', dataset: 'platform-operations', viewport: 'full' },
    steps: [
      'Open the operations feed and read the workflow, callback status, source time and freshness across the pages.',
      'Filter by a workflow and a callback status, then clear the filter and page back and forth.',
      'Select an event to open its attempt, read the native confirmation and reconciliation, and return to the feed.',
      'Choose a workflow in the dispatch panel, review it, submit, and reload the receipt; submit the same intent again.',
    ],
    codeEntry: ['platform-ui-g/src/features/operations/PlatformOperationsPage.tsx', 'platform-ui-g/src/features/operations/eventFeedApi.ts', 'platform-ui-g/src/features/operations/WorkflowDispatchPanel.tsx'],
    notes: 'Training exercise with synthetic records; do not infer production status.',
  },
  {
    id: 'PLATFORM-06',
    workspace: 'platform',
    title: 'Deployment detail card',
    area: 'deployments',
    preset: { start: '/organizations/019a7006-0000-7000-8000-000000000001/deployments/019a7106-0000-7000-8000-000000000001', role: 'admin', dataset: 'platform-deployment', viewport: 'full' },
    steps: [
      'Open the deployment card and read the implementation progress and overview.',
      'Open the license tab and read the desired entitlements, versions and reconciliation state.',
      'Open the devices tab and page through the nodes, reading type, lifecycle, sync health and last contact.',
      'Open the operations tab and read the operation type, status, actor and time across the entries.',
    ],
    codeEntry: ['platform-ui-g/src/features/deployments/DeploymentDetailPage.tsx', 'platform-ui-g/src/features/licenses/DeploymentLicense.tsx', 'platform-ui-g/src/features/fleet/DeploymentFleet.tsx'],
    notes: 'Training exercise with synthetic records; do not infer production status.',
  },
  {
    id: 'PLATFORM-07',
    workspace: 'platform',
    title: 'License requests queue',
    area: 'licenses',
    preset: { start: '/license-requests', role: 'admin', dataset: 'platform-licenses', viewport: 'full' },
    steps: [
      'Open the license requests queue and read the pending and history tabs.',
      'Select a pending request and compare the requested entitlements and period against the deployment snapshot.',
      'Choose a decision, enter a reason, confirm, and watch the request move to history.',
      'Reopen the same request and confirm its state after the decision.',
    ],
    codeEntry: ['platform-ui-g/src/features/licenses/LicenseRequestsQueue.tsx', 'platform-ui-g/src/features/licenses/requests.ts', 'platform-ui-g/src/features/licenses/LicenseParameters.tsx'],
    notes: 'Training exercise with synthetic records; do not infer production status.',
  },
];
