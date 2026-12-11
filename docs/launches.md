# Launch catalog

Each launch opens an original Plice screen in a state worth investigating. Use the launcher: choose a workspace, open **Launch catalog**, pick a launch and select **Load launch**, then **Launch app**. **Load launch** sets the mock conditions (role, dataset, scenario, fault, viewport) and records a scenario link so you can reopen the same setup.

A launch names where you land, and the Cloud launches carry a brief: the problem, the inputs, the actions, edge cases, the current behavior, the expected behavior and improvement criteria. The brief describes what good looks like as user-visible behavior; it never prescribes a fix and never hints the answer in code, so you still find the cause in the source and decide how to improve it. Pick a track: **Survey** (describe several findings) or **Solution** (take one and address it end to end). See the [candidate guide](candidate-guide.md).

| Launch | Workspace | Area | Reach it by |
| --- | --- | --- | --- |
| CLOUD-02 | Cloud | catalog | Open the catalog with 10,000 items; scroll the list and search. |
| CLOUD-07 | Cloud | inventory | Open the inventory documents list; page through it, filter and search across pages. |
| CLOUD-09 | Cloud | restaurants | Choose a floor plan, place a table, arrange it and save the layout. |
| EDGE-01 | Edge | info | Sign in as Manager, open Info Center and run the notification workload while acknowledging and removing. |
| EDGE-02 | Edge | info | Open Info Center as Cashier on the touch terminal and run the 1000 events/min workload. |
| EDGE-03 | Edge | shift | Open cash close reconciliation as Manager, enter a note and confirm; the close returns 409. Reopen the dialog. |
| EDGE-04 | Edge | shift | Focus the cash amount field at Phone and Touch sizes and resize with a value entered. |
| EDGE-05 | Edge | tables | Switch halls as Cashier and select tables with the keyboard; compare free and occupied tiles. |
| EDGE-06 | Edge | tables | Use the Stress fixture at Touch size and select tables repeatedly on 500 tables. |
| EDGE-07 | Edge | kitchen | Open the role-layout kitchen queue (Kitchen role) while events arrive; compare the timers, then relaunch as Manager to see the classic Kitchen mode board. |
| EDGE-08 | Edge | kitchen | Open Kitchen management → Stop list on the large catalog; pick an item, stop it and return it to sale. |
| EDGE-09 | Edge | shift | Start the cash close as Manager, enter a counted amount that differs from expected, then confirm. |
| EDGE-10 | Edge | waiter | Open the waiter space, create an order, scroll and search the large menu, and tap a stop-listed item. |
| PLATFORM-01 | Platform | organizations | Open the Organizations registry and find `Example restaurant` by name with the keyboard. |
| PLATFORM-02 | Platform | monitoring | Open Monitoring, select a synthetic incident and read its organization, deployment and severity. |
| PLATFORM-03 | Platform | monitoring | Open Monitoring with the Stress dataset; refresh and page while keeping the previous-page workflow. |
| PLATFORM-04 | Platform | organizations | Search and page through the registry, then open monitoring and page through incidents. |
| PLATFORM-05 | Platform | operations | Page the operations feed, filter by workflow and status, open an event's attempt and reconciliation, then dispatch a workflow and reload its receipt. |
| PLATFORM-06 | Platform | deployments | Open the deployment card, read the implementation progress and overview, then move through the license, devices and operations tabs. |
| PLATFORM-07 | Platform | licenses | Open the license requests queue, compare a pending request against the deployment snapshot, decide it with a reason, and confirm it moves to history. |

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

For a repeatable baseline runner, start `npm run build && npm run preview` in another terminal, then run `npm run measure`. Set `LAB_PORT` to the same value in both terminals if you use a custom port. Record the browser, viewport, dataset, rate and run duration with any comparison.
