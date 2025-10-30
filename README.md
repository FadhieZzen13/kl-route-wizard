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

---

## Deploying to Netlify (quick)

This project is ready to deploy to Netlify as a static site. The repository includes a `netlify.toml` and a `_redirects` file in `public/` so single-page app routing will work correctly.

Steps:

1. Push your branch to GitHub (for example `dhafa-test`).
2. Go to https://app.netlify.com and create a new site → "Import from Git" → choose your repository and branch.
3. Netlify should auto-detect the Vite app. If prompted, use:

- Build command: `npm run build`
- Publish directory: `dist`

4. Deploy. Netlify will run the build and publish the `dist/` folder.

Optional: deploy from your machine using the Netlify CLI:

```powershell
npm i -g netlify-cli
netlify login
# run the one-time deploy to create a site id, or use --prod to publish directly
netlify deploy --dir=dist --prod
```

If you prefer CI-based deployment, Netlify will automatically deploy on pushes to the connected branch.

---

## Deploying to Vercel (frontend only, keep backend running)

If you host the backend separately (recommended for the in-memory graph and A\* service), deploy only the frontend to Vercel and point it at your running backend with an environment variable.

1. Ensure your backend has a stable public URL, e.g. `https://api.example.com`.
2. Update the frontend to use the `VITE_API_URL` environment variable (the app already supports this). In production Vercel will replace `import.meta.env.VITE_API_URL` with the value you set in the dashboard.
3. In the Vercel dashboard: Project → Settings → Environment Variables, add `VITE_API_URL` with value `https://api.example.com` and set it for the Production environment.
4. Commit and push to the branch Vercel watches (usually `main` or `production`). Vercel will build and atomically publish the new frontend. The backend remains running and will receive API calls at the URL you configured.

Using the Vercel CLI:

```bash
# login and then set the env var for production
npx vercel login
npx vercel env add VITE_API_URL production
# follow the prompt to enter your backend URL
```

Notes:

- Keep your backend reachable at the provided URL; if the backend is local or behind NAT you must expose it (not recommended for production).
- This pattern gives near-zero downtime: Vercel activates the new frontend only after a successful build.
