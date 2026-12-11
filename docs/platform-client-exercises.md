# Platform client view — exercise briefs (PLATFORM-08…16)

These launches open the **customer** side of the Platform SPA — the workspace a restaurant owner or their staff see, not the internal admin console. The screens are the original Platform build; the mock backend serves the `/platform/*` APIs the customer shell calls (session, organization directory, memberships, the deployment card and its implementation projection, fleet hosts, license and invitations).

Each brief below carries the problem, what to look at, the inputs the launch sets, the actions and edges to try, what the screen does today, what good behaviour would look like, and acceptance criteria. Unlike the open catalog launches, these exercises state an expected direction — use it to judge your finding, not to skip the investigation. Observations are from running the screen against the mock; treat them as a starting point and confirm on the live launch.

Role `customer` means the session reports `platform_admin: false`; the shell renders in customer mode (`shellModeFor() === 'customer'`). Datasets:

- `platform-customer` — one organization with one active deployment, full member permissions.
- `platform-customer-empty` — one organization, deployment card present but license unconfigured and no hosts reporting.
- `platform-customer-viewer` — same org, caller holds only `organization.read` (read-only viewer).
- `platform-customer-welcome` — member of no organization.

---

## PLATFORM-08 — Customer home, full rights

- **Problem.** The home screen is the first thing an owner sees after sign-in; it has to summarise their deployment, license and recent activity at a glance.
- **What to investigate.** How the home composes the organization directory, the deployment summary and the activity list; how it handles a single-organization account; loading and skeleton states.
- **Inputs.** role `customer`, dataset `platform-customer`, route `/`, full viewport.
- **Actions & edges.** Read the summary cards; follow the link into the deployment; reload and watch the order in which sections settle.
- **Current behaviour observed.** Home loads the one organization automatically, shows the deployment summary and license badge, and lists recent activity; all `/platform/*` reads return 200.
- **Expected behaviour.** A clear single-deployment summary, license state legible without opening the card, and navigation into the deployment that preserves context.
- **Acceptance criteria.** Home renders with no 501 in the request log; the deployment summary and license state are both visible; the link into the deployment lands on PLATFORM-10's card.

## PLATFORM-09 — Customer deployments list

- **Problem.** The deployments list is how an owner with more than one site finds the one they care about and reads its health.
- **What to investigate.** Column meaning, status rendering, empty vs populated layout, and the row → detail transition.
- **Inputs.** role `customer`, dataset `platform-customer`, route `/deployments`, full viewport.
- **Actions & edges.** Scan the status column; open a row; come back and confirm scroll/selection.
- **Current behaviour observed.** The list shows the single active deployment with its status and summary; opening a row routes to the detail.
- **Expected behaviour.** Status is unambiguous, the row is obviously actionable, and the detail opens without losing the list.
- **Acceptance criteria.** The deployment appears with a status; the row opens PLATFORM-10; no 501 on `/platform/*`.

## PLATFORM-10 — Customer deployment card

- **Problem.** The owner needs to read a server's status, license, devices and activity in one place.
- **What to investigate.** The Overview, License, Devices and Operations tabs and the implementation projection (`/platform/implementation/v1/.../projection`).
- **Inputs.** role `customer`, dataset `platform-customer`, route `/deployments/019a7109-0000-7000-8000-000000000001`, full viewport.
- **Actions & edges.** Read each tab and compare the license with PLATFORM-11. Open the card with `?tab=devices` and reload.
- **Current behaviour observed.** The card renders the projection and four tabs. Devices lists 24 synthetic fleet nodes from the deployment fixture; the Devices deep link survives reload. There is no host-agent tab in this projection.
- **Expected behaviour.** Each available tab is legible and the deep-linked tab survives reload.
- **Acceptance criteria.** The card loads by direct URL; Devices and License populate; `?tab=devices` survives reload; no 501 on `/platform/*`.

## PLATFORM-11 — Customer license page

- **Problem.** Owners need to read their plan, limits and whether the license is actually configured without reading the admin console.
- **What to investigate.** How plan, limits and the configured/unconfigured state are presented; what shows when the license is active.
- **Inputs.** role `customer`, dataset `platform-customer`, route `/licenses`, full viewport.
- **Actions & edges.** Read plan and limits; compare against the deployment card's license tab; contrast with PLATFORM-13's empty account.
- **Current behaviour observed.** The page shows the configured license with plan and limits for the single organization.
- **Expected behaviour.** Plan, limits and configured state are legible, and consistent with the deployment card.
- **Acceptance criteria.** License plan and limits render; the configured state is explicit; no 501 on `/platform/*`.

