# Plice Frontend Lab

Run selected original Plice interfaces locally for frontend exercises, live coding and UI investigation. The Lab provides a synthetic HTTP and event backend with resettable fixture data.

| Workspace | What to explore | Roles |
| --- | --- | --- |
| Cloud | Cloud Manager catalog, modifiers and restaurant menu prices | Organization manager, reader |
| Edge | POS floors and tables, Info Center, cash reconciliation and touch keyboard | Manager, cashier |
| Platform | Overview, organization registry, monitoring and pagination | Platform administrator |

## Start

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open `http://127.0.0.1:4170`. Choose a workspace, open **Launch catalog**, choose **Load launch**, and select **Launch app**. **Open original app** opens the same session in a separate tab. In Edge, enter the fixture PIN `1111`. The Lab watches source edits. Reload the app after the rebuild completes. To change the port, set `LAB_PORT` when starting the Lab. The launcher and the three workspaces use four consecutive loopback ports.

## Fixtures and exercises

The launcher controls fixture size, role, locale, response delay, event rate and faults. For a scoped fault, enter the request path and select **Apply test conditions** on an active session. **Request log** shows fixture calls and their HTTP status. **Reset data** restores the initial data. **Copy scenario link** records the launch and the local settings so you can reopen the same setup.

The [launch catalog](docs/launches.md) lists how to reach each state and where to start reading the source; the Cloud launches also carry a brief with the problem and what good looks like. There are no model answers: the brief never prescribes a fix, so you still trace the cause into the source and decide how to improve it. Match the configuration and workload when comparing measurements. Secondary screens may have incomplete fixture coverage. Unknown API calls receive `501 MOCK_UNHANDLED` and appear in the request log. The published Platform workspace covers synthetic read-only operations. Deployment and provisioning workflows are unavailable.

## Check

```sh
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

## Submit

Pick a track — **Survey** (several findings) or **Solution** (one problem, end to end). Fork this public repository, create a branch, and open a pull request against `main` using the template for your track:

```sh
git switch -c survey/your-name   # or fix/short-description for Solution
# open the PR with ?template=survey.md or ?template=fix.md
```

The pull request is public; keep private information out of it. We assess the completeness of the submission and the approach to investigation, not a model answer. See the [candidate guide](docs/candidate-guide.md), [technical assignment terms](docs/candidate-terms.md), [source-use terms](LICENSE.md) and [third-party notices](THIRD_PARTY_NOTICES.md).
