# Launch catalog

Each launch opens an original Plice screen in a state worth investigating. Use the launcher: choose a workspace, open **Launch catalog**, pick a launch and select **Load launch**, then **Launch app**. **Load launch** sets the mock conditions (role, dataset, scenario, fault, viewport) and records a scenario link so you can reopen the same setup.

There is no model answer: you find the problem on the screen, trace it into the source and explain why it is weak and how it could be better. Pick a track: **Survey** (describe several findings) or **Solution** (take one and address it end to end). See the [candidate guide](candidate-guide.md).

Each Edge launch carries a structured **brief** shown in the launcher: the concrete problem, the exact input data (preset, role, dataset, viewport, fixture), the boundary and edge cases, the current behaviour (written only from observed browser/HTTP facts), the expected behaviour and the improvement criteria. The brief frames the exercise and sets what "better" means; it never dictates the code fix. The action sequence stays in the launch steps.

The Platform client-view launches (PLATFORM-08…16) are authored exercises that also carry an expected direction and acceptance criteria — see their [briefs](platform-client-exercises.md).

| Launch | Workspace | Area | Reach it by |
| --- | --- | --- | --- |
| CLOUD-02 | Cloud | catalog | Open the catalog with 10,000 items; scroll the list and search. |
| CLOUD-07 | Cloud | inventory | Open the inventory documents list; page through it, filter and search across pages. |
| CLOUD-09 | Cloud | restaurants | Choose a floor plan, place a table, arrange it and save the layout. |
| EDGE-01 | Edge | info | Sign in as Manager, open Info Center and watch a recurring incident change its text in the open dialog. |
| EDGE-02 | Edge | info | Open Info Center as Cashier on the touch terminal and watch distinct incidents accumulate under the 1000 events/min burst. |
| EDGE-03 | Edge | shift | Confirm the cash close as Manager while the conflict fault is active (409), then clear the fault and retry; confirm the shift actually closes. |
| EDGE-04 | Edge | shift | Work the cash close reconciliation on the phone viewport with the on-screen keyboard; enter a variance and reach every field and confirm. |
| EDGE-06 | Edge | tables | Switch halls back and forth on the Stress fixture and count the table/order refetches per switch. |
| EDGE-07 | Edge | kitchen | Open the classic Kitchen mode as Manager (terminal menu → KDS terminal → Kitchen mode) and count queue refetches under the event stream. |
| EDGE-08 | Edge | kitchen | Open Kitchen management → Stop list on the large catalog; read full vs limited entries, pick an item, stop it and return it to sale. |
| EDGE-10 | Edge | waiter | Open the waiter space with several open orders across halls; select one, switch halls and back, and check whether the selection survives. |
| PLATFORM-01 | Platform | organizations | Open the Organizations registry and find `Example restaurant` by name with the keyboard. |
| PLATFORM-02 | Platform | monitoring | Open Monitoring, select a synthetic incident and read its organization, deployment and severity. |
| PLATFORM-03 | Platform | monitoring | Open Monitoring with the Stress dataset; refresh and page while keeping the previous-page workflow. |
| PLATFORM-04 | Platform | organizations | Search and page through the registry, then open monitoring and page through incidents. |
| PLATFORM-05 | Platform | operations | Page the operations feed, filter by workflow and status, open an event's attempt and reconciliation, then dispatch a workflow and reload its receipt. |
| PLATFORM-06 | Platform | deployments | Open the deployment card, read the implementation progress and overview, then move through the license, devices and operations tabs. |
| PLATFORM-07 | Platform | licenses | Open the license requests queue, compare a pending request against the deployment snapshot, decide it with a reason, and confirm it moves to history. |
| PLATFORM-08 | Platform | client home | Open the customer workspace home as a full-rights member and read the deployment summary, license state and recent activity. |
| PLATFORM-09 | Platform | client deployments | Open the customer deployments list, scan statuses and open a row toward its detail. |
| PLATFORM-10 | Platform | client deployment | Open a single customer deployment card and move across its overview, hosts, license and activity. |
| PLATFORM-11 | Platform | client licenses | Open the customer license page and read the plan, limits and configured state. |
| PLATFORM-12 | Platform | client team | Open the customer team page and read members, roles and the pending invitation. |
| PLATFORM-13 | Platform | client deployments | Open the customer deployments list for an organization that has no deployments yet. |
| PLATFORM-14 | Platform | client home | Open the customer home as a read-only viewer and try the actions a viewer is not allowed to use. |
| PLATFORM-15 | Platform | client deployments | Open the customer deployments list while the deployments service is unavailable. |
| PLATFORM-16 | Platform | client welcome | Open the customer workspace as a member who belongs to no organization yet. |

