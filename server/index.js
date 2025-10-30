const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const rateLimit = require('express-rate-limit');
app.use(cors());
app.use(express.json());

// Simple request logging for debugging (method, url, time)
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const ms = Date.now() - start;
    console.log(`${new Date().toISOString()} ${req.ip} ${req.method} ${req.originalUrl} ${res.statusCode} ${ms}ms`);
  });
  next();
});

// rate limiting: general API limiter and a stricter limiter for heavy route computations
const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 120, // limit each IP to 120 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
});

const routeLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30, // stricter: max 30 route computations per IP per minute
  standardHeaders: true,
  legacyHeaders: false,
});

// apply general limiter to all /api routes
app.use('/api/', apiLimiter);

// Try to load a large GeoJSON from src/data first (preferred), otherwise fall back to server/graph.json
let graph = null;
const srcGeoJsonPath = path.resolve(__dirname, '..', 'src', 'data', 'kl_highways.geojson');
const fallbackGraphPath = path.join(__dirname, 'graph.json');

function haversineDistanceCoords(a, b) {
  return haversine(a[0], a[1], b[0], b[1]);
}

function buildGraphFromGeoJSON(geo) {
  const nodes = {};
  const edges = {};
  const featureIndex = {}; // map feature.id -> { nodes: Set, segments: [] }
  const coordToId = new Map();
  let idCounter = 1;

  function getNodeIdForCoord(lon, lat) {
    // use fixed precision to dedupe nearby points
    const key = `${lat.toFixed(6)}|${lon.toFixed(6)}`;
    if (coordToId.has(key)) return coordToId.get(key);
    const nid = `n${idCounter++}`;
    coordToId.set(key, nid);
    nodes[nid] = { id: nid, lat: parseFloat(lat.toFixed(6)), lon: parseFloat(lon.toFixed(6)), name: null };
    return nid;
  }

  for (const feat of geo.features || []) {
    if (!feat || !feat.geometry) continue;
    try {
      let lines = [];
      if (feat.geometry.type === 'LineString') {
        lines = [feat.geometry.coordinates];
      } else if (feat.geometry.type === 'MultiLineString') {
        lines = feat.geometry.coordinates;
      } else {
        // ignore points, polygons, etc.
        continue;
      }

      for (const coords of lines) {
        if (!Array.isArray(coords) || coords.length < 2) continue;
        // track nodes for this feature
        const fNodes = new Set();
        // create nodes for each coordinate and edges between consecutive nodes
        for (let i = 0; i < coords.length - 1; i++) {
          const p1 = coords[i];
          const p2 = coords[i + 1];
          if (!Array.isArray(p1) || !Array.isArray(p2) || p1.length < 2 || p2.length < 2) continue;
          const lon1 = p1[0];
          const lat1 = p1[1];
          const lon2 = p2[0];
          const lat2 = p2[1];
          const id1 = getNodeIdForCoord(lon1, lat1);
          const id2 = getNodeIdForCoord(lon2, lat2);
          fNodes.add(id1); fNodes.add(id2);

          const distance = haversineDistanceCoords([lat1, lon1], [lat2, lon2]);
          edges[id1] = edges[id1] || [];
          edges[id1].push({ target: id2, distance, geometry: [[lat1, lon1], [lat2, lon2]], featureId: feat.id });
          // if the way is not one-way, also add reverse edge
          const props = feat.properties || {};
          const oneway = props.oneway === 'yes' || props.oneway === 'true';
          if (!oneway) {
            edges[id2] = edges[id2] || [];
            edges[id2].push({ target: id1, distance, geometry: [[lat2, lon2], [lat1, lon1]], featureId: feat.id });
          }
        }
        // store nodes/segments for feature
        if (feat.id) {
          featureIndex[feat.id] = featureIndex[feat.id] || { nodes: new Set(), segments: [] };
          for (const nid of fNodes) featureIndex[feat.id].nodes.add(nid);
        }
      }
    } catch (err) {
      console.warn('Skipping malformed feature', feat && feat.id, err && err.message);
      continue;
    }
  }

  // attach some names to nodes if possible (use first feature's name)
  for (const feat of geo.features || []) {
    const name = (feat.properties && (feat.properties.name || feat.properties['name:en'])) || null;
    if (!name) continue;
    const geom = feat.geometry;
    if (!geom || !geom.coordinates) continue;
    let firstPoint = null;
    if (geom.type === 'LineString') {
      firstPoint = geom.coordinates && geom.coordinates[0];
    } else if (geom.type === 'MultiLineString') {
      firstPoint = geom.coordinates && geom.coordinates[0] && geom.coordinates[0][0];
    }
    if (!firstPoint || !Array.isArray(firstPoint) || firstPoint.length < 2) continue;
    const lon = firstPoint[0];
    const lat = firstPoint[1];
    const key = `${lat.toFixed(6)}|${lon.toFixed(6)}`;
    const nid = coordToId.get(key);
    if (nid && nodes[nid]) nodes[nid].name = name;
  }

  // convert featureIndex node sets to arrays and build segment lists
  for (const fid of Object.keys(featureIndex)) {
    const entry = featureIndex[fid];
    entry.nodes = Array.from(entry.nodes);
    entry.segments = [];
  }
  // enumerate edges to populate segments per feature
  for (const from of Object.keys(edges)) {
    for (const e of edges[from]) {
      if (e.featureId && featureIndex[e.featureId]) {
        featureIndex[e.featureId].segments.push({ from, to: e.target, distance: e.distance, geometry: e.geometry });
      }
    }
  }

  return { nodes, edges, featureIndex, geoRaw: geo };
}

