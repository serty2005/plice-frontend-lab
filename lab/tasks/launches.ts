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
      'The first row becomes visible roughly 5.1 s after the screen opens.',
      'The page holds about 190,000 DOM nodes, and the browser logs long main-thread tasks of up to ~1.0 s while the list settles.',
      'The catalog items request returns the whole collection in one response of about 2.9 MB (no server-side paging).',
      'Typing a query filters to the matching row in about 1.1 s including a 0.5 s observation pause.',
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
      'Dataset: inventory-xl — 140 synthetic documents across 3 warehouses and 4 document types, each with real item lines.',
      'Viewport: default.',
      'Fixture: a header-only match planted on a later page — supplier "Fjord Imports" on INV-096 (page 2) — and external number INV-121-LATE; plus a position that appears only inside item lines, "Saffron threads", in the lines of two documents beyond the first page (INV-073 on page 2 and INV-118 on page 3), with nothing in their headers naming it.',
    ],
    steps: [
      'Open the inventory documents list and page through it with Next and Previous.',
      'Apply the Type and Status filters and read how the list changes.',
      'Search for "Fjord Imports" on the first page; then move to the page that contains it (page 2) and search again.',
      'Search for a position name that only appears inside item lines, "Saffron threads", on each page.',
      'Open a document from a later page (INV-073 or INV-118) and read its item lines.',
    ],
    edgeCases: [
      'A document whose header matches a search but which sits on a later page (INV-096 on page 2, INV-121-LATE).',
      'A position that appears only in a document’s item lines and in no header ("Saffron threads" in INV-073 and INV-118).',
      'Select Unposted, search for Fjord, and page forward: the match appears on the second filtered page.',
      'Reaching the last page (page 3, 40 rows), where Next is disabled.',
    ],
    currentBehavior: [
      'The list loads 50 documents per page and is paged with Next/Previous buttons; there are three pages (50, 50, 40) and Next is disabled on the last page — there is no infinite scroll.',
      'Each page is fetched from the server by offset/limit (offset=0, then offset=50 after Next).',
      'The free-text search filters only the rows of the page currently loaded, over header fields: searching "Fjord Imports" on page 1 shows "No documents match the current filters", while the same search on page 2 (where INV-096 is) returns that one document.',
      'Opening a document works: the detail panel loads and shows its item lines (document detail and stock ledger both return 200), each line listing its number, catalog item name, quantity/unit and cost.',
      '"Saffron threads" appears only in the item lines of INV-073 and INV-118 and in no document header, so the list search never surfaces those documents — searching "Saffron" returns nothing on every page, and the position becomes visible only after opening one of the two documents.',
      'With an active search, paging to the next or previous page re-runs the same header-only match against the newly loaded page; it does not accumulate across pages and never reaches line contents.',
      'With Unposted and Fjord selected, page 1 shows no rows and page 2 shows one; selecting Purchase instead yields 36 documents and Fjord on its first page.',
      'Type and Status are server-side filter dropdowns; the warehouse filter is a "Warehouses" control.',
    ],
    expectedBehavior: [
      'Filters and text search consider the whole document set, not only the rows of the page currently loaded.',
      'Searching by a word that appears on a document’s item line finds the documents that contain it, wherever they are in the set.',
      'The operator can scan a large document set continuously, without manually stepping page by page.',
    ],
    improvementCriteria: [
      'A header match on a later page (for example INV-096 on page 2) is found without manually paging to it first.',
      'Searching a position that appears only in item lines ("Saffron threads") returns the documents that contain it (INV-073 and INV-118).',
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
      'The floor-plan editor places and saves tables but does nothing to stop them from overlapping: two tables can be dropped on the exact same spot and saved with no warning, producing a plan where tables sit on top of each other. The resulting layout no longer matches the real room.',
    inputs: [
      'Preset: restaurants → floor at /?route=restaurants&section=floor&restaurant=restaurant-1.',
      'Role: organization_manage.',
      'Dataset: floor-plan.',
      'Viewport: tablet (800 × 600).',
      'Fixture: six halls (Hall 1 … Hall 6), each holding three unplaced tables (for example Table 1-1, Table 1-2, Table 1-3).',
    ],
    steps: [
      'Open Floor plans on Hall 1; all three tables start as "Not placed".',
      'Select "Table 1-1 · Not placed", open Edit table and choose "Place on floor plan"; it lands at a default position, then rotate it and Save.',
      'Reopen the plan (it still shows the placed table; the unplaced list has shrunk from three to two).',
      'Select "Table 1-2 · Not placed" and place it the same way — it lands at the same default position as Table 1-1 — then Save.',
    ],
    edgeCases: [
      'Two tables placed at the same coordinates (both default to x 10, y 10, width 12, height 12).',
      'A table pushed to the far edge and rotated so its rotated footprint would leave the plan.',
      'A hall whose tables are all still unplaced.',
      'Placing a table, then reopening the plan to confirm it persisted.',
    ],
    currentBehavior: [
      'The editor lists six halls; each holds three tables that start "Not placed" (for example "Table 1-1 · Not placed").',
      'Placing a table writes a default layout (x 10, y 10, width 12, height 12, rectangle, rotation 0) that can then be rotated and repositioned by numeric percentage inputs.',
      'Saving a layout succeeds and persists: the layout PATCH returns 200 and the table’s version increments; reopening the plan shows the table still placed and the unplaced list drops from three to two.',
      'The editor already prevents a table from leaving the plan: pushing a table to the far edge and rotating it so its rotated footprint exceeds the plan shows "Check position, size and rotation…" and disables Save.',
      'It does NOT prevent overlap: placing a second table at the same coordinates as the first also returns 200 and saves with no warning, leaving two tables stacked on the identical spot. Both layouts remain persisted at the same coordinates.',
    ],
    expectedBehavior: [
      'When tables would overlap, the editor makes the collision visible — warning or blocking the save — before the layout is persisted.',
      'Every placed table stays individually selectable and movable, even next to or near another table.',
      'Placing, rotating and saving non-overlapping tables keeps working, and the layout survives reopening the plan.',
    ],
    improvementCriteria: [
      'Placing two tables at overlapping coordinates surfaces the collision (a warning, or a blocked Save) instead of silently saving a stacked layout.',
      'After the change, each placed table can still be selected and moved individually on the canvas.',
      'Existing behaviour is unchanged: a non-overlapping table still saves and still shows as placed after reopening, and the edge/rotation bounds check still applies.',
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