## Cloud launch briefs

### CLOUD-02 · Catalog with a very large item list

- **Problem.** The catalog opens with 10,000 items. Opening and working with a catalog this large has to stay fast and responsive; today the screen is slow to open and heavy to interact with.
- **Inputs.** Catalog route `/?route=catalog&restaurant=restaurant-1`; default role; dataset `catalog-10k` (10,000 synthetic items, deterministic names, unique SKUs); default viewport; a single flat list under "All items" whose tree node reports the total count.
- **Actions.** Open the catalog and wait for the list; scroll from top to bottom; search for an item (e.g. "Demo item 5000"), then clear the search.
- **Edge cases.** Searching an item near the end of the list ("Demo item 9999"); typing and deleting characters quickly; clearing the search to return to the full list.
- **Current behavior.** Opening the catalog renders all 10,000 rows at once and the "All items" node reports 10000. The first row appears about 5.1 s after open. The page holds about 190,000 DOM nodes, with long main-thread tasks of up to ~1.0 s while it settles. The items request returns the whole collection in one response of about 2.9 MB (no server paging). A search filters to the matching row in about 1.1 s including a 0.5 s observation pause.
- **Expected behavior.** The catalog becomes usable within a short, roughly constant time regardless of item count; scrolling and searching stay responsive, without multi-second main-thread pauses.
- **Improvement criteria.** Time to first visible row and to interactivity stays low and does not grow with item count; no single task blocks the main thread for seconds; memory and DOM size do not scale linearly with the number of items.

### CLOUD-07 · Inventory documents list

- **Problem.** The list is paged and its text search only looks at the page currently on screen. Filters and search must consider the **whole document set** — including matches that start on later pages and words that appear inside a document's item lines — and the operator needs to scan a large set without stepping through it one page at a time.
- **Inputs.** Inventory route `/?route=inventory&restaurant=restaurant-1`; role `organization_manage`; dataset `inventory-xl` (140 synthetic documents across 3 warehouses and 4 document types, each with real item lines); default viewport. A header-only match is planted on a later page — supplier "Fjord Imports" on INV-096 (page 2) — along with external number INV-121-LATE; and a position that appears only inside item lines, "Saffron threads", in the lines of two documents beyond the first page (INV-073 on page 2 and INV-118 on page 3), with nothing in their headers naming it.
- **Actions.** Page through the list with Next/Previous; apply the Type and Status filters; search "Fjord Imports" on page 1, then move to page 2 and search again; search "Saffron threads" on each page; open a document from a later page (INV-073 or INV-118) and read its item lines.
- **Edge cases.** A document whose header matches but which sits on a later page (INV-096 on page 2, INV-121-LATE); a position that appears only in a document's item lines and in no header ("Saffron threads" in INV-073 and INV-118); combining a Type or Status filter with a text search and then paging; the last page (page 3, 40 rows) where Next is disabled.
- **Current behavior.** The list loads 50 documents per page with Next/Previous buttons; three pages (50, 50, 40), Next disabled on the last — no infinite scroll. Each page is fetched by offset/limit (offset=0, then offset=50 after Next). The text search filters only the rows of the loaded page over header fields: "Fjord Imports" on page 1 shows "No documents match the current filters", while on page 2 it returns INV-096. Opening a document works — the detail panel loads and shows its item lines (detail and stock ledger both return 200), each line listing its number, catalog item name, quantity/unit and cost. "Saffron threads" appears only in the item lines of INV-073 and INV-118 and in no header, so the list search never surfaces them — searching "Saffron" is empty on every page and the position is visible only after opening one of the two documents. With an active search, paging re-runs the same header-only match against the newly loaded page; it does not accumulate across pages and never reaches line contents. With Unposted and Fjord selected, page 1 shows no rows and page 2 shows one; Purchase yields 36 documents and Fjord on its first page. Type and Status are server-side dropdowns; the warehouse filter is a "Warehouses" control.
- **Expected behavior.** Filters and text search consider the whole document set, not only the loaded page; searching a word on a document's item line finds the documents that contain it wherever they are; the operator can scan a large set continuously without stepping page by page.
- **Improvement criteria.** A header match on a later page (e.g. INV-096 on page 2) is found without manually paging to it first; searching a position that appears only in item lines ("Saffron threads") returns the documents that contain it (INV-073 and INV-118); moving through the whole set is smooth and the list stays responsive as more rows are shown.

