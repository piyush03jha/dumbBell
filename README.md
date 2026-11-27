# dumbBell
Mobile-first, local-first gym tracker built with React, TypeScript and Vite.

## Run
Node.js 22.13+.
```sh
npm install
npm run dev
npm test
npm run build
```

## Version 0.2
- Daily set logging, history, per-exercise records and weekly training totals.
- Six split presets with editable daily exercise selections.
- Starter exercise catalog with primary/secondary muscle mappings.
- Clickable schematic front/back muscle map with weekly direct sets.
- Strength goals with creation date, deadlines, and conservative progression hints.
- Browser storage; no authentication or cloud sync yet.

Dumbbell weights are logged per hand; bilateral volume counts both dumbbells. Other weights are total external load. Volume is a bookkeeping metric, not comparable across all machines. The muscle map describes logged activity, not recovery. Suggestions are not guarantees or medical advice.

## Roadmap
1. Licensed full exercise dataset, detailed anatomy, exercise illustrations.
2. Workout sessions, rest timer, warm-ups, RIR, plan set/rep targets.
3. Express/MongoDB backend with authentication and data isolation.
4. PWA, offline sync, export and progress charts.

No user training data is shipped. Clearing browser storage removes records.