try {
  // Prefer loading a prebuilt serialized graph for fast startup.
  if (fs.existsSync(fallbackGraphPath)) {
    graph = JSON.parse(fs.readFileSync(fallbackGraphPath, 'utf8'));
    console.log('Loaded serialized graph from', fallbackGraphPath, 'nodes=', Object.keys(graph.nodes).length);
  } else if (fs.existsSync(srcGeoJsonPath)) {
    console.log('Loading GeoJSON from', srcGeoJsonPath);
    const raw = fs.readFileSync(srcGeoJsonPath, 'utf8');
    const geo = JSON.parse(raw);
    graph = buildGraphFromGeoJSON(geo);
    console.log('Built graph from GeoJSON: nodes=', Object.keys(graph.nodes).length, 'edgesKeys=', Object.keys(graph.edges).length, 'features=', (geo.features||[]).length);
    // write serialized graph to disk to speed future restarts (atomic write)
    try {
      const tmpPath = fallbackGraphPath + '.tmp';
      fs.writeFileSync(tmpPath, JSON.stringify(graph));
      fs.renameSync(tmpPath, fallbackGraphPath);
      console.log('Wrote serialized graph to', fallbackGraphPath);
    } catch (writeErr) {
      console.warn('Failed to write serialized graph cache:', writeErr && writeErr.message);
    }
  } else {
    console.error('No graph source found (server/graph.json or src/data/kl_highways.geojson)');
    process.exit(1);
  }
} catch (e) {
  console.error('Failed to build/load graph', e && e.message);
  process.exit(1);
}

// Haversine distance (km)
function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) + Math.cos(lat1 * Math.PI/180) * Math.cos(lat2 * Math.PI/180) * Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function aStar(startId, endId, graph, options) {
  if (!graph.nodes[startId] || !graph.nodes[endId]) {
    return null;
  }
  const startNode = graph.nodes[startId];
  const endNode = graph.nodes[endId];

  const openSet = new Set([startId]);
  const closedSet = new Set();
  const nodes = {};
  nodes[startId] = { id: startId, gScore: 0, fScore: haversine(startNode.lat, startNode.lon, endNode.lat, endNode.lon), parent: null };

  while (openSet.size > 0) {
    let currentId = null;
    let lowestF = Infinity;
    openSet.forEach(id => {
      const n = nodes[id];
      if (n && n.fScore < lowestF) { lowestF = n.fScore; currentId = id; }
    });
    if (!currentId) break;
    if (currentId === endId) return reconstruct(nodes, currentId, graph);
    openSet.delete(currentId);
    closedSet.add(currentId);

    if (options && options.disabledNodes && options.disabledNodes.has(currentId)) continue;
    const neighbors = graph.edges[currentId] || [];
    for (const edge of neighbors) {
      const neighborId = edge.target;
      if (closedSet.has(neighborId)) continue;
      if (options && options.disabledNodes && options.disabledNodes.has(neighborId)) continue;
      const edgeKey = `${currentId}->${neighborId}`;
      if (options && options.disabledEdges && options.disabledEdges.has(edgeKey)) continue;
      const neighborNode = graph.nodes[neighborId];
      if (!neighborNode) continue;
      const tentativeG = nodes[currentId].gScore + edge.distance;
      if (!openSet.has(neighborId)) openSet.add(neighborId);
      else if (nodes[neighborId] && tentativeG >= nodes[neighborId].gScore) continue;
      const heuristic = haversine(neighborNode.lat, neighborNode.lon, endNode.lat, endNode.lon);
      nodes[neighborId] = { id: neighborId, gScore: tentativeG, fScore: tentativeG + heuristic, parent: currentId };
    }
  }
  return null;
}