### CLOUD-09 · Restaurant floor plan editor

- **Problem.** The editor places and saves tables but does nothing to stop them from overlapping: two tables can be dropped on the exact same spot and saved with no warning, producing a plan where tables sit on top of each other. The resulting layout no longer matches the real room.
- **Inputs.** Floor route `/?route=restaurants&section=floor&restaurant=restaurant-1`; role `organization_manage`; dataset `floor-plan`; tablet viewport (800 × 600); six halls (Hall 1 … Hall 6), each holding three unplaced tables (e.g. Table 1-1, Table 1-2, Table 1-3).
- **Actions.** Open Floor plans on Hall 1 (all three tables start "Not placed"); select "Table 1-1 · Not placed", open Edit table and choose "Place on floor plan" (it lands at a default position), rotate it and Save; reopen the plan; then select "Table 1-2 · Not placed" and place it the same way — it lands at the same default position — and Save.
- **Edge cases.** Two tables placed at the same coordinates (both default to x 10, y 10, width 12, height 12); a table pushed to the far edge and rotated so its rotated footprint would leave the plan; a hall whose tables are all still unplaced; placing a table then reopening the plan to confirm it persisted.
- **Current behavior.** The editor lists six halls; each holds three tables that start "Not placed" (e.g. "Table 1-1 · Not placed"). Placing a table writes a default layout (x 10, y 10, width 12, height 12, rectangle, rotation 0) that can then be rotated and repositioned by numeric percentage inputs. Saving succeeds and persists: the layout PATCH returns 200 and the table's version increments; reopening the plan shows the table still placed and the unplaced list drops from three to two. The editor already prevents a table from leaving the plan — pushing a table to the far edge and rotating it so its footprint exceeds the plan shows "Check position, size and rotation…" and disables Save. It does NOT prevent overlap: placing a second table at the same coordinates as the first also returns 200 and saves with no warning, leaving two tables stacked on the identical spot; both layouts remain persisted at the same coordinates.
- **Expected behavior.** When tables would overlap, the editor makes the collision visible — warning or blocking the save — before the layout is persisted; every placed table stays individually selectable and movable; placing, rotating and saving non-overlapping tables keeps working and the layout survives reopening the plan.
- **Improvement criteria.** Placing two tables at overlapping coordinates surfaces the collision (a warning, or a blocked Save) instead of silently saving a stacked layout; after the change each placed table can still be selected and moved individually; existing behaviour is unchanged — a non-overlapping table still saves and still shows as placed after reopening, and the edge/rotation bounds check still applies.

## Edge briefs

### EDGE-01 — Info Center under a recurring, escalating incident

