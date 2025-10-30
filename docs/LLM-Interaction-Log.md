# LLM Interaction Log — Lab Exercise 1

This file captures the prompts, the assistant responses we relied on, important bugs and how we fixed them. Keep this as the canonical log for the 7-minute presentation.

## Summary (high-level)

- Tools used: GitHub Copilot, ChatGPT (for architecture, code generation and debugging), local terminal for tests.
- Major tasks assisted by LLMs: A\* implementation, Leaflet mapping, UI components (shadcn), OSM->RoadGraph converter, test creation, dependency troubleshooting.

---

## Representative prompts and short excerpts

1. Prompt: "Implement A\* algorithm in TypeScript using Haversine heuristic and return path + total distance"

- Response: Provided a full implementation. We validated with unit tests and added path reconstruction.
- Bug found: None after review; added tests to protect against regressions.

2. Prompt: "Create a Leaflet React component to display route coordinates with custom start/end markers and polyline"

- Response: Component scaffold with map init, tile layer and custom divIcon markers. We adjusted styling and popup content.
- Fix: needed to add leaflet icon defaults to avoid missing marker assets; added mergeOptions to provide icon URLs.

3. Prompt: "How to convert a small GeoJSON extract to a graph for A\*?"

- Response: Suggested splitting LineString into node coordinates and connecting sequential points; we implemented `convertGeoJSONToRoadGraph` in `src/lib/osmToGraph.ts`.
- Note: This is a minimal converter for demo; a production converter should deduplicate intersection nodes and handle OSM-specific tags.

4. Prompt: "npm install fails with ERESOLVE: peer dependency react@^19 required by react-leaflet@5"

- Response: Options: (a) run with --legacy-peer-deps, (b) downgrade react-leaflet to v4 for React 18, or (c) upgrade React to 19 and test.
- Action: Downgraded `react-leaflet` to `^4.0.0` in `package.json` to match the project's React 18.

5. Prompt: "Write unit tests for aStar using vitest"

- Response: Test file created `src/lib/aStar.test.ts`. We added `vitest` as a devDependency and `test` script.

---

## Bugs / Issues and Fixes

- ERESOLVE on `npm install`: fixed by downgrading `react-leaflet` to `4.x`.
- Missing Vitest types at edit time: install devDependency `vitest` and run `npm install` to resolve.

---

## How to present this log in the 7-minute demo

- Show key prompts and the code snippets that resulted.
- Highlight one bug (peer deps) and how the LLM suggested multiple fixes; explain why we chose the chosen fix.
- Show unit test run output (green) as evidence of correctness.

---

Add to this document any additional prompts and results you used while developing; keep the most relevant prompts for the 7-minute talk (2-4 prompts + 1 bug fix sequence recommended).
