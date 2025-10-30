import { RoadGraph } from './types';

interface AStarNode {
  id: string;
  gScore: number;
  fScore: number;
  parent: string | null;
}

export interface RouteSegment {
  from: string;
  to: string;
  distance: number;
  geometry?: [number, number][];
}

// Haversine formula to calculate distance between two coordinates
function haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function aStar(
  startId: string,
  endId: string,
  graph: RoadGraph,
  options?: { disabledNodes?: Set<string>; disabledEdges?: Set<string> }
): { path: string[]; distance: number; segments: RouteSegment[] } | null {
  
  if (!graph.nodes[startId] || !graph.nodes[endId]) {
    throw new Error('Invalid start or end node');
  }

  const startNode = graph.nodes[startId];
  const endNode = graph.nodes[endId];

  // Initialize data structures
  const openSet = new Set<string>([startId]);
  const closedSet = new Set<string>();
  
  const nodes: Record<string, AStarNode> = {
    [startId]: {
      id: startId,
      gScore: 0,
      fScore: haversine(startNode.lat, startNode.lon, endNode.lat, endNode.lon),
      parent: null
    }
  };

  while (openSet.size > 0) {
    // Find node in openSet with lowest fScore
    let currentId: string | null = null;
    let lowestFScore = Infinity;
    
    openSet.forEach(id => {
      if (nodes[id].fScore < lowestFScore) {
        lowestFScore = nodes[id].fScore;
        currentId = id;
      }
    });

    if (!currentId) break;

    // Check if we reached the goal
    if (currentId === endId) {
      return reconstructPathWithSegments(nodes, currentId, graph);
    }

    openSet.delete(currentId);
    closedSet.add(currentId);

    const currentNode = graph.nodes[currentId];
  // Skip processing if current node is disabled
  if (options?.disabledNodes?.has(currentId)) continue;

  const neighbors = graph.edges[currentId] || [];

    // Process each neighbor
    for (const edge of neighbors) {
      const neighborId = edge.target;
      
  if (closedSet.has(neighborId)) continue;
  // Skip neighbor if disabled
  if (options?.disabledNodes?.has(neighborId)) continue;
  // Skip edge if disabled (use "from->to" key)
  const edgeKey = `${currentId}->${neighborId}`;
  if (options?.disabledEdges?.has(edgeKey)) continue;
      
      const neighborNode = graph.nodes[neighborId];
      if (!neighborNode) continue;

      const tentativeGScore = nodes[currentId].gScore + edge.distance;

      if (!openSet.has(neighborId)) {
        openSet.add(neighborId);
      } else if (nodes[neighborId] && tentativeGScore >= nodes[neighborId].gScore) {
        continue;
      }

      // This path is the best so far
      const heuristic = haversine(
        neighborNode.lat,
        neighborNode.lon,
        endNode.lat,
        endNode.lon
      );

      nodes[neighborId] = {
        id: neighborId,
        gScore: tentativeGScore,
        fScore: tentativeGScore + heuristic,
        parent: currentId
      };
    }
  }

  return null; // No path found
}

function reconstructPathWithSegments(
  nodes: Record<string, AStarNode>,
  endId: string,
  graph: RoadGraph
): { path: string[]; distance: number; segments: RouteSegment[] } {
  const path: string[] = [];
  let currentId: string | null = endId;
  while (currentId !== null) {
    path.unshift(currentId);
    currentId = nodes[currentId].parent;
  }
  const distance = nodes[endId].gScore;
  // Build segments for turn-by-turn details
  const segments: { from: string; to: string; distance: number; geometry?: [number, number][] }[] = [];
  for (let i = 0; i < path.length - 1; i++) {
    const from = path[i];
    const to = path[i + 1];
    // Find edge distance
    const edge = graph.edges[from]?.find(e => e.target === to);
    segments.push({ from, to, distance: edge ? edge.distance : 0, geometry: edge?.geometry });
  }
  return { path, distance, segments };
}