**Problem:** A single operational incident recurs and escalates at the Edge, but the operator needs to see from Info Center that the same incident is repeating and has become more severe — not just that "something" changed.

**Inputs:** Edge session, role Manager, viewport Terminal (1024×768), scenario `burst` at 600 events/min. The burst keeps re-signalling one notification keyed `lab-event` (synthetic). Boundary at the mock: Info Center reads `GET /api/v1/ui/notifications`; the SSE `/api/v1/ui/events` only carries an `info_center` invalidate signal.

**Steps:**

1. Sign in as Manager (fixture PIN `1111`) and open Info Center from the header bell.
2. Leave the dialog open while the burst stream keeps re-signalling the same incident.
3. Watch the single incident card and its title and message.
4. Compare what the header unread badge shows against what the card shows.

**Boundary cases:**

- The same notification_key must collapse to one card, not a new card per event.
- The occurrence count and last-seen time must keep moving while the key stays the same.
- The severity transition (warning → danger) and the title/message change must both land in the open dialog, not only after reopening it.
- Check the header unread badge while the card escalates.

**Current behaviour:** Observed in Chromium: one card changed from "Тестовое событие" / "Синтетическое уведомление информцентра" to "Критическое событие" / "Повторяющийся инцидент эскалирован" within 8 seconds. An occurrence counter was not visible in the card text.

**Expected behaviour:** The open Info Center reflects the escalation of the recurring incident as it happens: a human reading the card can tell the incident is repeating and that its severity rose, without having to reopen the dialog or cross-check the request log.

**Improvement criteria:**

- A reopen is not required to see the latest occurrence count, level and text.
- One recurring key stays one card (no list growth) while its severity and counters update in place.
- The unread/row indicators and the card stay coherent for the operator.

### EDGE-02 — Info Center as distinct incidents accumulate

**Problem:** When many distinct operational incidents arrive in a short window, the operator must see each new incident appear in Info Center while the list stays readable and the terminal stays responsive.

**Inputs:** Edge session, role Cashier, viewport Touch (1280×800), scenario `burst` at 1000 events/min. The burst emits distinct notifications keyed `lab-burst-1`, `lab-burst-2`, … (synthetic), each a new card. Same boundary as EDGE-01: list read from `GET /ui/notifications`, invalidate over `/ui/events`.

**Steps:**

1. Sign in as Cashier and open Info Center on the touch terminal.
2. Leave the dialog open while the burst stream delivers distinct new incidents.
3. Watch the message list grow and read the newest entries at the top.
4. Keep the request log in view and relate delivered events to list growth and frame responsiveness.

**Boundary cases:**

- Distinct keys must each add a card; they must not collapse into one row.
- Newest-first ordering as entries accumulate.
- The seeded baseline card (`lab-event`) must remain alongside the new ones.
- High delivery rate must not freeze the frame or drop the open dialog.

**Current behaviour:** Observed in Chromium: the list grew from 1 to 9 cards over ~8s — the baseline `lab-event` plus `lab-burst-1..8`, each a distinct card titled "Синтетическое событие N", newest at the top. `GET /ui/notifications` returned 9 items after the burst. The dialog stayed open and interactive throughout.

**Expected behaviour:** Each distinct incident shows up as its own entry as it arrives; the list stays ordered and readable and the terminal stays responsive under the sustained rate.

**Improvement criteria:**

- Every distinct delivered incident is represented exactly once in the list.
- Ordering and readability hold as the list grows.
- No frame stall or dropped dialog at the sustained event rate.

### EDGE-03 — Cash session close under a write conflict

**Problem:** Closing a cash session can fail with a version conflict injected by the local mock. The operator must be able to understand the conflict, keep what they entered, and complete the close once the conflict clears — money must not be double-counted or lost.

**Inputs:** Edge session, role Manager, viewport Terminal (1024×768). Scenario `conflict` is armed on the exact mutating route `POST /api/v1/cash-shifts/lab-cash/close`; GET reads are unaffected. The mock shift `lab-cash` is open with expected cash 5000. Clearing the fault (scenario → Normal) preserves the open session so a retry is meaningful.

