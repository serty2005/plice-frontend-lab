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
      'Navigate between categories and items.',
    ],
    codeEntry: ['cloud-ui-g/src/features/menu/menuReadModel.ts', 'cloud-ui-g/src/features/catalog/CatalogPage.tsx'],
  },
  {
    id: 'CLOUD-06',
    workspace: 'cloud',
    title: 'Menu item price and availability',
    area: 'menu',
    preset: { start: '/?route=catalog&restaurant=restaurant-1', role: 'reader' },
    steps: [
      'Open as a reader: go to Nasi Goreng and its Menu positions for the Demo Restaurant entry.',
      'See which price and availability actions the reader has.',
      'Switch the role to a manager, edit the price and availability and save; try a negative price.',
    ],
    codeEntry: ['cloud-ui-g/src/features/menu/menuForms.ts', 'cloud-ui-g/src/features/menu/api.ts'],
  },
  {
    id: 'CLOUD-07',
    workspace: 'cloud',
    title: 'Inventory documents list',
    area: 'inventory',
    preset: { start: '/?route=inventory&restaurant=restaurant-1', role: 'organization_manage', dataset: 'large' },
    steps: ['Open the inventory documents list.', 'Move through the pages using the navigation controls.'],
    codeEntry: ['cloud-ui-g/src/features/inventory/documents/InventoryDocumentsWorkspace.tsx', 'cloud-ui-g/src/shared/ui/DataTable.tsx'],
  },
  {
    id: 'CLOUD-08',
    workspace: 'cloud',
    title: 'Catalog browse and item editor',
    area: 'catalog',
    preset: { start: '/?route=catalog&restaurant=restaurant-1', role: 'organization_manage', dataset: 'catalog-xl', viewport: 'full' },
    steps: [
      'Browse the folder tree and search for Nasi Goreng.',
      'Open the item and its menu positions for Demo Restaurant.',
      'Edit the price and save the position.',
    ],
    codeEntry: ['cloud-ui-g/src/features/catalog/CatalogPage.tsx', 'cloud-ui-g/src/features/catalog/api.ts'],
  },
  {
    id: 'CLOUD-09',
    workspace: 'cloud',
    title: 'Restaurant floor plan editor',
    area: 'restaurants',
    preset: { start: '/?route=restaurants&section=floor&restaurant=restaurant-1', role: 'organization_manage', dataset: 'floor-plan', viewport: 'tablet' },
    steps: ['Choose a floor plan.', 'Place a table, rotate it and save the layout.'],
    codeEntry: ['cloud-ui-g/src/features/floor/FloorPage.tsx', 'cloud-ui-g/src/features/topology/api.ts'],
  },
  {
    id: 'CLOUD-10',
    workspace: 'cloud',
    title: 'Owner dashboard',
    area: 'dashboard',
    preset: { start: '/?route=dashboard&restaurant=restaurant-1&dateFrom=2026-10-28&dateTo=2026-10-30', role: 'organization_manage', dataset: 'owner-dashboard', viewport: 'terminal' },
    steps: ['Open the dashboard and review its blocks.', 'Change the period and select another restaurant.', 'Narrow the window and continue browsing.'],
    codeEntry: ['cloud-ui-g/src/features/dashboard/DashboardPage.tsx', 'cloud-ui-g/src/features/dashboard/SalesAnalyticsBlocks.tsx'],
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
  {
    id: 'PLATFORM-08',
    workspace: 'platform',
    title: 'Customer home overview',
    area: 'customer-overview',
    preset: { start: '/', role: 'customer', dataset: 'platform-customer', viewport: 'full' },
    steps: [
      'Open Platform as a customer and land on the organization home.',
      'Read the organization name, implementation progress and the deployment summary on the screen.',
      'Follow the home links a customer would use to reach deployments and licenses.',
    ],
    codeEntry: ['platform-ui-g/src/features/overview/HomePage.tsx', 'platform-ui-g/src/features/organizations/OrganizationsWorkspace.tsx'],
    notes: 'Training exercise with synthetic records; do not infer production status.',
  },
  {
    id: 'PLATFORM-09',
    workspace: 'platform',
    title: 'Customer deployments list',
    area: 'customer-deployments',
    preset: { start: '/deployments', role: 'customer', dataset: 'platform-customer', viewport: 'full' },
    steps: [
      'Open the customer deployments page.',
      'Read each deployment row: name, lifecycle state, readiness and host summary.',
      'Open a deployment from the list to reach its detail.',
    ],
    codeEntry: ['platform-ui-g/src/features/servers/ServersPage.tsx', 'platform-ui-g/src/features/organizations/OrganizationsWorkspace.tsx'],
    notes: 'Training exercise with synthetic records; do not infer production status.',
  },
  {
    id: 'PLATFORM-10',
    workspace: 'platform',
    title: 'Customer deployment detail',
    area: 'customer-deployments',
    preset: { start: '/deployments/019a7109-0000-7000-8000-000000000001', role: 'customer', dataset: 'platform-customer', viewport: 'full' },
    steps: [
      'Open the deployment detail as a customer.',
      'Read the implementation progress, license state, devices and operations across the tabs.',
      'Read the synthetic fleet devices, then reload the card with ?tab=devices.',
    ],
    codeEntry: ['platform-ui-g/src/features/deployments/DeploymentDetailPage.tsx', 'platform-ui-g/src/features/fleet/DeploymentFleet.tsx', 'platform-ui-g/src/features/licenses/DeploymentLicense.tsx'],
    notes: 'Training exercise with synthetic records; do not infer production status.',
  },
  {
    id: 'PLATFORM-11',
    workspace: 'platform',
    title: 'Customer licenses',
    area: 'customer-licenses',
    preset: { start: '/licenses', role: 'customer', dataset: 'platform-customer', viewport: 'full' },
    steps: [
      'Open the customer licenses page.',
      'Read the entitlements, versions and reconciliation state shown to a customer.',
      'Work through the request action a customer with the license-request permission would use.',
    ],
    codeEntry: ['platform-ui-g/src/features/licenses/LicensesPage.tsx', 'platform-ui-g/src/features/organizations/OrganizationsWorkspace.tsx'],
    notes: 'Training exercise with synthetic records; do not infer production status.',
  },
  {
    id: 'PLATFORM-12',
    workspace: 'platform',
    title: 'Customer team',
    area: 'customer-team',
    preset: { start: '/team', role: 'customer', dataset: 'platform-customer', viewport: 'full' },
    steps: [
      'Open the customer team page.',
      'Read the members, their roles and the invitation options a customer admin has.',
      'Compare the roles available to invite against the current members.',
    ],
    codeEntry: ['platform-ui-g/src/features/organizations/TeamPage.tsx', 'platform-ui-g/src/features/organizations/OrganizationsWorkspace.tsx'],
    notes: 'Training exercise with synthetic records; do not infer production status.',
  },
  {
    id: 'PLATFORM-13',
    workspace: 'platform',
    title: 'Customer deployments · empty workspace',
    area: 'customer-deployments',
    preset: { start: '/deployments', role: 'customer', dataset: 'platform-customer-empty', viewport: 'full' },
    steps: [
      'Open the customer deployments page for an organization with no deployments yet.',
      'Read the empty-state guidance the screen shows.',
      'Return to home and see how the empty workspace is presented there.',
    ],
    codeEntry: ['platform-ui-g/src/features/servers/ServersPage.tsx', 'platform-ui-g/src/features/overview/HomePage.tsx'],
    notes: 'Training exercise with synthetic records; do not infer production status.',
  },
  {
    id: 'PLATFORM-14',
    workspace: 'platform',
    title: 'Customer home · read-only viewer',
    area: 'customer-overview',
    preset: { start: '/', role: 'customer', dataset: 'platform-customer-viewer', viewport: 'full' },
    steps: [
      'Open Platform as a customer whose only permission is organization.read.',
      'Move across home, deployments, licenses and team.',
      'Watch which actions and controls the screen offers a viewer without manage permissions.',
    ],
    codeEntry: ['platform-ui-g/src/features/organizations/OrganizationsWorkspace.tsx', 'platform-ui-g/src/features/overview/HomePage.tsx'],
    notes: 'Training exercise with synthetic records; do not infer production status.',
  },
  {
    id: 'PLATFORM-15',
    workspace: 'platform',
    title: 'Customer deployments · service unavailable',
    area: 'customer-deployments',
    preset: { start: '/deployments', role: 'customer', dataset: 'platform-customer', scenario: 'unavailable', faultPath: '/platform/deployments/', viewport: 'full' },
    steps: [
      'Open the customer deployments page while the deployments service is unavailable.',
      'Read the error the screen shows and whether a retry is offered.',
      'Observe which other parts of the workspace still load while deployments fail.',
    ],
    codeEntry: ['platform-ui-g/src/features/servers/ServersPage.tsx', 'platform-ui-g/src/features/organizations/OrganizationsWorkspace.tsx'],
    notes: 'Training exercise with synthetic records; do not infer production status.',
  },
  {
    id: 'PLATFORM-16',
    workspace: 'platform',
    title: 'Customer with no organizations',
    area: 'customer-overview',
    preset: { start: '/', role: 'customer', dataset: 'platform-customer-welcome', viewport: 'full' },
    steps: [
      'Open Platform as a customer who belongs to no organization.',
      'Read the welcome screen and find the Organization name field.',
      'The lab mock is read-only; do not submit the form or accept an invitation.',
    ],
    codeEntry: ['platform-ui-g/src/features/organizations/OrganizationsWorkspace.tsx', 'platform-ui-g/src/features/organizations/WelcomePage.tsx'],
    notes: 'Training exercise with synthetic records; do not infer production status.',
  },
];
