# Live coding

Use the exercise preset in the launcher to start with consistent inputs. Each session has a separate fixture state. Save a scenario link before changing its settings if you need to repeat the run.

| Exercise | Start with |
| --- | --- |
| CLOUD-01 | Search the stress catalog by `Demo item` and `LAB-100`, then try a folder filter. Compare responsiveness on the same fixture. |
| CLOUD-02 | Open a new item, fill its required fields, and submit with the validation fault active. Check the original response and retained values. Choose Normal, apply conditions, and retry. |
| CLOUD-03 | In Modifiers, open the Extras group. Create a group and an option and check the saved rows. |
| CLOUD-04 | Open Extras with the Large dataset. Check the option list, and try a minimum greater than a nonzero maximum. A maximum of zero means unlimited. |
| CLOUD-05 | Open Nasi Goreng and select Menu positions. Compare restaurant assignments and check the linked catalog item. |
| CLOUD-06 | From Menu positions, edit the Demo Restaurant entry. Check input validation and compare manager and reader access. |
| EDGE-01 | Sign in as Manager, open Info Center, and run the notification workload. Verify that acknowledgment and removal still update the list. |
| EDGE-02 | Run Info Center workload at 600 and 1000 events/min. Record delivered events, requests and p95 frame interval for the same observation period. |
| EDGE-03 | Sign in as Manager, choose Cash, open close reconciliation, enter a note and confirm. Check the audited 409 and reopen the dialog. The current build clears the note. For a retry, choose Normal and apply conditions without resetting data. |
| EDGE-04 | Open cash reconciliation and focus the amount field. Check the keyboard and focus at the Phone and Touch sizes, with a value entered before resizing. |
| EDGE-05 | Switch halls and use the keyboard to select tables. Compare labels, focus and state indications. |
| EDGE-06 | Use the Stress fixture at Touch size. Measure 30 table selections and compare p95 duration with the same hall, viewport and browser. |
| PLATFORM-01 | Open the Organizations registry and find `Example restaurant` by name. Check why status is visible in the list. |
| PLATFORM-02 | Open Monitoring with Partial coverage and inspect a synthetic incident. Record its organization, deployment and severity and describe the coverage marker. |
| PLATFORM-03 | Open Monitoring with Stress data. Measure refresh and next/previous page navigation while preserving the previous-page workflow. |

For the baseline runner, start `npm run build && npm run preview` in another terminal. Then run `npm run measure`. Set `LAB_PORT` to the same value for both terminals if you use a custom port. Record the browser, viewport, dataset, rate and run duration with any comparison.
