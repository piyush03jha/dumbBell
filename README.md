# dumbBell v0.4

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

The 5×5 and PHUL plans are inspired templates, not official programs. Progression suggestions do not guarantee a goal date. Training volume is a bookkeeping metric, not directly comparable across machines. Timer resets when leaving the workout page.
