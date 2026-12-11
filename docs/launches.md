# Launch catalog

Each launch opens an original Plice screen in a state worth investigating. Use the launcher: choose a workspace, open **Launch catalog**, pick a launch and select **Load launch**, then **Launch app**. **Load launch** sets the mock conditions (role, dataset, scenario, fault, viewport) and records a scenario link so you can reopen the same setup.

There is no expected result and no model answer. You find the problem on the screen, trace it into the source and explain why it is weak and how it could be better. Pick a track: **Survey** (describe several findings) or **Solution** (take one and address it end to end). See the [candidate guide](candidate-guide.md).

The Platform client-view launches (PLATFORM-08…16) are authored exercises that also carry an expected direction and acceptance criteria — see their [briefs](platform-client-exercises.md).

| Launch | Workspace | Area | Reach it by |
| --- | --- | --- | --- |
| CLOUD-01 | Cloud | catalog | Search the stress catalog by `Demo item` and `LAB-100`, then apply a folder filter while typing. |
| CLOUD-02 | Cloud | catalog | Open a new item, fill the required fields, and save with the validation fault active; then retry on Normal. |
| CLOUD-03 | Cloud | modifiers | Open the Extras group, create a group and an option, and trigger a save error. |
| CLOUD-04 | Cloud | modifiers | Open Extras with the Large dataset; edit options and try a minimum above a nonzero maximum. |
| CLOUD-05 | Cloud | menu | Open Nasi Goreng → Menu positions; compare restaurant assignments and the linked catalog item. |
| CLOUD-06 | Cloud | menu | Open the Demo Restaurant menu entry as a reader, then switch to a manager to change price and availability. |
| CLOUD-07 | Cloud | inventory | Open the inventory documents list and move through its pages. |
| CLOUD-08 | Cloud | catalog | Browse the folder tree, find Nasi Goreng and edit its menu price. |
| CLOUD-09 | Cloud | restaurants | Choose a floor plan, place a table, rotate it and save the layout. |
| CLOUD-10 | Cloud | dashboard | Open the dashboard, change the period and restaurant, and narrow the window. |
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
| PLATFORM-08 | Platform | client home | Open the customer workspace home as a full-rights member and read the deployment summary, license state and recent activity. |
| PLATFORM-09 | Platform | client deployments | Open the customer deployments list, scan statuses and open a row toward its detail. |
| PLATFORM-10 | Platform | client deployment | Open a single customer deployment card and move across its overview, hosts, license and activity. |
| PLATFORM-11 | Platform | client licenses | Open the customer license page and read the plan, limits and configured state. |
| PLATFORM-12 | Platform | client team | Open the customer team page and read members, roles and the pending invitation. |
| PLATFORM-13 | Platform | client deployments | Open the customer deployments list for an organization that has no deployments yet. |
| PLATFORM-14 | Platform | client home | Open the customer home as a read-only viewer and try the actions a viewer is not allowed to use. |
| PLATFORM-15 | Platform | client deployments | Open the customer deployments list while the deployments service is unavailable. |
| PLATFORM-16 | Platform | client welcome | Open the customer workspace as a member who belongs to no organization yet. |

For a repeatable baseline runner, start `npm run build && npm run preview` in another terminal, then run `npm run measure`. Set `LAB_PORT` to the same value in both terminals if you use a custom port. Record the browser, viewport, dataset, rate and run duration with any comparison.
