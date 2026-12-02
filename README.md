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

Open `http://127.0.0.1:4170`. Choose a workspace, open **Candidate tasks**, choose **Use scenario**, and select **Launch app**. **Open original app** opens the same session in a separate tab. In Edge, enter the fixture PIN `1111`. The Lab watches source edits. Reload the app after the rebuild completes. To change the port, set `LAB_PORT` when starting the Lab. The launcher and the three workspaces use four consecutive loopback ports.

## Fixtures and exercises

The launcher controls fixture size, role, locale, response delay, event rate and faults. For a scoped fault, enter the request path and select **Apply test conditions** on an active session. **Request log** shows fixture calls and their HTTP status. **Reset data** restores the initial data. **Copy scenario link** records the exercise and the local launch settings so you can reopen the same setup.

The exercise catalog identifies UX exercises, performance work, guided walkthroughs and reproduced defects. Match the configuration and workload when comparing measurements. The [live coding guide](docs/live-coding.md) lists starting points and expected behavior. Secondary screens may have incomplete fixture coverage. Unknown API calls receive `501 MOCK_UNHANDLED` and appear in the request log. The published Platform workspace covers synthetic read-only operations. Deployment and provisioning workflows are unavailable.

## Check and submit

```sh
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Use the base tag your interviewer supplied. Commit your changes and create a private patch.

```sh
git diff --binary lab-v0.3.0 HEAD > solution.patch
```

Include the exercise ID, commands you ran, observations and any measurements. Use the private channel agreed with your interviewer. See the [technical assignment terms](docs/candidate-terms.md), [source-use terms](LICENSE.md) and [third-party notices](THIRD_PARTY_NOTICES.md).
