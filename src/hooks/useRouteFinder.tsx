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
      // First try server-side routing for potentially faster / centralized compute
      let result = null as any;
      try {
        // Send coordinates to the server so it can resolve to its own node ids and compute the route
        const coordsPayload = { startLat: startLocation.lat, startLon: startLocation.lon, endLat: endLocation.lat, endLon: endLocation.lon };
        console.log('useRouteFinder: requesting server route', coordsPayload);
        const API_BASE = (import.meta as any).env?.VITE_API_URL || '';
        const resp = await fetch(`${API_BASE}/api/route`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(coordsPayload),
        });
        if (resp.ok) {
          const json = await resp.json();
          // server returns { path, distance, segments }
          result = json;
        } else {
          // fallback to client-side if server says not found or error
          console.warn('Server route request failed, falling back to client A*', resp.status);
        }
      } catch (e) {
        // network error or server not running — fallback to client-side A*
        console.warn('Server route call failed, using client-side A*', e);
      }

      if (!result) {
        result = aStar(startLocation.id, endLocation.id, graphData, options);
      }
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

  const loadRouteFromPath = (path: string[]) => {
    if (!graphData) {
      setError('Graph data not loaded');
      return;
    }
    if (!path || path.length === 0) {
      setError('Invalid route');
      return;
    }

    // build detailed coordinates and total distance
    const detailedCoords: [number, number][] = [];
    let totalDistance = 0;

    const haversine = (a: [number, number], b: [number, number]) => {
      const toRad = (d: number) => (d * Math.PI) / 180;
      const R = 6371; // km
      const dLat = toRad(b[0] - a[0]);
      const dLon = toRad(b[1] - a[1]);
      const lat1 = toRad(a[0]);
      const lat2 = toRad(b[0]);
      const sinDLat = Math.sin(dLat / 2);
      const sinDLon = Math.sin(dLon / 2);
      const aa = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLon * sinDLon;
      const c = 2 * Math.atan2(Math.sqrt(aa), Math.sqrt(1 - aa));
      return R * c;
    };

    for (let i = 0; i < path.length - 1; i++) {
      const from = path[i];
      const to = path[i + 1];
      const edge = graphData.edges[from]?.find(e => e.target === to);
      if (edge && edge.geometry && edge.geometry.length > 0) {
        for (const pt of edge.geometry) {
          const last = detailedCoords[detailedCoords.length - 1];
          if (!last || last[0] !== pt[0] || last[1] !== pt[1]) {
            detailedCoords.push(pt as [number, number]);
          }
        }
        if (edge.distance) totalDistance += edge.distance;
      } else {
        const n1 = graphData.nodes[from];
        const n2 = graphData.nodes[to];
        if (n1) {
          const last = detailedCoords[detailedCoords.length - 1];
          if (!last || last[0] !== n1.lat || last[1] !== n1.lon) detailedCoords.push([n1.lat, n1.lon]);
        }
        if (n2) {
          if (detailedCoords.length === 0 || detailedCoords[detailedCoords.length - 1][0] !== n2.lat || detailedCoords[detailedCoords.length - 1][1] !== n2.lon) {
            detailedCoords.push([n2.lat, n2.lon]);
          }
          if (n1) totalDistance += haversine([n1.lat, n1.lon], [n2.lat, n2.lon]);
        }
      }
    }

    const finalCoordinates = detailedCoords.length > 0 ? detailedCoords : path.map(id => {
      const n = graphData.nodes[id];
      return n ? [n.lat, n.lon] as [number, number] : [0,0] as [number, number];
    });

    const averageSpeedKmh = 35;
    const estimatedTimeHours = totalDistance / averageSpeedKmh;
    const estimatedTimeMinutes = estimatedTimeHours * 60;

    setRouteResult({
      path,
      distance: totalDistance,
      coordinates: finalCoordinates,
      estimatedTime: estimatedTimeMinutes,
      segments: [],
    });
  };

  return { routeResult, error, isLoading, findRoute, loadRouteFromPath };
}