**Steps:**

1. Sign in as Manager, open Cash and start the close reconciliation.
2. Enter a reconciliation note and confirm the close while the conflict fault is active; the close returns 409.
3. Read what the dialog does with the 409 and whether the shift is still open.
4. Switch the scenario to Normal (clearing the fault but keeping the session) and retry the close; confirm the shift actually closes.

**Boundary cases:**

- The 409 must leave the shift open, not half-closed.
- The entered note / actual amount must survive the failed attempt.
- The retry after the fault clears must go through on the same session, not require re-opening it from scratch.
- Closing an already-closed shift must itself be rejected (no second close).

**Current behaviour:** Observed in Chromium: confirming with the fault active returned 409 and closed the dialog. On reopening, the reconciliation note was empty. After changing the scenario to Normal and confirming again, the POST returned 200 with status closed and closed_at set.

**Expected behaviour:** On the 409 the dialog explains the conflict and stays open with the operator’s input intact; after the conflict clears, a single confirm completes the close exactly once, and the UI reflects the closed shift.

**Improvement criteria:**

- The conflict is surfaced to the operator (not a silent failure or a lost dialog).
- Entered values persist across the failed attempt.
- Exactly one successful close results; no path double-closes or loses the shift.

### EDGE-04 — Cash close reconciliation on a phone screen

**Problem:** The cash-close reconciliation is a multi-field form (amount, withdrawal mode, variance reason, confirm) that must stay fully usable on a phone-sized terminal with an on-screen keyboard — every field reachable and the confirm never hidden.

**Inputs:** Edge session, role Manager, viewport Phone (360×640). On phone the Cash area is an accordion, so "Step 2: POS cash session" must be expanded first. Mock shift `lab-cash` expected cash 5000. With full withdrawal the expected remaining balance is 0; the variance-reason field renders when the actual amount differs from that balance (variance ≠ 0), and a reason of at least 4 characters is required to confirm a non-zero variance.

**Steps:**

1. Sign in as Manager on the phone viewport, open Cash and expand "Step 2: POS cash session".
2. Open the close reconciliation and enter an actual-cash amount with the on-screen keyboard.
3. Enter an amount that differs from the expected total so a variance and its reason field appear.
4. Work the whole form on the small screen: reach the amount field, the variance reason and the confirm button; try Tab and Escape.

**Boundary cases:**

- With the on-screen keyboard open, the amount field, the variance-reason field and the confirm button must all stay reachable.
- Entering a variance must reveal the reason field without pushing confirm off-screen.
- Full vs partial withdrawal bounds and the ≥4-char reason requirement for a non-zero variance.
- Keyboard dismissal, Tab order and Escape must behave on the narrow layout.

**Current behaviour:** Observed in Chromium at 360×640: the initial amount field was at y=113–165, the confirm button at y=234–298 and the keyboard started at y=306. Entering actual cash 1 produced variance 1 and revealed the reason field; Tab moved focus into it. After Tab the keyboard started at y=288, geometrically overlapping the bottom 10 px of the confirm button, while the amount field had scrolled above the viewport.

**Expected behaviour:** The reconciliation form is completable end-to-end on the phone viewport: the operator can enter the amount, supply a variance reason when required, and reach and press confirm, with no field obscured by the keyboard.

**Improvement criteria:**

- No required control is hidden behind the on-screen keyboard at phone size.
- The variance-reason field is reachable and usable when a variance is entered.
- Keyboard, Tab and Escape leave the form in a usable state.

### EDGE-06 — Floor hall switching and refetching

**Problem:** Switching between halls on the floor plan refetches table and order data every time, including for halls already loaded moments earlier, so a busy operator flipping between halls pays a repeated network and render cost for data that has not changed.

