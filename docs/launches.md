# Launch catalog

Each launch opens an original Plice screen in a state worth investigating. Use the launcher: choose a workspace, open **Launch catalog**, pick a launch and select **Load launch**, then **Launch app**. **Load launch** sets the mock conditions (role, dataset, scenario, fault, viewport) and records a scenario link so you can reopen the same setup.

There is no model answer: you find the problem on the screen, trace it into the source and explain why it is weak and how it could be better. Pick a track: **Survey** (describe several findings) or **Solution** (take one and address it end to end). See the [candidate guide](candidate-guide.md).

Each Edge launch carries a structured **brief** shown in the launcher: the concrete problem, the exact input data (preset, role, dataset, viewport, fixture), the boundary and edge cases, the current behaviour (written only from observed browser/HTTP facts), the expected behaviour and the improvement criteria. The brief frames the exercise and sets what "better" means; it never dictates the code fix. The action sequence stays in the launch steps.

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
| EDGE-01 | Edge | info | Sign in as Manager, open Info Center and watch a recurring incident escalate (occurrence count, level, text) in the open dialog. |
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

For a repeatable baseline runner, start `npm run build && npm run preview` in another terminal, then run `npm run measure`. Set `LAB_PORT` to the same value in both terminals if you use a custom port. Record the browser, viewport, dataset, rate and run duration with any comparison.
