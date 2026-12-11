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

// A structured brief for a launch. It frames the exercise without dictating the
// solution: it states the problem, the exact inputs, the boundary cases, what the
// screen does today (written only from observed facts), what good behaviour would
// look like and how an improvement is judged. It never names the code fix. `steps`
// remains the action sequence; the brief holds the remaining six fields the owner
// requires (problem, data, edge cases, current behaviour, expected behaviour, criteria).
export type LaunchBrief = {
  // The concrete problem the candidate investigates, in one or two sentences.
  problem: string;
  // The input data that reproduces it: preset, role, dataset, viewport, fixture.
  data: string;
  // Boundary and edge cases to keep in view.
  edgeCases: string[];
  // What the screen does today. Written ONLY from observed browser/HTTP facts.
  current: string;
  // What correct behaviour would look like, without prescribing the implementation.
  expected: string;
  // How an improvement is judged.
  criteria: string[];
};

export type Launch = {
  id: string;
  workspace: Workspace;
  // A neutral name for the screen or mode. It names where you land, not a verdict.
  title: string;
  // The screen or feature area, used to group launches.
  area: string;
  preset: LaunchPreset;
  // The action sequence: how to reach the state and what to try as a user.
  steps: string[];
  // Files or directories to start the code search from.
  codeEntry: string[];
  // The structured exercise brief. Optional so launches can be briefed incrementally.
  brief?: LaunchBrief;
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
    title: 'Info Center under a recurring, escalating incident',
    area: 'info',
    preset: { start: '/', role: 'manager', scenario: 'burst', events: 600, viewport: 'terminal' },
    steps: [
      'Sign in as Manager (fixture PIN `1111`) and open Info Center from the header bell.',
      'Leave the dialog open while the burst stream keeps re-signalling the same incident.',
      'Watch the single incident card and its title and message.',
      'Compare what the header unread badge shows against what the card shows.',
    ],
    codeEntry: ['pos-ui-g/src/context/InfoCenterContext.tsx', 'pos-ui-g/src/app/InfoCenterAccess.tsx'],
    brief: {
      problem:
        'A single operational incident recurs and escalates at the Edge, but the operator needs to see from Info Center that the same incident is repeating and has become more severe — not just that "something" changed.',
      data:
        'Edge session, role Manager, viewport Terminal (1024×768), scenario `burst` at 600 events/min. The burst keeps re-signalling one notification keyed `lab-event` (synthetic). Boundary at the mock: Info Center reads `GET /api/v1/ui/notifications`; the SSE `/api/v1/ui/events` only carries an `info_center` invalidate signal.',
      edgeCases: [
        'The same notification_key must collapse to one card, not a new card per event.',
        'The occurrence count and last-seen time must keep moving while the key stays the same.',
        'The severity transition (warning → danger) and the title/message change must both land in the open dialog, not only after reopening it.',
        'Check the header unread badge while the card escalates.',
      ],
      current:
        'Observed in Chromium: one card changed from "Тестовое событие" / "Синтетическое уведомление информцентра" to "Критическое событие" / "Повторяющийся инцидент эскалирован" within 8 seconds. An occurrence counter was not visible in the card text.',
      expected:
        'The open Info Center reflects the escalation of the recurring incident as it happens: a human reading the card can tell the incident is repeating and that its severity rose, without having to reopen the dialog or cross-check the request log.',
      criteria: [
        'A reopen is not required to see the latest occurrence count, level and text.',
        'One recurring key stays one card (no list growth) while its severity and counters update in place.',
        'The unread/row indicators and the card stay coherent for the operator.',
      ],
    },
  },
  {
    id: 'EDGE-02',
    workspace: 'edge',
    title: 'Info Center as distinct incidents accumulate',
    area: 'info',
    preset: { start: '/', role: 'cashier', scenario: 'burst', events: 1000, viewport: 'touch' },
    steps: [
      'Sign in as Cashier and open Info Center on the touch terminal.',
      'Leave the dialog open while the burst stream delivers distinct new incidents.',
      'Watch the message list grow and read the newest entries at the top.',
      'Keep the request log in view and relate delivered events to list growth and frame responsiveness.',
    ],
    codeEntry: ['pos-ui-g/src/context/InfoCenterContext.tsx', 'pos-ui-g/src/context/runtimeNotificationId.ts'],
    brief: {
      problem:
        'When many distinct operational incidents arrive in a short window, the operator must see each new incident appear in Info Center while the list stays readable and the terminal stays responsive.',
      data:
        'Edge session, role Cashier, viewport Touch (1280×800), scenario `burst` at 1000 events/min. The burst emits distinct notifications keyed `lab-burst-1`, `lab-burst-2`, … (synthetic), each a new card. Same boundary as EDGE-01: list read from `GET /ui/notifications`, invalidate over `/ui/events`.',
      edgeCases: [
        'Distinct keys must each add a card; they must not collapse into one row.',
        'Newest-first ordering as entries accumulate.',
        'The seeded baseline card (`lab-event`) must remain alongside the new ones.',
        'High delivery rate must not freeze the frame or drop the open dialog.',
      ],
      current:
        'Observed in Chromium: the list grew from 1 to 9 cards over ~8s — the baseline `lab-event` plus `lab-burst-1..8`, each a distinct card titled "Синтетическое событие N", newest at the top. `GET /ui/notifications` returned 9 items after the burst. The dialog stayed open and interactive throughout.',
      expected:
        'Each distinct incident shows up as its own entry as it arrives; the list stays ordered and readable and the terminal stays responsive under the sustained rate.',
      criteria: [
        'Every distinct delivered incident is represented exactly once in the list.',
        'Ordering and readability hold as the list grows.',
        'No frame stall or dropped dialog at the sustained event rate.',
      ],
    },
  },
  {
    id: 'EDGE-03',
    workspace: 'edge',
    title: 'Cash session close under a write conflict',
    area: 'shift',
    preset: { start: '/', role: 'manager', scenario: 'conflict', faultPath: '/api/v1/cash-shifts/lab-cash/close', viewport: 'terminal' },
    steps: [
      'Sign in as Manager, open Cash and start the close reconciliation.',
      'Enter a reconciliation note and confirm the close while the conflict fault is active; the close returns 409.',
      'Read what the dialog does with the 409 and whether the shift is still open.',
      'Switch the scenario to Normal (clearing the fault but keeping the session) and retry the close; confirm the shift actually closes.',
    ],
    codeEntry: ['pos-ui-g/src/components/cash/POSCashSection.tsx', 'pos-ui-g/src/features/cash/useCash.tsx'],
    brief: {
      problem:
        'Closing a cash session can fail with a version conflict injected by the local mock. The operator must be able to understand the conflict, keep what they entered, and complete the close once the conflict clears — money must not be double-counted or lost.',
      data:
        'Edge session, role Manager, viewport Terminal (1024×768). Scenario `conflict` is armed on the exact mutating route `POST /api/v1/cash-shifts/lab-cash/close`; GET reads are unaffected. The mock shift `lab-cash` is open with expected cash 5000. Clearing the fault (scenario → Normal) preserves the open session so a retry is meaningful.',
      edgeCases: [
        'The 409 must leave the shift open, not half-closed.',
        'The entered note / actual amount must survive the failed attempt.',
        'The retry after the fault clears must go through on the same session, not require re-opening it from scratch.',
        'Closing an already-closed shift must itself be rejected (no second close).',
      ],
      current:
        'Observed in Chromium: confirming with the fault active returned 409 and closed the dialog. On reopening, the reconciliation note was empty. After changing the scenario to Normal and confirming again, the POST returned 200 with status closed and closed_at set.',
      expected:
        'On the 409 the dialog explains the conflict and stays open with the operator’s input intact; after the conflict clears, a single confirm completes the close exactly once, and the UI reflects the closed shift.',
      criteria: [
        'The conflict is surfaced to the operator (not a silent failure or a lost dialog).',
        'Entered values persist across the failed attempt.',
        'Exactly one successful close results; no path double-closes or loses the shift.',
      ],
    },
  },
  {
    id: 'EDGE-04',
    workspace: 'edge',
    title: 'Cash close reconciliation on a phone screen',
    area: 'shift',
    preset: { start: '/', role: 'manager', viewport: 'phone' },
    steps: [
      'Sign in as Manager on the phone viewport, open Cash and expand "Step 2: POS cash session".',
      'Open the close reconciliation and enter an actual-cash amount with the on-screen keyboard.',
      'Enter an amount that differs from the expected total so a variance and its reason field appear.',
      'Work the whole form on the small screen: reach the amount field, the variance reason and the confirm button; try Tab and Escape.',
    ],
    codeEntry: ['pos-ui-g/src/components/cash/POSCashSection.tsx', 'pos-ui-g/src/shared/dialogs/CashDrawerEventDialog.tsx'],
    brief: {
      problem:
        'The cash-close reconciliation is a multi-field form (amount, withdrawal mode, variance reason, confirm) that must stay fully usable on a phone-sized terminal with an on-screen keyboard — every field reachable and the confirm never hidden.',
      data:
        'Edge session, role Manager, viewport Phone (360×640). On phone the Cash area is an accordion, so "Step 2: POS cash session" must be expanded first. Mock shift `lab-cash` expected cash 5000. With full withdrawal the expected remaining balance is 0; the variance-reason field renders when the actual amount differs from that balance (variance ≠ 0), and a reason of at least 4 characters is required to confirm a non-zero variance.',
      edgeCases: [
        'With the on-screen keyboard open, the amount field, the variance-reason field and the confirm button must all stay reachable.',
        'Entering a variance must reveal the reason field without pushing confirm off-screen.',
        'Full vs partial withdrawal bounds and the ≥4-char reason requirement for a non-zero variance.',
        'Keyboard dismissal, Tab order and Escape must behave on the narrow layout.',
      ],
      current:
        'Observed in Chromium at 360×640: the initial amount field was at y=113–165, the confirm button at y=234–298 and the keyboard started at y=306. Entering actual cash 1 produced variance 1 and revealed the reason field; Tab moved focus into it. After Tab the keyboard started at y=288, geometrically overlapping the bottom 10 px of the confirm button, while the amount field had scrolled above the viewport.',
      expected:
        'The reconciliation form is completable end-to-end on the phone viewport: the operator can enter the amount, supply a variance reason when required, and reach and press confirm, with no field obscured by the keyboard.',
      criteria: [
        'No required control is hidden behind the on-screen keyboard at phone size.',
        'The variance-reason field is reachable and usable when a variance is entered.',
        'Keyboard, Tab and Escape leave the form in a usable state.',
      ],
    },
  },
  {
    id: 'EDGE-06',
    workspace: 'edge',
    title: 'Floor hall switching and refetching',
    area: 'tables',
    preset: { start: '/', role: 'cashier', dataset: 'stress', viewport: 'touch' },
    steps: [
      'Sign in as Cashier and open the floor with the Stress fixture at Touch size.',
      'Switch between halls back and forth several times.',
      'Keep the request log in view and count how many table/order requests each switch triggers.',
      'Watch whether previously loaded halls are refetched from scratch on every return.',
    ],
    codeEntry: ['pos-ui-g/src/components/floor/FloorPlanCanvas.tsx', 'pos-ui-g/src/shared/ui/PosTableTile.tsx'],
    brief: {
      problem:
        'Switching between halls on the floor plan refetches table and order data every time, including for halls already loaded moments earlier, so a busy operator flipping between halls pays a repeated network and render cost for data that has not changed.',
      data:
        'Edge session, role Cashier, viewport Touch (1280×800), dataset `stress` (500 tables). The floor reads `GET /api/v1/tables` and `GET /api/v1/orders/active`. Switching the active hall re-issues both.',
      edgeCases: [
        'Returning to a hall visited seconds ago still triggers a full refetch.',
        'The refetch scales with the stress fixture (hundreds of tables) so the cost is visible.',
        'Table statuses and accessible names must stay correct across switches.',
        'Rapid back-and-forth switching multiplies the request count.',
      ],
      current:
        'Observed in Chromium (request log): the initial floor load and three hall changes produced four `GET /tables` and four `GET /orders/active` requests, alternating in pairs. Returning to the first hall and switching to the terrace again each triggered both requests.',
      expected:
        'Switching to a hall whose data is already loaded and unchanged should not pay for a full refetch each time; the floor stays responsive and the request count does not grow linearly with idle back-and-forth switching.',
      criteria: [
        'Repeated returns to an already-loaded, unchanged hall do not re-issue the full table/order fetch every time.',
        'Request count per switch is bounded rather than growing with each flip.',
        'Correctness of statuses and names is preserved by any caching.',
        'When a table or order changes, the next refresh or invalidation shows the new data without requiring a session reset.',
      ],
    },
  },
  {
    id: 'EDGE-07',
    workspace: 'edge',
    title: 'Classic Kitchen order queue under load',
    area: 'kitchen',
    preset: { start: '/', role: 'manager', viewport: 'touch', events: 120, scenario: 'slow', faultPath: '/api/v1/kitchen/order-queue', delay: 200 },
    steps: [
      'Sign in as Manager (fixture PIN `1111`) on the touch terminal.',
      'Open the terminal menu → "KDS terminal" → "Kitchen mode" to reach the classic Kitchen order queue (not the role-layout board).',
      'Watch the queue while kitchen events keep arriving and keep the request log in view.',
      'Count how often the order queue refetches and relate it to the incoming event rate.',
    ],
    codeEntry: ['pos-ui-g/src/components/kitchen/KitchenOrdersTab.tsx', 'pos-ui-g/src/components/kitchen/useKitchenOrderQueue.ts'],
    brief: {
      problem:
        'In the classic Kitchen order queue, every incoming kitchen event invalidates and refetches the whole order queue, so under a steady stream of events the queue refetches far more often than the data actually changes, loading the Edge and the screen.',
      data:
        'Edge session, role Manager (a payment-bearing role, which reaches the classic Kitchen mode via terminal menu → KDS terminal → Kitchen mode — not the role-layout board the `kitchen` role opens). Viewport Touch (1280×800), `events` 120/min driving kitchen activity. The mock delays queue reads by 200 ms to make the skeleton observable; other requests are unaffected. The queue reads `GET /api/v1/kitchen/order-queue`.',
      edgeCases: [
        'Each event invalidation triggers a full queue refetch rather than a targeted update.',
        'The refetch rate tracks the event rate, not the rate of real queue changes.',
        'This is the classic Kitchen mode specifically, not the role-layout queue board.',
        'The queue must stay correct and readable while events arrive.',
      ],
      current:
        'Observed in Chromium (request log), classic Kitchen mode reached as Manager: over five seconds the browser recorded 11 queue requests. A DOM observer recorded ten transitions from five order cards to a skeleton and back; each skeleton lasted approximately 5–8 ms. With an additional 200 ms diagnostic network delay, the skeleton was captured in a screenshot. Visible flicker at the default latency was not established.',
      expected:
        'The queue stays current under the event stream without refetching the entire queue on every single event; refetching is bounded to what actually changes or coalesced across bursts.',
      criteria: [
        'Full-queue refetches no longer scale one-for-one with incoming events.',
        'The displayed queue stays correct and timely under load.',
        'Network/render cost under a steady event stream is materially reduced.',
      ],
    },
  },
  {
    id: 'EDGE-08',
    workspace: 'edge',
    title: 'Stop list editor',
    area: 'kitchen',
    preset: { start: '/', role: 'manager', viewport: 'touch', dataset: 'large' },
    steps: [
      'Sign in as Manager and open Kitchen management → Stop list.',
      'Read the current stop list: which items are fully stopped and which are limited to a remaining count.',
      'Pick a catalog item to stop from the selector across the large catalog.',
      'Put the item on stop, then return it to sale, and watch how the selector and the current list respond.',
    ],
    codeEntry: ['pos-ui-g/src/components/kitchen/KitchenStopListTab.tsx', 'pos-ui-g/src/components/kitchen/KitchenManagementSection.tsx'],
    brief: {
      problem:
        'The stop-list editor has to stay workable when the catalog is large and the stop list already holds many entries of mixed kinds (fully stopped vs limited-remaining) — finding an item to stop, reading its current state and returning it to sale must be quick and unambiguous.',
      data:
        'Edge session, role Manager, viewport Touch (1280×800), dataset `large` (catalog of 220 items, stop list seeded with 21 entries). Reached via Kitchen management → Stop list.',
      edgeCases: [
        'Entries of mixed kind: fully stopped ("Remaining 0", e.g. lab-item-3) alongside limited ("Remaining 4", e.g. lab-item-11).',
        'Selecting a target from a 220-item catalog.',
        'Round-trip: stop an item, then return it to sale, and keep the list and selector coherent.',
        'All entries show their Cloud confirmation state ("Confirmed by Cloud / sent").',
      ],
      current:
        'Observed in Chromium: the Stop list shows 21 entries (header "Stop list 21"), a mix of "Remaining 0" (full stop/blocked, e.g. lab-item-3) and "Remaining 4" (limited, e.g. lab-item-11); every entry reads "Confirmed by Cloud / sent". The item selector contains 220 catalog items. In the classic form, Send change is a button without submit behavior and produced no update request. Separately, the Kitchen role layout stopped and resumed item 5 in Chromium: both POST requests succeeded and the item moved between the stop and sale lists.',
      expected:
        'An operator can locate an item to stop, see at a glance which entries are full stops versus limited, and reliably return an item to sale, with the selector and current list staying consistent after each change — all without undue friction at this catalog and list size.',
      criteria: [
        'Finding and selecting an item to stop is efficient across the large catalog.',
        'Full-stop vs limited-remaining entries are clearly distinguishable in the list.',
        'Stop and return-to-sale keep the selector and list in a consistent state.',
      ],
    },
  },
  {
    id: 'EDGE-10',
    workspace: 'edge',
    title: 'Waiter active order across halls',
    area: 'waiter',
    preset: { start: '/mobile/waiter', role: 'manager', viewport: 'touch', dataset: 'open-orders' },
    steps: [
      'Open the waiter space with several open orders already active across two halls.',
      'Select an active order in the first hall and read the header to confirm it is selected.',
      'Switch to the other hall using the hall chips.',
      'Return to the first hall and check whether the order you had selected is still selected.',
    ],
    codeEntry: ['pos-ui-g/src/components/waiter/POSWaiterSection.tsx', 'pos-ui-g/src/components/menu/POSMenuCatalog.tsx'],
    brief: {
      problem:
        'A waiter working several open orders across halls loses the active-order context on a hall switch: selecting an order in one hall and then changing halls clears the selection, so the waiter has to re-find and re-select the order on return.',
      data:
        'Edge session, role Manager (waiter mobile space at `/mobile/waiter`), viewport Touch (1280×800), dataset `open-orders` — three synthetic open orders: A1 and A2 in hall "Основной зал" (lab-floor) and T1 in hall "Терраса" (lab-terrace). Hall chips `#waiter-floorPlan-lab-floor` / `#waiter-floorPlan-lab-terrace`.',
      edgeCases: [
        'Multiple open orders across more than one hall.',
        'Selecting an order, then switching halls, then returning.',
        'The active-order header and the active-order tile highlight must agree.',
        'Whether switching halls should preserve or legitimately clear the active order.',
      ],
      current:
        'Observed in Chromium: with order A1 selected the header read "A1 #lab-orde…"; after tapping the Terrace hall chip the header changed to "No order selected" (orderResetOnHallSwitch = TRUE) and the A1 tile was no longer marked active. The selection is cleared by the hall switch rather than being retained. Pricing for these empty synthetic orders is served by the mock.',
      expected:
        'Switching halls keeps the waiter oriented: either the active order is preserved when returning to its hall, or the clearing is intentional and clearly communicated so the waiter is not silently dropped out of the order they were working.',
      criteria: [
        'Returning to a hall restores the order the waiter had selected there, or the reset is explicit and expected rather than silent.',
        'The header and the tile highlight stay consistent after hall switches.',
        'The waiter does not have to re-find an open order purely because of a hall switch.',
      ],
    },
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
