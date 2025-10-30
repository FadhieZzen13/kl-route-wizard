# Deploying the backend to Render (quick)

This project includes a `server/index.js` that runs a persistent Node process which loads `src/data/kl_highways.geojson` into memory. To host that backend publicly with Render:

1. If you don't have a Render account, create one: https://render.com
2. In Render, create a new Web Service and connect your GitHub repo.
   - Choose the branch you want to deploy (e.g., `dhafa` or `main`).
   - Set the Root Directory to the repository root.
   - For Environment choose `Docker`.
   - Set Dockerfile path to `server/Dockerfile` (the repository includes this file).
   - Set the Start Command to `node server/index.js`.
   - Set the PORT environment variable (e.g., `5001`) or leave default and use Render's assigned port (the app reads `process.env.PORT`).
3. Deploy. Render will build the Docker image and start the service.

Notes & tips

- The Dockerfile copies the repository and installs server dependencies so `src/data/kl_highways.geojson` is available inside the container.
- For production use, consider:
  - Adding a build step to cache a serialized graph (write `server/graph.json` after the first build) to speed restarts.
  - Secure your API with an API key or use CORS + authentication for public endpoints.
  - Moving heavy state (large graph) to a persistent VM if you need to horizontally scale (server processes with local in-memory graphs are stateful).

Alternate hosts

- Railway, Fly.io, DigitalOcean App Platform, or a simple VM on AWS/GCP/Azure will also work. Use the `server/Dockerfile` above for portability.

\*\*\* End of doc
