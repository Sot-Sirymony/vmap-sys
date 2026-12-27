# Move VMS on Render to Singapore

Status: **live in Singapore since 27 December 2026, about 20:33** (Phnom Penh time), one day earlier than planned. The final copy
matched in all 137 tables. A simple request takes about 0.12 s instead of 0.26 to 0.29 s. On the same evening the
owner decided not to wait 7 days (Phase 4): Oregon is removed from `render.yaml`, then deleted in Render. The last copy of its
database was restored as a test and matched in all 137 tables.

**Goal:** make every request faster for users in and near Cambodia.
**Expected result:** a simple request takes about 0.1 s or less instead of about 0.25 s (an estimate; step 2.6 measures it).
**Downtime:** plan for 30 minutes, in the evening.
**Extra cost:** none per month. While old and new both run, about $13 a month extra, charged only for the days used, plus storage.

## Is this move needed?

Yes. The backend's region in Render is **Oregon, USA** (confirmed 26 Dec 2026), far from users in Cambodia.

## What moves

| Part | Now | After | How |
|---|---|---|---|
| Database | `vision-mapping-db` | `vision-mapping-db-sg` | New, data copied |
| Backend | `vision-mapping-backend` | `vision-mapping-backend-sg` | New, same code and secrets |
| Cache | `vision-mapping-cache` | `vision-mapping-cache-sg` | Render allows one free cache per workspace, so the old one is deleted first. It holds only temporary data |
| Frontend | `vision-mapping-frontend` | The same | Stays; Render already serves it worldwide |

Render cannot change the region of something that exists, so these three parts are created again. They must all be in
Singapore, because they talk over a private network that does not cross regions.

**For users:** the site address, passwords, fingerprint or face sign-in and phone notifications stay the same.
**The exception:** anyone using the Claude connector must connect it again at the new address.

## Phase 1: Prepare (no downtime)

1. Merge the open BRD rename pull request first, so this work starts from a clean `main`.
2. The live database uses **PostgreSQL 18** (confirmed 26 Dec 2026). The new database uses the same version.
3. Install the version 18 database tools: `brew install postgresql@18`. Version 16 tools cannot copy this database.
   Do not start the new local server; only its tools are needed.
4. In Google Cloud, **add** this redirect address and keep the old one:
   `https://vision-mapping-backend-sg.onrender.com/api/auth/oauth/google/callback`
5. Pull request A adds only the new database to `render.yaml`:

   ```yaml
   databases:
     - name: vision-mapping-db-sg
       databaseName: vision_mapping
       user: vision_mapping
       plan: basic-256mb
       region: singapore
       postgresMajorVersion: "18"
   ```

   Compare the new database's storage size with the old one. It must be at least as big.

## Phase 2: Practice (no downtime)

