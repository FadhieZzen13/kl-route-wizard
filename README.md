# Welcome to your Lovable project

## Project info

**URL**: https://lovable.dev/projects/598dbf34-8b5e-4083-9314-7baaead06ff6

## How can I edit this code?

There are several ways of editing your application.

**Use Lovable**

Simply visit the [Lovable Project](https://lovable.dev/projects/598dbf34-8b5e-4083-9314-7baaead06ff6) and start prompting.

Changes made via Lovable will be committed automatically to this repo.

**Use your preferred IDE**

If you want to work locally using your own IDE, you can clone this repo and push changes. Pushed changes will also be reflected in Lovable.

The only requirement is having Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```

## Running locally (PowerShell - Windows)

From the project root (`c:\kl-route-wizard`):

```powershell
# Install dependencies
npm install

# Run unit tests (vitest)
npm test

# Start the dev server
npm run dev
```

If you encounter peer dependency errors during `npm install`, we recommend downgrading `react-leaflet` to a v4 release (already applied in this repository) to match React 18, or alternatively run:

```powershell
# Quick workaround (less safe):
npm install --legacy-peer-deps
```

## Files added for the lab

- `src/lib/osmToGraph.ts` — minimal GeoJSON -> RoadGraph converter (demo only)
- `src/data/sample_osm_excerpt.geojson` — small LineString sample between UPM and KLCC for demo
- `src/lib/aStar.test.ts` — unit tests for the A\* algorithm (vitest)
- `docs/LLM-Interaction-Log.md` — prompt log for the presentation
- `docs/presentation.md` — 7-minute slide outline and speaker notes

## Notes

- The GeoJSON converter is intentionally simple for the lab demo. For production-quality routing you should use a full OSM parser and perform topology extraction (intersections, way tags, one-way handling, turn penalties).
- Ensure to run the tests and a local smoke test before the live demo.

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS

## How can I deploy this project?

Simply open [Lovable](https://lovable.dev/projects/598dbf34-8b5e-4083-9314-7baaead06ff6) and click on Share -> Publish.

## Can I connect a custom domain to my Lovable project?

Yes, you can!

To connect a domain, navigate to Project > Settings > Domains and click Connect Domain.

Read more here: [Setting up a custom domain](https://docs.lovable.dev/features/custom-domain#custom-domain)
