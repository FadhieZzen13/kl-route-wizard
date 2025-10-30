# KL Route Wizard

A local web application for finding and visualizing shortest driving routes in Kuala Lumpur using A\* on an OSM-derived road graph.

This repository contains a Vite + React + TypeScript app that demonstrates:

- Building a road graph from GeoJSON/OSM data
- A\* pathfinding on the road graph with optional simulated closures
- Turn-by-turn summary and route segment rendering
- Leaflet map visualization that follows actual road geometry
- Mobile-responsive UI optimizations for a usable phone layout

---

## Features

- Compute shortest driving route between two selected points using A\*.
- Preserve per-edge road geometry so the route polyline follows real roads.
- Simulate road closures (disable nodes or whole streets) to test rerouting.
- Turn-by-turn summary with heuristic compression of noisy short detours.
- Shareable route links (Copy Link) that rebuild the route from node ids.

---

## Quick start (local development)

Prerequisites: Node.js 18+ and npm

```powershell
# Clone
git clone <YOUR_GIT_URL>
cd <YOUR_PROJECT_NAME>

# Install dependencies
npm install

# Start dev server
npm run dev
```

Open http://localhost:5173 (Vite will show the dev URL) and follow the UI to load the sample graph and calculate routes.

If you encounter peer dependency problems on Windows, try:

```powershell
npm install --legacy-peer-deps
```

---

## Running tests

This repo includes a small unit test for the A\* implementation (vitest):

```powershell
npm test
```

---

## Project layout (high level)

- `src/` — application source
  - `main.tsx`, `App.tsx` — app bootstrap
  - `pages/Index.tsx` — main page and layout
  - `components/MapDisplay.tsx` — Leaflet map and polyline rendering
  - `components/InputControl.tsx` — start/end picker and find button
  - `components/RouteSummary.tsx` — distance/time and turn-by-turn UI (includes Copy Link)
  - `hooks/useGraphLoader.tsx` — load sample and OSM graphs
  - `hooks/useRouteFinder.tsx` — wrapper around A\* and route enrichment
  - `lib/aStarAlgorithm.ts` — A\* implementation and path reconstruction
  - `lib/osmToGraph.ts` — minimal GeoJSON/Overpass -> graph converter
  - `lib/share.ts` — small helpers to encode/decode shared route links

---

## Notes & caveats

- The GeoJSON -> graph converter in `src/lib/osmToGraph.ts` is intentionally minimal for demo purposes. For production routing you should use a complete OSM extraction pipeline.
- Exporting a map snapshot/PDF from the browser can be blocked by tile server CORS rules. "Copy Link" is implemented as the primary sharing mechanism because it is reliable and client-only.
- Average speed and travel time are estimated heuristically (default 35 km/h) — adjust in `useRouteFinder` if you need different assumptions.

---

## How sharing (Copy Link) works

When you click "Copy Link" in the route summary the app encodes the route's node id sequence into the URL as a query parameter (e.g. `?route=...`). When that URL is opened later the app reads the parameter and reconstructs the route from the saved node ids if the graph data is available.

This is a lightweight, serverless sharing mechanism. For very long routes we can later switch to a more compact encoder (polyline) or a short-link service.

---

## Contributing

If you'd like to contribute:

1. Create a branch from `main` or your working branch.
2. Make changes and run tests locally.
3. Open a PR with a clear description of the change.

If you want help adding a feature (export PDF, link-shortening, or server-side snapshot), tell me which one and I can implement a first pass.

---

## License

This project is provided "as-is" for demo and learning purposes. Add a license file if you plan to publish or share it widely.