**Inputs:** Edge session, role Cashier, viewport Touch (1280×800), dataset `stress` (500 tables). The floor reads `GET /api/v1/tables` and `GET /api/v1/orders/active`. Switching the active hall re-issues both.

**Steps:**

1. Sign in as Cashier and open the floor with the Stress fixture at Touch size.
2. Switch between halls back and forth several times.
3. Keep the request log in view and count how many table/order requests each switch triggers.
4. Watch whether previously loaded halls are refetched from scratch on every return.

**Boundary cases:**

- Returning to a hall visited seconds ago still triggers a full refetch.
- The refetch scales with the stress fixture (hundreds of tables) so the cost is visible.
- Table statuses and accessible names must stay correct across switches.
- Rapid back-and-forth switching multiplies the request count.

**Current behaviour:** Observed in Chromium (request log): the initial floor load and three hall changes produced four `GET /tables` and four `GET /orders/active` requests, alternating in pairs. Returning to the first hall and switching to the terrace again each triggered both requests.

**Expected behaviour:** Switching to a hall whose data is already loaded and unchanged should not pay for a full refetch each time; the floor stays responsive and the request count does not grow linearly with idle back-and-forth switching.

**Improvement criteria:**

- Repeated returns to an already-loaded, unchanged hall do not re-issue the full table/order fetch every time.
- Request count per switch is bounded rather than growing with each flip.
- Correctness of statuses and names is preserved by any caching.
- When a table or order changes, the next refresh or invalidation shows the new data without requiring a session reset.

### EDGE-07 — Classic Kitchen order queue under load

**Problem:** In the classic Kitchen order queue, every incoming kitchen event invalidates and refetches the whole order queue, so under a steady stream of events the queue refetches far more often than the data actually changes, loading the Edge and the screen.

**Inputs:** Edge session, role Manager (a payment-bearing role, which reaches the classic Kitchen mode via terminal menu → KDS terminal → Kitchen mode — not the role-layout board the `kitchen` role opens). Viewport Touch (1280×800), `events` 120/min driving kitchen activity. The mock delays queue reads by 200 ms to make the skeleton observable; other requests are unaffected. The queue reads `GET /api/v1/kitchen/order-queue`.

**Steps:**

1. Sign in as Manager (fixture PIN `1111`) on the touch terminal.
2. Open the terminal menu → "KDS terminal" → "Kitchen mode" to reach the classic Kitchen order queue (not the role-layout board).
3. Watch the queue while kitchen events keep arriving and keep the request log in view.
4. Count how often the order queue refetches and relate it to the incoming event rate.

**Boundary cases:**

- Each event invalidation triggers a full queue refetch rather than a targeted update.
- The refetch rate tracks the event rate, not the rate of real queue changes.
- This is the classic Kitchen mode specifically, not the role-layout queue board.
- The queue must stay correct and readable while events arrive.

**Current behaviour:** Observed in Chromium (request log), classic Kitchen mode reached as Manager: over five seconds the browser recorded 11 queue requests. A DOM observer recorded ten transitions from five order cards to a skeleton and back; each skeleton lasted approximately 5–8 ms. With an additional 200 ms diagnostic network delay, the skeleton was captured in a screenshot. Visible flicker at the default latency was not established.

**Expected behaviour:** The queue stays current under the event stream without refetching the entire queue on every single event; refetching is bounded to what actually changes or coalesced across bursts.

**Improvement criteria:**

- Full-queue refetches no longer scale one-for-one with incoming events.
- The displayed queue stays correct and timely under load.
- Network/render cost under a steady event stream is materially reduced.

### EDGE-08 — Stop list editor

**Problem:** The stop-list editor has to stay workable when the catalog is large and the stop list already holds many entries of mixed kinds (fully stopped vs limited-remaining) — finding an item to stop, reading its current state and returning it to sale must be quick and unambiguous.

