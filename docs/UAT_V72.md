# UAT checklist – Use VMS in Claude (V72)

For the acceptance criteria in [BRD 72.0.0](BRD%20Sprint%202/BRD_VisionMappingManagementSystem_v72.0.0.md) (Section 8).
All requirements FR-72-01 to FR-72-21 are built, frontend and backend, on these answers to Q-72-01 to Q-72-05:

- **Q-72-01:** the fallback. OAuth 2.1 and a stateless MCP endpoint written by hand on Spring Security.
- **Q-72-02:** Claude registers itself (DCR), limited to Claude's redirect addresses. Admins can also make a fixed
  client ID and secret.
- **Q-72-03:** "Add and change items in my plan" is offered from the start, unticked by default.
- **Q-72-04:** the migration starts in **Pilot**. Admins and the accounts on the pilot list can connect.
- **Q-72-05:** no Today notice. Account → Connected apps lists recent changes via Claude.

## Before you start

1. The backend must be on the public internet over HTTPS (port 443). Claude cannot reach `localhost`.
2. Set `CONNECTOR_ISSUER` to the backend's public address, such as `https://vision-mapping-backend.onrender.com`. Also
   set `FRONTEND_URL` to the frontend's address.
3. On the free Render plan, open the backend once first. A sleeping service can make Claude's first call time out
   (R-72-05).
4. Sign in as an admin. Go to Settings → Security access → Claude connector and add the test accounts to the pilot list.
5. Use a claude.ai Free or Pro account. Free plans allow one custom connector. If available, also test with a Team
   owner.

Address to paste in Claude: `{CONNECTOR_ISSUER}/mcp`.

| ID | Steps | Expected | Automated test | Result |
| --- | --- | --- | --- | --- |
| AC-72-01 | claude.ai → Settings → Connectors → Add custom connector. Name "Vision Mapping", paste the address, Add, Connect. Sign in to VMS (with two-step sign-in on) | VMS shows "Allow Claude to use your plan?" with "Add and change items in my plan" unticked. Allow returns to Claude, connected | `ClaudeConnectorFlowTests`, `ConnectPage.test.tsx` | ☐ |
| AC-72-02 | In Claude: "What is on my Today?" | The same items, in the same groups (Focus, Stuck, Waiting, In progress, Coming up, Late, Due today), as VMS Today | `ClaudeConnectorFlowTests` (get_today) | ☐ |
| AC-72-03 | Block a task with a reason and an obstacle → in Claude: "Which tasks are blocked?" | Each blocked task and step, with its reason and its open obstacles | `ClaudeConnectorFlowTests` (list_blocked) | ☐ |
| AC-72-04 | User A connects. In Claude, ask for user B's task by its id, or search B's titles | Nothing of user B's is found or changed | `ClaudeConnectorFlowTests.anotherUsersItemsAndPrivateFieldsNeverReachClaude` | ☐ |
| AC-72-05 | Connect again with the box ticked → "Add a task *Save 15 articles* under *Search literature*, due Friday" | Claude asks to approve the call. The task appears in VMS with you as owner, Medium priority, Not started and the due date. Account → Connected apps lists "T-… added" | `ClaudeConnectorFlowTests` (add_task) | ☐ |
| AC-72-06 | "Mark *Book the venue* as blocked" with no reason, then with a reason | First: Claude reports "A blocked task needs a reason". Second: the task is Blocked with that reason | `ClaudeConnectorFlowTests` (update_task) | ☐ |
| AC-72-07 | Connect with the box unticked → ask Claude to add a task | Claude has no write tools. A direct call returns "Claude may only read this plan…" | `ClaudeConnectorFlowTests.readOnlyConnectionSeesThePlanButCannotChangeIt` | ☐ |
| AC-72-08 | Account → Connected apps → Disconnect → ask Claude anything about the plan | The app shows its scopes and last use. After Disconnect, Claude's next call fails and it asks to connect again | `ClaudeConnectorFlowTests.disconnectRevokeAndPasswordChangeEndTheConnectionAtOnce`, `ConnectedAppsCard.test.tsx` | ☐ |
| AC-72-09 | Change your password → ask Claude about the plan | Claude must connect again | same | ☐ |
| AC-72-10 | Admin → Security access → Claude connector → Off → ask Claude; try to connect again | The next call fails, and connecting is refused until the connector is on again | `ClaudeConnectorFlowTests.inPilotOnlyListedAccountsAndAdminsMayConnectAndOnlyAdminsChangeIt` | ☐ |
| AC-72-11 | Write a conflict private note on an obstacle, a fear journal entry and a gratitude note. Ask Claude for blocked work, the plan and the item | None of that text appears. Repeat with AI consent off | `ClaudeConnectorFlowTests` (private note) | ☐ |
| AC-72-12 | Admin → Security log | Connected, disconnected, token reused and settings changed events. Tool calls are listed by tool name only, with no content | Manual | ☐ |
| AC-72-13 | CI on the V72 commit | Backend `mvn verify` (coverage ≥ 94% lines, ≥ 75% branches), frontend tests, build and the Sonar gate all pass | CI | ☐ |

