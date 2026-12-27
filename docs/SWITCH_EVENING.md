# Switch evening: Oregon to Singapore

**Done on Sunday 27 December 2026, one day earlier than the plan below.** Reasons and background: [MOVE_TO_SINGAPORE.md](MOVE_TO_SINGAPORE.md).

- **OLD** means `vision-mapping-backend` and `vision-mapping-db` (Oregon).
- **NEW** means `vision-mapping-backend-sg` and `vision-mapping-db-sg` (Singapore).
- Do the steps in order. If a step fails, stop and ask; do not skip it.
- Never send a password, a secret key or a database address in chat.

## During the day

- [ ] Users have been told.
- [ ] Nobody merges anything into `main` until the switch is finished.
- [ ] The last pull request has green checks and is **not merged**.

## 20:45 Get ready (the site still works)

- [ ] **1.** In Render, OLD and NEW backend both show **Live**, with the same latest commit.
- [ ] **2.** Export the environment of the OLD backend as a `.env` file into Downloads. Then make the small mail file:

  ```bash
  cd ~/Downloads && umask 077 && grep -E '^(MAIL_HOST|MAIL_PORT|MAIL_USERNAME|MAIL_PASSWORD|SECURITY_ALERT_EMAIL)=' vision-mapping-backend.env > sg-mail.env; cut -d= -f1 sg-mail.env
  ```

  It must list five names.

## 21:00 Stop the site

- [ ] **3.** OLD backend → **Settings** → turn on **Maintenance mode**.
- [ ] **4.** OLD backend → **Settings** → **Suspend**. Without this, its jobs would go on changing data.
- [ ] **5.** NEW backend → **Settings** → **Suspend**.

Do **not** suspend either database.

## 21:05 Copy the newest data

- [ ] **6.** Run this. Paste the OLD database address, then the NEW one, then type `COPY`:

  ```bash
  cd ~/Desktop/vmap-sys/vmap-sys && ./scripts/copy-db-to-singapore.sh
  ```

- [ ] **7.** It must say **`SUCCESS: all tables match`**. If any table differs, stop and go to [Go back](#go-back).

## 21:15 Start Singapore

- [ ] **8.** NEW backend → **Environment** → **Import from .env** → `sg-mail.env` → save.
- [ ] **9.** NEW backend → **Settings** → **Resume**. Wait for **Live**, then open
  https://vision-mapping-backend-sg.onrender.com/api/health. It must say `UP`.
- [ ] **10.** `vision-mapping-frontend` → **Environment** → set `VITE_API_BASE_URL` to exactly this, save and deploy:

  ```text
  https://vision-mapping-backend-sg.onrender.com/api
  ```

- [ ] **11.** Wait until the frontend shows **Live**.

## 21:25 Check, in a new private window

- [ ] **12.** Sign in with a password.
- [ ] **13.** Sign in with Google.
- [ ] **14.** The dashboard and one Vision Map show the right data.
- [ ] **15.** Change one task, reload the page, and see the change.
- [ ] **16.** Use **Forgot password** with your own address. The email arrives.
- [ ] **17.** As an admin, the AI settings page still has its saved key, and one AI answer works.
- [ ] **18.** Export one Excel file.

## 21:35 Decide

- [ ] **19. All good:** squash merge the last pull request now. Until it is merged, the next Render sync could point the site back
  at Oregon.
- [ ] **20.** When the checks on `main` have passed and Render has finished, open the site once more and sign in.
- [ ] **21.** Tell the users that the site is back.
- [ ] **22.** Connect the Claude connector again: `https://vision-mapping-backend-sg.onrender.com/mcp`.
- [ ] **23.** Delete the `.env` files from Downloads and empty the Trash.

**Something serious is wrong:** go back now, before users return.

## Go back

Nothing is lost if users have not returned yet.

1. NEW backend → **Suspend**.
2. `vision-mapping-frontend` → set `VITE_API_BASE_URL` to `https://vision-mapping-backend.onrender.com/api`, save and deploy.
3. OLD backend → **Resume**, then turn off **Maintenance mode**. Wait for **Live** and sign in once.
4. Do not merge the last pull request.

## Afterwards

Keep the OLD backend suspended, and keep the OLD database, until **Sunday 3 January 2027**. Do not delete them earlier: they are
the way back, and a deleted database cannot be recovered.