function reconstruct(nodes, endId, graph) {
  const path = [];
  let cur = endId;
  while (cur !== null) {
    path.unshift(cur);
    cur = nodes[cur] ? nodes[cur].parent : null;
  }
  const distance = nodes[endId].gScore;
  const segments = [];
  for (let i = 0; i < path.length - 1; i++) {
    const from = path[i];
    const to = path[i+1];
    const edge = (graph.edges[from] || []).find(e => e.target === to);
    segments.push({ from, to, distance: edge ? edge.distance : 0, geometry: edge ? edge.geometry : undefined });
  }
  return { path, distance, segments };
}

app.post('/api/route', routeLimiter, (req, res) => {
  const body = req.body || {};
  let { startId, endId, startLat, startLon, endLat, endLon } = body;
  // if coordinates supplied, resolve to nearest node ids
  if ((startLat !== undefined && startLon !== undefined) && (endLat !== undefined && endLon !== undefined)) {
    const sLat = parseFloat(startLat);
    const sLon = parseFloat(startLon);
    const eLat = parseFloat(endLat);
    const eLon = parseFloat(endLon);
    if ([sLat, sLon, eLat, eLon].some(v => Number.isNaN(v))) return res.status(400).json({ error: 'Invalid coordinates' });
    const s = findNearestNode(sLat, sLon);
    const e = findNearestNode(eLat, eLon);
    if (!s || !e) return res.status(404).json({ error: 'No nodes available to resolve coordinates' });
    startId = s.id;
    endId = e.id;
  }

  if (!startId || !endId) return res.status(400).json({ error: 'startId and endId (or startLat/startLon and endLat/endLon) required' });

  try {
    const result = aStar(startId, endId, graph, {});
    if (!result) return res.status(404).json({ error: 'No path found' });
    return res.json(result);
  } catch (e) {
    console.error('aStar error', e);
    return res.status(500).json({ error: 'internal error' });
  }
});

// helper endpoint: list a small sample of nodes (id, name, lat, lon)
app.get('/api/nodes', (req, res) => {
  try {
    const limit = Math.min(100, parseInt(req.query.limit || '10', 10) || 10);
    const arr = Object.values(graph.nodes || {}).slice(0, limit).map(n => ({ id: n.id, name: n.name || null, lat: n.lat, lon: n.lon }));
    return res.json({ total: Object.keys(graph.nodes || {}).length, sample: arr });
  } catch (e) {
    console.error('nodes error', e);
    return res.status(500).json({ error: 'internal' });
  }
});

// find nearest node to a coordinate (linear scan). Returns id, name, lat, lon, distanceKm
function findNearestNode(lat, lon) {
  let best = null;
  let bestD = Infinity;
  for (const id of Object.keys(graph.nodes || {})) {
    const n = graph.nodes[id];
    if (!n) continue;
    const d = haversine(lat, lon, n.lat, n.lon);
    if (d < bestD) {
      bestD = d;
      best = n;
    }
  }
  if (!best) return null;
  return { id: best.id, name: best.name || null, lat: best.lat, lon: best.lon, distanceKm: bestD };
}

// nearest node endpoint
app.get('/api/nearest', (req, res) => {
  const lat = parseFloat(req.query.lat);
  const lon = parseFloat(req.query.lon);
  if (Number.isNaN(lat) || Number.isNaN(lon)) return res.status(400).json({ error: 'lat and lon query params required' });
  try {
    const nearest = findNearestNode(lat, lon);
    if (!nearest) return res.status(404).json({ error: 'no nodes available' });
    return res.json(nearest);
  } catch (e) {
    console.error('nearest error', e);
    return res.status(500).json({ error: 'internal' });
  }
});