1. Copy the live data to the new database with the commands in [Copy the database](#copy-the-database).
   Live users are not affected. Note how long it takes.
2. Pull request B adds the new backend:
   - `region: singapore` and `plan: starter`, as today;
   - `DB_*` point at the new database; there is no cache yet, and the app runs without one;
   - `GOOGLE_REDIRECT_URI` and `CONNECTOR_ISSUER` use the new backend address;
   - the four secrets use `sync: false`, **not** `generateValue`, so Render does not invent new ones;
   - the frontend's `Content-Security-Policy` allows both backend addresses in `connect-src`.
3. In the Render dashboard, copy these from the old backend to the new one. Never paste them in chat, email or Git.

   | Copy now | Leave empty until Phase 3 |
   |---|---|
   | `JWT_SECRET`, `SETTINGS_ENCRYPTION_KEY`, `STEP_UP_SECRET`, `TWO_FACTOR_SECRET` | `MAIL_HOST`, `MAIL_USERNAME`, `MAIL_PASSWORD` |
   | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` |
   | `WEBAUTHN_RP_ID`, `WEBAUTHN_ORIGINS` | `SECURITY_ALERT_EMAIL` |
   | Any other value set only in the dashboard | |

   **Why some wait:** the new backend runs the same reminder jobs on a copy of real users' data. With mail or
   notifications on, users would get every reminder twice.
4. The first start fails until the secrets are saved. That is expected. Save them, then deploy again.
5. Check the real address Render gave the backend. If it is not `vision-mapping-backend-sg.onrender.com`, correct it in
   `render.yaml` and in Google Cloud.
6. Measure: `curl -s -o /dev/null -w '%{time_total}\n' https://vision-mapping-backend-sg.onrender.com/api/health`,
   ten times. **Go on only if it is clearly faster than the old backend.** If not, stop here; live users saw no change.
7. Prepare pull request C and wait until its checks are green, but **do not merge it**. It sets the frontend's
   `VITE_API_BASE_URL` to the new backend and updates `.github/workflows/zap-baseline.yml`.

## Phase 3: Switch (about 30 minutes of downtime)

Done on Sunday 27 December 2026. Every click and command is in
[SWITCH_EVENING.md](SWITCH_EVENING.md).

Tell users the day before. Merge nothing else that day, so both backends run the same version.

1. Turn on **Maintenance mode** for the old backend. Users can no longer change data.
2. **Suspend** the old backend. Maintenance mode alone is not enough: its jobs would keep running and changing data.
3. **Suspend** the new backend.
4. Copy the database again. This replaces the practice data.
5. Compare the row counts. **They must be the same for every table.** If not, go to [Go back](#go-back).
6. On the new backend, set the values left empty in Phase 2, then resume it. Wait until `/api/health` says `UP`.
7. On the frontend, set `VITE_API_BASE_URL` to `https://vision-mapping-backend-sg.onrender.com/api` in the dashboard and
   deploy it.
8. Check, in a private browser window:
   - [ ] Sign in with a password, and with Google
   - [ ] The dashboard and one Vision Map show the right data
   - [ ] Change one task, reload, and see the change
   - [ ] A "Verify it's you" email arrives
   - [ ] The AI settings page still has its saved key, and one AI reply works
   - [ ] Export one Excel file
9. **Decide:** all correct, tell users it is ready. Something serious is wrong, [go back](#go-back) now.
10. Merge pull request C straight away. Until then, the next Render sync would point the frontend at the old backend.

## Phase 4: Finish

1. **Same day:** connect the Claude connector again at `https://vision-mapping-backend-sg.onrender.com/mcp`.
2. **Same day:** block outside access to the new database with `ipAllowList: []` in `render.yaml`.
3. **For 7 days:** watch errors and memory on the new backend. Keep the old one suspended and the old database running.
4. **After 7 days,** in this order:
   1. Make a last copy of the old database and keep it somewhere safe.
   2. Pull request D removes the old backend and database from `render.yaml`.
   3. Delete those two in the Render dashboard. Deleting them first would make Render create them again.
   4. Remove the old redirect address in Google Cloud.

   **Deleting the old database cannot be undone.** Render keeps no backup of a deleted database.

## Copy the database

Run the script on your computer. It asks for each database's **External Database URL** (Render, database page, **Connect**,
**External**) and does not show or save them. It stops if the old address is not in Oregon or the new one not in Singapore.

```bash
./scripts/copy-db-to-singapore.sh
```

It saves the old data to a file in `~/vms-move`, replaces everything in the new database, and compares the row counts of
every table. It only reads the old database.

In practice (Phase 2) small differences are normal, because live users are still working. In Phase 3 there must be none.
The dump file holds all users' data: keep it private and delete it when it is no longer needed.

## Go back

**Before users return (Phase 3, up to step 9):** nothing is lost.

1. Suspend the new backend.
2. Set the frontend's `VITE_API_BASE_URL` back to `https://vision-mapping-backend.onrender.com/api` and deploy it.
3. Resume the old backend and turn off maintenance mode.

**After users return:** new changes exist only in Singapore. Going back then means copying the database the other way, with
downtime. Fix problems in Singapore instead if possible.

## Main risks

| Risk | Protection |
|---|---|
| Saved AI key and recovery codes stop working | Copy the four secrets exactly; check in Phase 3, step 8 |
| Users get reminders twice | Mail and notifications stay off until the old backend is suspended |
| Data changes during the copy | Old backend suspended first; row counts compared |
| The wrong database is erased | The script checks the region in both addresses and asks before it starts |
| A Render sync undoes the switch | Merge pull request C straight after the checks |

## Who does what

| You | Claude |
|---|---|
| Confirm the region and database version | Prepare the pull requests |
| Copy secrets; suspend, resume and delete in Render | Check speed and health after each phase |
| Add the Google redirect address | Update the README and changelog |
| Run the copy commands and approve the switch | Help with any error, without needing your passwords |

Sources: Render documentation on [regions](https://render.com/docs/regions),
[Blueprints](https://render.com/docs/infrastructure-as-code), [backups](https://render.com/docs/postgresql-backups),
[upgrades](https://render.com/docs/postgresql-upgrading), [maintenance mode](https://render.com/docs/maintenance-mode)
and [prices](https://render.com/pricing), read on 26 Dec 2026.
