# Presentation Outline — 7 Minute Demo

Slide 1 — Title (15s)

- Project: LLM-Assisted A\* Pathfinding — Kuala Lumpur Route Finder
- Team, course, lab exercise

Slide 2 — Goal & Requirements (30s)

- Short statement of the objective: shortest driving route between two locations in KL using A\* and an interactive map
- Deliverables and demo checklist

Slide 3 — Architecture (45s)

- Clean modular design: UI components (InputControl, MapDisplay, RouteSummary), `aStar` algorithm module, OSM conversion utility
- Tech: Vite, React + TypeScript, Leaflet, Tailwind (shadcn-ui)

Slide 4 — LLM Workflow (60s)

- Show 3 representative prompts from our LLM Interaction Log and short excerpts of the responses
- Emphasize iterative debugging: e.g., dependency conflict and resolved approach

Slide 5 — Live Demo (120s)

- Quick local run: open app, pick start/destination, calculate route, show map + summary
- If live demo fails, play backup 2-minute recorded clip

Slide 6 — Implementation details (45s)

- A\* design: Haversine heuristic, g/f scores, path reconstruction
- Data: sample KL graph (10 nodes) + GeoJSON converter for OSM extracts (demo path included)

Slide 7 — Tests & Verification (30s)

- Show `vitest` output for unit tests (aStar happy path + no-path)

Slide 8 — Lessons, Limitations & Next steps (30s)

- Peer-dep lesson (react-leaflet vs react 18/19)
- Next steps: larger OSM graphs, routing constraints, CI and accessibility fixes

Slide 9 — Submission & Contact (10s)

- Putrablast submission reminder and team contacts

Speaker notes: keep each slide to the timing above and rehearse once. Highlight the LLM prompts and the one bug we resolved during development. Bring the LLM Interaction Log as a backup appendix (in the repo `docs/LLM-Interaction-Log.md`).
