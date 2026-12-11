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
- **Current behavior.** Opening the catalog renders all 10,000 rows at once and the "All items" node reports 10000. The first row appears about 5.4 s after open. The page holds about 190,000 DOM nodes, with long main-thread tasks of up to ~2.2 s while it settles. The items request returns the whole collection in one response of about 2.9 MB (no server paging). A search filters to the matching row in about 0.6 s.
- **Expected behavior.** The catalog becomes usable within a short, roughly constant time regardless of item count; scrolling and searching stay responsive, without multi-second main-thread pauses.
- **Improvement criteria.** Time to first visible row and to interactivity stays low and does not grow with item count; no single task blocks the main thread for seconds; memory and DOM size do not scale linearly with the number of items.

### CLOUD-07 · Inventory documents list

- **Problem.** The list is paged and its text search only looks at the page currently on screen. Filters and search must consider the **whole document set** — including matches that start on later pages and words that appear inside a document's item lines — and the operator needs to scan a large set without stepping through it one page at a time.
- **Inputs.** Inventory route `/?route=inventory&restaurant=restaurant-1`; role `organization_manage`; dataset `inventory-xl` (140 synthetic documents across 3 warehouses and 4 document types); default viewport; matches planted beyond the first page — supplier "Fjord Imports" on INV-096, an inventory count noting "Nasi Goreng" on INV-113, and external number INV-121-LATE.
- **Actions.** Page through the list with Next/Previous; apply the Type and Status filters; search "Fjord Imports" on the first page, then move to the page that contains it and search again; open a document to look for its item lines.
- **Edge cases.** A document that matches but starts on a later page (INV-096, INV-113, INV-121-LATE); combining a Type or Status filter with a text search; the last page where Next is disabled; searching a word that would appear in a document's item lines rather than its header.
- **Current behavior.** The list loads 50 documents per page with Next/Previous buttons; three pages (50, 50, 40), Next disabled on the last — no infinite scroll. Each page is fetched by offset/limit (offset=0, then offset=50 after Next). The text search filters only the loaded page: "Fjord Imports" on page 1 shows "No documents match the current filters", while on page 2 it returns INV-096; the screen states "Search applies only to the loaded document page". Type and Status are server-side dropdowns; the warehouse filter is a "Warehouses" control. There is no search by document position/item line, and in this fixture opening a document's detail is not wired up (detail and stock-ledger requests return 501), so the investigation stays on the list.
- **Expected behavior.** Filters and text search consider the whole document set, not only the loaded page; searching a word on a document's item line finds the documents that contain it wherever they are; the operator can scan a large set continuously without stepping page by page.
- **Improvement criteria.** A document that matches is found even when it starts on a later page (e.g. INV-096 or INV-113); searching a word that appears in a document's item lines returns that document; moving through the whole set is smooth and the list stays responsive as more rows are shown.

### CLOUD-09 · Restaurant floor plan editor

- **Problem.** Investigate the floor-plan editor: how halls and tables are presented, and how creating, placing and arranging tables behaves at the tablet viewport.
- **Inputs.** Floor route `/?route=restaurants&section=floor&restaurant=restaurant-1`; role `organization_manage`; dataset `floor-plan`; tablet viewport (800 × 600); six halls, each holding three tables.
- **Actions.** Open the floor plans and switch between halls; create or select a floor plan and add a table; place a table on the plan, arrange it and save the layout.
- **Edge cases.** A hall whose tables are all still unplaced; the limited tablet canvas space; adding and placing a table, then reopening the plan.
- **Current behavior.** The editor lists six sections, each with a floor plan (Hall 1 … Hall 6). Each hall holds three tables, all shown as "Not placed" (e.g. "Table 1-1 · Not placed"). The editor exposes Create floor plan, Create table and Add controls. Floor-plan, section and table data load successfully (all return 200).
- **Expected behavior.** Tables can be placed and arranged on the plan and the layout persists; the editor stays usable within the tablet viewport.
- **Improvement criteria.** Placing or moving a table is reflected on the plan and survives reopening; the editor remains usable and legible at the tablet size.

For a repeatable baseline runner, start `npm run build && npm run preview` in another terminal, then run `npm run measure`. Set `LAB_PORT` to the same value in both terminals if you use a custom port. Record the browser, viewport, dataset, rate and run duration with any comparison.
