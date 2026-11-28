# dumbBell v0.3

Mobile-first, local-first gym tracker with a complete exercise library, interactive muscle maps, editable training plans, workout sessions, history and goal tracking.

## Run

Node.js 22.13+.

```sh
npm install
npm run dev
npm test
npm run build
```

## Features
- 876 exercises from a pinned copy of [Free Exercise DB](https://github.com/yuhonas/free-exercise-db), with instructions, 1,746 image references, category, level, equipment, force and mechanics filters.
- Clickable front/back SVG map of the 17 upstream muscle groups: exercise primary/secondary targets, planned day coverage, daily and weekly working sets.
- Eight training templates: PPL 3/6, upper/lower, full body, bro split, Arnold, 5×5-inspired and PHUL-inspired. Edit day, exercises, order, sets, rep range, duration/distance targets and rest.
- Active workout sessions, previous values, warm-up sets, optional reps in reserve (RIR), rest timer, time/distance tracking, explicit weight conventions.
- Manual and suggested strength goals, multiple qualifying sets, timed/distance goals, progress and deadline revisions.
- Per-exercise personal bests, strength/duration/distance chart, filtered history, weekly totals and volume trends.
- Equipment-aware exercise alternatives, JSON backup export.

## Data and compatibility

Data is stored in the existing `dumbbell:v2:` browser storage namespace, preserving the previous entries, goals and plan. All 21 legacy exercise IDs are retained, using mapped upstream variants without duplicating catalog records. Some mappings (e.g. general leg curl to lying leg curl, generic rear-delt fly to reverse flyes, generic bench to medium grip) are approximate; the original exercise labels remain. Historical muscle-set totals may change because the new dataset uses more granular muscle labels. Old records without sessions are grouped by date; legacy dumbbell weights keep the previous per-hand convention.

For new records, select total external load, per-hand paired dumbbells or single implement. New catalog exercises default to total unless an existing paired-dumbbell mapping defines otherwise. Warm-up sets are excluded from working-set, goal and load totals. Duration and distance are recorded separately, not treated as sets. For cardio/stretching the tracking mode is a default and can be changed. Goals and personal records compare the same exercise, tracking mode and (for reps) weight convention.

The conservative double-progression rule uses the most recent working session, rep range, prescribed sets, recorded RIR and available weight increment. It does not predict recovery or guarantee goal dates. The 5×5 and PHUL presets are inspired templates, not official programs. The SVG is a schematic 17-group map rather than medically precise anatomy. The upstream data does not distinguish individual deltoid heads or chest regions. The rest timer is in-memory and resets when leaving the Workout page or reloading; session records persist.

## Dataset licensing

See [source details](src/data/README.md) and [upstream Unlicense](src/data/UNLICENSE.txt). The JSON is bundled locally; exercise photos load from the pinned upstream revision on demand and require internet. Verify image rights before commercial distribution.

## Next steps

Backend authentication, cloud synchronization, data import, full offline/PWA support, finer anatomical regions and browser end-to-end tests. No account or server is required for this release. Clearing browser storage removes local data; export first. This repository is public but does not contain personal training records.