## PLATFORM-12 — Customer team page

- **Problem.** The team page is where an owner sees who has access, at what role, and which invitations are still outstanding.
- **What to investigate.** Member list, role labels, and the pending-invitation affordance (`myhoreca.platform.pending-invitation.v1` local state).
- **Inputs.** role `customer`, dataset `platform-customer`, route `/team`, full viewport.
- **Actions & edges.** Read members and roles; find the pending invitation; consider what a viewer (PLATFORM-14) would and would not see here.
- **Current behaviour observed.** The page lists members with roles and surfaces the pending invitation; memberships load 200.
- **Expected behaviour.** Members and roles are clear and the pending invitation is distinguishable from an active member.
- **Acceptance criteria.** Members render with roles; the pending invitation is shown; no 501 on `/platform/*`.

## PLATFORM-13 — Customer deployments, empty account

- **Problem.** A brand-new organization with no deployments yet must not look broken.
- **What to investigate.** The empty state of the deployments list and whether it guides the owner forward.
- **Inputs.** role `customer`, dataset `platform-customer-empty`, route `/deployments`, full viewport.
- **Actions & edges.** Confirm the empty state renders rather than a spinner or error; look for next-step guidance.
- **Current behaviour observed.** The organization has no deployments; the list renders its empty state.
- **Expected behaviour.** A purposeful empty state that explains the absence and points to the next step, not a blank or an error.
- **Acceptance criteria.** An empty state renders without error; no 501 on `/platform/*`.

## PLATFORM-14 — Customer home, read-only viewer

- **Problem.** A viewer (`organization.read` only) can see the workspace but must not be offered actions they cannot perform.
- **What to investigate.** Which controls are hidden, disabled or still shown; how permission gating is applied to a customer session.
- **Inputs.** role `customer`, dataset `platform-customer-viewer`, route `/`, full viewport.
- **Actions & edges.** Try to reach management actions; compare the control set against PLATFORM-08's full-rights home.
- **Current behaviour observed.** The session reports only `organization.read`; the home renders and read paths return 200.
- **Expected behaviour.** Management actions are absent or clearly disabled; the viewer is never shown a control that would fail on use.
- **Acceptance criteria.** The home renders for the viewer; no action is offered that the viewer's permissions forbid; no 501 on `/platform/*`.

## PLATFORM-15 — Customer deployments, service unavailable

- **Problem.** When the deployments service is down, the owner needs to understand that it is temporary, not that their account is gone.
- **What to investigate.** The error/degraded state, whether it retries, and whether it distinguishes "unavailable now" from "empty".
- **Inputs.** role `customer`, dataset `platform-customer`, scenario `unavailable`, fault path `/platform/deployments/`, route `/deployments`, full viewport.
- **Actions & edges.** Observe the failure surface; watch for auto-retry; confirm the rest of the shell stays usable.
- **Current behaviour observed.** Scoped `/platform/deployments/*` GETs return 503; the list surfaces an error and auto-retries (the network does not go idle).
- **Expected behaviour.** A clear, recoverable error that is distinct from the empty state, with a bounded or user-driven retry.
- **Acceptance criteria.** The 503 produces a recoverable error surface, not a crash or a misleading empty state; only the faulted path fails.

## PLATFORM-16 — Customer workspace, no organization

- **Problem.** A newly-invited member who belongs to no organization yet must land somewhere coherent.
- **What to investigate.** The welcome path taken when the organization directory is empty (`organizations: []`), and what onboarding it offers.
- **Inputs.** role `customer`, dataset `platform-customer-welcome`, route `/`, full viewport.
- **Actions & edges.** Confirm the welcome page and Organization name field render instead of an empty workspace. The lab mock is read-only; do not treat form submission or invitation acceptance as a supported exercise.
- **Current behaviour observed.** With zero organizations the shell renders the welcome page and Organization name field; session and directory reads return 200. Organization creation and invitation acceptance are not provided by the read-only mock.
- **Expected behaviour.** A welcome/onboarding screen that explains the empty account and offers a clear next step.
- **Acceptance criteria.** The welcome page renders for a zero-organization member; no 501 on `/platform/*`.