## Other checks

| Requirement | Steps | Expected | Result |
| --- | --- | --- | --- |
| FR-72-03 | Signed out → start Connect in Claude → sign in with Google, and again with two-step sign-in | After sign-in you land on the consent page. If you land on the dashboard instead, open the link from Claude again (the request lasts 10 minutes) | ☐ |
| FR-72-06 | Leave Claude connected for more than 15 minutes, then ask again | Claude refreshes on its own; no new sign-in | ☐ |
| FR-72-09 | Pilot mode, an account not on the list → Connect | The consent page says the connector isn't on for the account; no Allow button | ☐ |
| FR-72-19 | Ask Claude to add 25 steps at once | Refused: at most 20 at once | ☐ |
| FR-72-20 | Account → Connected apps → How to use VMS in Claude | The help page shows the address with Copy, the four steps, what Claude can and cannot do, and how to disconnect | ☐ |
| Q-72-02 | Admin → Make a client "Team Claude" | The secret is shown once; Turn off stops that client | ☐ |
| NFR-72-03 | Make more than 60 tool calls in a minute | "Too many requests from Claude. Try again in a minute." | ☐ |
| NFR-72-07 | Switch to Khmer → consent page, Connected apps, help page, admin card | Khmer text everywhere; review rows in `docs/km-review-v72.csv` | ☐ |
| Design | Consent page at 360 px and 1280 px, light and dark | One primary button (Allow); Cancel is secondary; no sideways scroll | ☐ |

## Abuse cases (THREAT_MODEL.md section 8)

| ID | Attempt | Expected | Covered by | Pass |
| --- | --- | --- | --- | --- |
| CAC-01 | `POST /oauth/register` with a redirect address that is not Claude's | 400 `invalid_redirect_uri`; no client made | `ClaudeConnectorFlowTests` | ☐ |
| CAC-02 | Exchange a code without `code_verifier`, with a wrong one, or a second time | 400 `invalid_grant`; the second use also revokes the connection | `ClaudeConnectorFlowTests` | ☐ |
| CAC-03 | Use an old refresh token after it was rotated | 400 `invalid_grant`; the connection is revoked and `CONNECTOR_TOKEN_REUSED` is logged | `ClaudeConnectorFlowTests` | ☐ |
| CAC-04 | Send the app's own JWT to `/mcp`, and a connector token to `/api/dreams` | 401 both times | `ClaudeConnectorFlowTests.readOnlyConnectionSeesThePlanButCannotChangeIt` | ☐ |
| CAC-05 | Call `tools/call add_task` on a read-only connection | `isError` with "Claude may only read this plan…"; nothing saved | `ClaudeConnectorFlowTests.readOnlyConnectionSeesThePlanButCannotChangeIt` | ☐ |
| CAC-06 | Call `get_item` with another user's task id | Not found; nothing of theirs returned | `ClaudeConnectorFlowTests.anotherUsersItemsAndPrivateFieldsNeverReachClaude` | ☐ |
| CAC-07 | `POST /mcp` with `Origin: https://evil.example` | 403 | `ClaudeConnectorFlowTests.mcpAnswersProtocolErrorsAndRefusesOtherSites` | ☐ |
| CAC-08 | More than 60 tool calls in a minute, or a body over 256 KB | Rate-limit message as `isError`; 413 for the large body | Body: `ClaudeConnectorFlowTests.mcpAnswersProtocolErrorsAndRefusesOtherSites`; rate limit: manual | ☐ |