// expose raw geojson (careful: large) — paginated features endpoint as well
app.get('/api/geojson', (req, res) => {
  try {
    // if ?raw=1 return full geojson, otherwise return metadata only
    const raw = req.query.raw === '1' || req.query.raw === 'true';
    if (raw) return res.json(graph.geoRaw);
    const count = (graph.geoRaw && graph.geoRaw.features && graph.geoRaw.features.length) || 0;
    return res.json({ featuresCount: count });
  } catch (e) {
    console.error('geojson error', e);
    return res.status(500).json({ error: 'internal' });
  }
});

// paginated features list (id + properties + bbox optional)
app.get('/api/features', (req, res) => {
  try {
    const limit = Math.min(1000, parseInt(req.query.limit || '100', 10) || 100);
    const offset = parseInt(req.query.offset || '0', 10) || 0;
    const features = (graph.geoRaw && graph.geoRaw.features) || [];
    const slice = features.slice(offset, offset + limit).map(f => ({ id: f.id, properties: f.properties, geometryType: f.geometry?.type }));
    return res.json({ total: features.length, offset, limit, features: slice });
  } catch (e) {
    console.error('features error', e);
    return res.status(500).json({ error: 'internal' });
  }
});

// get a single feature by its GeoJSON id (way/xxxx)
app.get('/api/features/:fid', (req, res) => {
  try {
    const fidRaw = req.params.fid;
    const features = (graph.geoRaw && graph.geoRaw.features) || [];
    const fidBase = fidRaw.replace(/^way\//, '').replace(/^relation\//, '').replace(/^node\//, '');
    const candidates = [fidRaw, `way/${fidBase}`, `relation/${fidBase}`, `node/${fidBase}`, fidBase];
    const f = features.find(x => candidates.includes(x.id));
    if (!f) return res.status(404).json({ error: 'feature not found' });
    // include generated nodes/segments if available
    const idx = graph.featureIndex && graph.featureIndex[f.id];
    const nodes = idx ? (idx.nodes || []) : [];
    const segments = idx ? (idx.segments || []) : [];
    return res.json({ feature: f, generatedNodesCount: nodes.length, generatedSegmentsCount: segments.length, generatedNodes: nodes.slice(0,50), generatedSegments: segments.slice(0,50) });
  } catch (e) {
    console.error('feature get error', e);
    return res.status(500).json({ error: 'internal' });
  }
});

// support requests like /api/features/way/4578273 or /api/features/node/12345
app.get('/api/features/:prefix/:fid', (req, res) => {
  try {
    const prefix = req.params.prefix;
    const id = req.params.fid;
    const fidRaw = `${prefix}/${id}`;
    const features = (graph.geoRaw && graph.geoRaw.features) || [];
    const fidBase = id;
    const candidates = [fidRaw, `way/${fidBase}`, `relation/${fidBase}`, `node/${fidBase}`, fidBase];
    const f = features.find(x => candidates.includes(x.id));
    if (!f) return res.status(404).json({ error: 'feature not found' });
    const idx = graph.featureIndex && graph.featureIndex[f.id];
    const nodes = idx ? (idx.nodes || []) : [];
    const segments = idx ? (idx.segments || []) : [];
    return res.json({ feature: f, generatedNodesCount: nodes.length, generatedSegmentsCount: segments.length, generatedNodes: nodes.slice(0,50), generatedSegments: segments.slice(0,50) });
  } catch (e) {
    console.error('feature get error (prefix/id)', e);
    return res.status(500).json({ error: 'internal' });
  }
});

// expose serialized graph (nodes + edges) for frontend consumption
app.get('/api/graph', (req, res) => {
  try {
    if (!graph) return res.status(500).json({ error: 'graph not available' });
    // be explicit about what we return: nodes and edges (featureIndex and geoRaw optional)
    return res.json({ nodes: graph.nodes, edges: graph.edges, featuresCount: (graph.geoRaw && graph.geoRaw.features && graph.geoRaw.features.length) || 0 });
  } catch (e) {
    console.error('graph endpoint error', e);
    return res.status(500).json({ error: 'internal' });
  }
});

const port = process.env.PORT || 5000;
app.listen(port, () => console.log('Server listening on', port));