**Inputs:** Edge session, role Manager, viewport Touch (1280×800), dataset `large` (catalog of 220 items, stop list seeded with 21 entries). Reached via Kitchen management → Stop list.

**Steps:**

1. Sign in as Manager and open Kitchen management → Stop list.
2. Read the current stop list: which items are fully stopped and which are limited to a remaining count.
3. Pick a catalog item to stop from the selector across the large catalog.
4. Put the item on stop, then return it to sale, and watch how the selector and the current list respond.

**Boundary cases:**

- Entries of mixed kind: fully stopped ("Remaining 0", e.g. lab-item-3) alongside limited ("Remaining 4", e.g. lab-item-11).
- Selecting a target from a 220-item catalog.
- Round-trip: stop an item, then return it to sale, and keep the list and selector coherent.
- All entries show their Cloud confirmation state ("Confirmed by Cloud / sent").

**Current behaviour:** Observed in Chromium: the Stop list shows 21 entries (header "Stop list 21"), a mix of "Remaining 0" (full stop/blocked, e.g. lab-item-3) and "Remaining 4" (limited, e.g. lab-item-11); every entry reads "Confirmed by Cloud / sent". The item selector contains 220 catalog items. In the classic form, Send change is a button without submit behavior and produced no update request. Separately, the Kitchen role layout stopped and resumed item 5 in Chromium: both POST requests succeeded and the item moved between the stop and sale lists.

**Expected behaviour:** An operator can locate an item to stop, see at a glance which entries are full stops versus limited, and reliably return an item to sale, with the selector and current list staying consistent after each change — all without undue friction at this catalog and list size.

**Improvement criteria:**

- Finding and selecting an item to stop is efficient across the large catalog.
- Full-stop vs limited-remaining entries are clearly distinguishable in the list.
- Stop and return-to-sale keep the selector and list in a consistent state.

### EDGE-10 — Waiter active order across halls

**Problem:** A waiter working several open orders across halls loses the active-order context on a hall switch: selecting an order in one hall and then changing halls clears the selection, so the waiter has to re-find and re-select the order on return.

**Inputs:** Edge session, role Manager (waiter mobile space at `/mobile/waiter`), viewport Touch (1280×800), dataset `open-orders` — three synthetic open orders: A1 and A2 in hall "Основной зал" (lab-floor) and T1 in hall "Терраса" (lab-terrace). Hall chips `#waiter-floorPlan-lab-floor` / `#waiter-floorPlan-lab-terrace`.

**Steps:**

1. Open the waiter space with several open orders already active across two halls.
2. Select an active order in the first hall and read the header to confirm it is selected.
3. Switch to the other hall using the hall chips.
4. Return to the first hall and check whether the order you had selected is still selected.

**Boundary cases:**

- Multiple open orders across more than one hall.
- Selecting an order, then switching halls, then returning.
- The active-order header and the active-order tile highlight must agree.
- Whether switching halls should preserve or legitimately clear the active order.

**Current behaviour:** Observed in Chromium: with order A1 selected the header read "A1 #lab-orde…"; after tapping the Terrace hall chip the header changed to "No order selected" (orderResetOnHallSwitch = TRUE) and the A1 tile was no longer marked active. The selection is cleared by the hall switch rather than being retained. Pricing for these empty synthetic orders is served by the mock.

**Expected behaviour:** Switching halls keeps the waiter oriented: either the active order is preserved when returning to its hall, or the clearing is intentional and clearly communicated so the waiter is not silently dropped out of the order they were working.

**Improvement criteria:**

- Returning to a hall restores the order the waiter had selected there, or the reset is explicit and expected rather than silent.
- The header and the tile highlight stay consistent after hall switches.
- The waiter does not have to re-find an open order purely because of a hall switch.


For a repeatable baseline runner, start `npm run build && npm run preview` in another terminal, then run `npm run measure`. Set `LAB_PORT` to the same value in both terminals if you use a custom port. Record the browser, viewport, dataset, rate and run duration with any comparison.
