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
  // The structured exercise brief. Optional so launches can be briefed incrementally.
  brief?: LaunchBrief;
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
