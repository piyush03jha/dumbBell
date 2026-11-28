# dumbBell v0.6

Mobile-first gym tracker with personal accounts, MongoDB-backed training records, and an exercise catalog of 876 exercises.

## Local development

Requirements: Node.js 22.13+ and MongoDB (local or Atlas).

```sh
npm install
cp .env.example .env
# edit MONGODB_URI in .env if using Atlas
npm run dev:api
```

In a second terminal:

```sh
npm run dev
```

Open http://localhost:5173. Vite proxies /api to localhost:3001. Sign up with your email and a password (at least 10 characters). Each account has private training records.

## Production (single service)

Use a Node hosting service, e.g. Railway, and a MongoDB database. Configure:
- MONGODB_URI: database connection string (secret, never VITE_).
- MONGODB_DB: dumbbell (optional).
- NODE_ENV: production.
- APP_ORIGIN: exact public HTTPS origin, no trailing slash (e.g. https://dumbbell.example.com).
- TRUST_PROXY: 1 only behind one trusted reverse proxy.
- PORT: provided by the host.

Build: `npm install && npm run build`. Start: `npm start`. Express serves the built frontend and /api on the same origin. Health check: /api/health. No CORS configuration or cross-site cookie is required. Use HTTPS in production.

## Features
- Responsive desktop sidebar, mobile fixed bottom navigation, account menu and safe-area spacing.
- Dashboard, weekly plan, workout logger, exercise library, goals, progress and history.
- Week activity bar chart (sets, volume, minutes, distance), 12-week clickable consistency heatmap, goals donut, planned week, per-exercise line charts, muscle distribution and 17-region interactive SVG.
- 876 locally bundled exercise records; 1,746 image references load on demand from pinned upstream. Eight editable training templates, rest timer, RIR, warm-up tracking, conservative double progression, and equipment-aware alternatives.
- Signup, login, logout; salted scrypt password hashing, random hashed session tokens with seven-day expiry, HttpOnly SameSite=Lax cookies (Secure in production), origin validation, per-IP auth throttling, database user isolation and revision-checked saves.
- Account state autosaves; visible errors, retry and reload on conflicts. Unsaved changes are held in memory; export if sync fails. This is not offline synchronization.
- Legacy local data stays untouched. On a new empty account, Settings > Import older browser data explicitly copies old entries, goals and plan. Confirm the data belongs to you. Existing account data cannot be overwritten by the legacy import. Export is available.

## Tests
```sh
npm test
npm run build
```
Set TEST_MONGODB_URI to run the real Mongo integration test (uses a temporary isolated test database, dropped afterwards). GitHub Actions runs both memory and Mongo API tests. Browser end-to-end testing is separate.

## Notes and limitations
The app uses a bounded account document for training state (20,000 entries, 1,000 goals, 5,000 finished sessions, 8 MB request maximum); a larger multi-user deployment should normalize records and implement pagination and incremental synchronization. Auth throttling is process-local; use shared rate limits for multiple replicas. Email verification, password reset, MFA, account deletion and full PWA/offline support are not implemented yet. Deploy behind HTTPS and configure backups before production. The API never accepts an owner ID from the client.

Historical exercise IDs and weight conventions are preserved. Some legacy exercise IDs map to approximate upstream variants. The muscle map is schematic, not a medical assessment. Photos require internet; confirm image rights before commercial distribution. See [dataset provenance](src/data/README.md).

The 5×5 and PHUL plans are inspired templates, not official programs. Progression suggestions do not guarantee a goal date. Training volume is a bookkeeping metric, not directly comparable across machines. Ad-hoc timers reset when leaving the workout page; active session timers persist.

## v0.5 — Competitive feature upgrade
Original implementations inspired by [Hevy](https://www.hevyapp.com/features/), [Strong](https://www.strong.app/), [Liftosaur](https://github.com/astashov/liftosaur) and [wger](https://github.com/wger-project/wger). No third-party app code copied.
- Working, warm-up, drop and failure set labels; per-set, routine and session notes; editing logged entries; live personal record messages.
- Superset groups in the plan editor and automatic switching to an unfinished partner during active sessions. Rest countdown persists in account state while a session is active; ad-hoc timer remains local.
- Barbell plate calculator (bounded inventory, closest load not exceeding target); example warm-up ramp calculator.
- Strength chart selectors: maximum load, repetitions, Epley estimated 1RM (1–10 reps), best-set volume.
- Private body measurement journal with nine metrics, same-day updates, trend charts and removal.
- Up to 50 saved plan snapshots, exercise favorites and CSV exports for workouts and measurements.
- New data fields are optional on existing accounts. Standard sets remain the basis for double progression; drop/failure sets are excluded from progression readiness.

Future work: custom exercises, public workout sharing, nutrition, multi-week periodization, full offline mode/PWA, account recovery, email verification and end-to-end browser tests. No medical advice or guaranteed strength targets.

## v0.6 — Training intelligence and personal journals
- **Offline PWA**: production builds generate a versioned service worker that precaches only the app shell and bundled exercise catalog. No API responses or personal photos are cached. Settings > enable offline storage on a private device; training snapshots and pending changes are stored in localStorage, and sync retries on reconnect. The server checks the expected account and revision. Conflicts require manual reload/export; no automatic merge. Sign out online clears that account's offline copy. Offline reopen needs a previously loaded shell and explicit trusted-device opt-in; it is not a new login. Do not enable on shared devices: local data is not encrypted and browser storage quotas/eviction apply. No background sync guarantee; keep app open when reconnecting. Photos, signup and login require internet. Install support varies by browser.
- **Coach**: possible plateau and decline flags using 4–6 comparable days within 56 days; lighter-plan copy reduces sets by roughly 40%; missed workouts can be moved to an available rest day in the recurring active plan. Missed-day detection begins when the plan is changed, since historical schedules are not stored. Create 1–12 week training blocks; explicitly activate weeks, or copy a customized plan into a week. No automatic recovery score or guaranteed target progression.
- **Nutrition**: manual food/portion entries, calories and macros by meal, optional user-defined targets, seven-day calorie chart; no food database or automatic diet prescriptions.
- **Custom exercises**: up to 200 account-specific exercises, with muscle mappings, measurement mode and instructions. Available to workout, plan, history, goals and recommendations. Creation only to preserve history; editing/deletion not yet provided.
- **Private photos**: optional dated front/side/back/other photos, compare two dates and delete; 30 photos per account, JPEG compressed client-side to <=280 KB, saved in a separate Mongo collection. Authenticated owner-scoped image routes, no public sharing or offline caching. Server verifies JPEG signature and size, not full image decoding. Training JSON export excludes photos. Use HTTPS and database access controls/backups; account data/photos are not end-to-end encrypted.
- Existing records remain valid; all new training fields are optional. Browser/device testing remains necessary, including offline reopen and photo uploads. No new environment variables or dependencies.
