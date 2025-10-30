import { RoadGraph, GraphNode, GraphEdge } from './types';

// Simple haversine distance in kilometers
function haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Convert a minimal GeoJSON FeatureCollection (LineString / MultiLineString)
 * into a RoadGraph suitable for the A* implementation.
 *
 * Note: This is a simple converter for demo / lab purposes. It
 * - creates nodes for each unique coordinate (rounded to 6 decimals)
 * - creates directed edges between consecutive coordinates with haversine distance
 */
export function convertGeoJSONToRoadGraph(geojson: any): RoadGraph {
  // OSM node id -> GraphNode
  const nodes: Record<string, GraphNode> = {};
  // OSM node id -> GraphEdge[]
  const edges: Record<string, GraphEdge[]> = {};

  // If OSM data, nodes are in geojson.elements (from Overpass JSON)
  // If GeoJSON, nodes are only in coordinates, so we synthesize ids

  // For Overpass JSON, parse nodes and ways
  if (geojson.elements) {
    // Overpass JSON format
    for (const el of geojson.elements) {
      if (el.type === 'node') {
        nodes[el.id] = {
          id: String(el.id),
          lat: el.lat,
          lon: el.lon,
          name: el.tags && el.tags.name ? el.tags.name : undefined,
        };
        edges[String(el.id)] = [];
      }
    }
    for (const el of geojson.elements) {
      if (el.type === 'way' && el.nodes && el.nodes.length > 1) {
        for (let i = 1; i < el.nodes.length; ++i) {
          const a = String(el.nodes[i - 1]);
          const b = String(el.nodes[i]);
          if (nodes[a] && nodes[b]) {
            const dist = haversine(nodes[a].lat, nodes[a].lon, nodes[b].lat, nodes[b].lon);
            // geometry as straight line between two OSM nodes
            const geom = [ [nodes[a].lat, nodes[a].lon], [nodes[b].lat, nodes[b].lon] ] as [number, number][];
            edges[a].push({ target: b, distance: parseFloat(dist.toFixed(4)), geometry: geom });
            edges[b].push({ target: a, distance: parseFloat(dist.toFixed(4)), geometry: geom.slice().reverse() });
          }
        }
      }
    }
    return { nodes, edges };
  }

  // For GeoJSON, treat each coordinate as a node, synthesize id
  // Merge nodes at identical coordinates (intersections)
  const coordToId: Record<string, string> = {};
  let nodeCount = 0;
  // Track how many times each coordinate appears (for intersection detection)
  const coordCount: Record<string, number> = {};
  // First pass: count coordinate occurrences (round to 4 decimals for more tolerant merging)
  for (const feat of geojson.features || []) {
    const geom = feat.geometry;
    if (!geom) continue;
    const coords = geom.type === 'LineString' ? geom.coordinates : geom.type === 'MultiLineString' ? [].concat(...geom.coordinates) : [];
    for (const [lon, lat] of coords) {
      const key = `${lat.toFixed(4)},${lon.toFixed(4)}`;
      coordCount[key] = (coordCount[key] || 0) + 1;
    }
  }

  function addCoordinate(lat: number, lon: number, name?: string) {
    const key = `${lat.toFixed(4)},${lon.toFixed(4)}`;
    if (!coordToId[key]) {
      const id = `n${nodeCount++}`;
      coordToId[key] = id;
      nodes[id] = { id, lat, lon, name };
      edges[id] = [];
    }
    return coordToId[key];
  }

  function processLine(coords: number[][], name?: string, oneway?: boolean) {
    // Only create nodes for endpoints and intersections
    let prevKey: string | null = null;
    let prevIndex: number | null = null;
    for (let i = 0; i < coords.length; i++) {
      const [lon, lat] = coords[i];
      const key = `${lat.toFixed(4)},${lon.toFixed(4)}`;
      // Only create node if endpoint or intersection
      if (i === 0 || i === coords.length - 1 || coordCount[key] > 1) {
        const nodeId = addCoordinate(lat, lon, name);
        if (prevKey !== null && prevIndex !== null) {
          const dist = haversine(nodes[prevKey].lat, nodes[prevKey].lon, lat, lon);
          // build geometry from the original coords between prevIndex and i (inclusive)
          const geomSlice = coords.slice(prevIndex, i + 1).map(([lonn, latt]) => [latt, lonn]) as [number, number][];
          edges[prevKey].push({ target: nodeId, distance: parseFloat(dist.toFixed(4)), geometry: geomSlice });
          if (!oneway) {
            edges[nodeId].push({ target: prevKey, distance: parseFloat(dist.toFixed(4)), geometry: geomSlice.slice().reverse() });
          }
        }
        prevKey = nodeId;
        prevIndex = i;
      }
    }
    // Fallback: connect nodes within 10 meters (0.01 km) if not already connected
    const nodeIds = coords.map(([lon, lat]) => addCoordinate(lat, lon, name));
    for (let a = 0; a < nodeIds.length; a++) {
      for (let b = a + 1; b < nodeIds.length; b++) {
        const na = nodes[nodeIds[a]];
        const nb = nodes[nodeIds[b]];
        const dist = haversine(na.lat, na.lon, nb.lat, nb.lon);
        if (dist < 0.01) {
          if (!edges[nodeIds[a]].some(e => e.target === nodeIds[b])) {
            edges[nodeIds[a]].push({ target: nodeIds[b], distance: parseFloat(dist.toFixed(4)) });
          }
          if (!oneway && !edges[nodeIds[b]].some(e => e.target === nodeIds[a])) {
            edges[nodeIds[b]].push({ target: nodeIds[a], distance: parseFloat(dist.toFixed(4)) });
          }
        }
      }
    }
  }

  if (!geojson || !geojson.type || geojson.type !== 'FeatureCollection') {
    throw new Error('Invalid GeoJSON: expected FeatureCollection');
  }

  for (const feat of geojson.features || []) {
    const geom = feat.geometry;
    const name = feat.properties && feat.properties.name ? feat.properties.name : undefined;
    const oneway = feat.properties && feat.properties.oneway === 'yes';
    if (!geom) continue;
    if (geom.type === 'LineString') {
      processLine(geom.coordinates, name, oneway);
    } else if (geom.type === 'MultiLineString') {
      for (const line of geom.coordinates) processLine(line, name, oneway);
    }
  }

  return { nodes, edges };
}

export default convertGeoJSONToRoadGraph;
