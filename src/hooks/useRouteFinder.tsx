import { useState } from 'react';
import { aStar } from '@/lib/aStarAlgorithm';
import { RoadGraph, LocationOption, RouteResult } from '@/lib/types';

export function useRouteFinder(graphData: RoadGraph | null) {
  const [routeResult, setRouteResult] = useState<RouteResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const findRoute = async (
    startLocation: LocationOption | null,
    endLocation: LocationOption | null,
    options?: { disabledNodes?: Set<string>; disabledEdges?: Set<string> }
  ) => {
    if (!startLocation || !endLocation) {
      setError('Please select both start and end locations');
      setRouteResult(null);
      return;
    }
    if (startLocation.id === endLocation.id) {
      setError('Start and end locations cannot be the same');
      setRouteResult(null);
      return;
    }
    if (!graphData) {
      setError('Graph data not loaded');
      setRouteResult(null);
      return;
    }
    try {
      setIsLoading(true);
      setError(null);
  const result = aStar(startLocation.id, endLocation.id, graphData, options);
      if (!result) {
        throw new Error('No path found between selected locations');
      }
      const coordinates: [number, number][] = result.path.map(nodeId => {
        const node = graphData.nodes[nodeId];
        return [node.lat, node.lon];
      });
      // Improve route polyline: if edges carry geometry, stitch those geometries together
      const detailedCoords: [number, number][] = [];
      for (let i = 0; i < result.path.length - 1; i++) {
        const from = result.path[i];
        const to = result.path[i + 1];
        const edge = graphData.edges[from]?.find(e => e.target === to);
        if (edge && edge.geometry && edge.geometry.length > 0) {
          // append geometry, avoiding duplicate point when joining
          for (const pt of edge.geometry) {
            const last = detailedCoords[detailedCoords.length - 1];
            if (!last || last[0] !== pt[0] || last[1] !== pt[1]) {
              detailedCoords.push(pt as [number, number]);
            }
          }
        } else {
          // fallback to node lat/lon
          const n = graphData.nodes[from];
          const last = detailedCoords[detailedCoords.length - 1];
          if (!last || last[0] !== n.lat || last[1] !== n.lon) detailedCoords.push([n.lat, n.lon]);
          const n2 = graphData.nodes[to];
          if (n2 && (detailedCoords.length === 0 || detailedCoords[detailedCoords.length - 1][0] !== n2.lat || detailedCoords[detailedCoords.length - 1][1] !== n2.lon)) {
            detailedCoords.push([n2.lat, n2.lon]);
          }
        }
      }
      // if no detailed coords were built, keep node coords
      const finalCoordinates = detailedCoords.length > 0 ? detailedCoords : coordinates;
      const averageSpeedKmh = 35;
      const estimatedTimeHours = result.distance / averageSpeedKmh;
      const estimatedTimeMinutes = estimatedTimeHours * 60;
      // Enrich segments with node names if available
      const segmentsWithNames = result.segments.map(s => {
        const fromNode = graphData.nodes[s.from];
        const toNode = graphData.nodes[s.to];
        return {
          ...s,
          fromName: fromNode?.name,
          toName: toNode?.name,
        };
      });

      setRouteResult({
        path: result.path,
        distance: result.distance,
        coordinates: finalCoordinates,
        estimatedTime: estimatedTimeMinutes,
        segments: segmentsWithNames.map(s => ({ ...s, geometry: s.geometry })),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to calculate route');
      setRouteResult(null);
    } finally {
      setIsLoading(false);
    }
  };

  return { routeResult, error, isLoading, findRoute };
}
