import { useState, useEffect } from 'react';
import convertGeoJSONToRoadGraph from '@/lib/osmToGraph';
import type { RoadGraph, LocationOption } from '@/lib/types';

export function useGraphLoader() {
  const [graphData, setGraphData] = useState<RoadGraph | null>(null);
  const [graphSource, setGraphSource] = useState<'sample' | 'osm' | 'osm-highways'>('sample');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sample road graph data for Kuala Lumpur
  const sampleGraphData: RoadGraph = {
    nodes: {
      'kl001': { id: 'kl001', lat: 3.1390, lon: 101.6869, name: 'KLCC' },
      'kl002': { id: 'kl002', lat: 3.1478, lon: 101.6953, name: 'Petronas Twin Towers' },
      'kl003': { id: 'kl003', lat: 3.1412, lon: 101.6882, name: 'Suria KLCC' },
      'kl004': { id: 'kl004', lat: 3.1319, lon: 101.6841, name: 'Bukit Bintang' },
      'kl005': { id: 'kl005', lat: 3.1466, lon: 101.6958, name: 'Batu Caves Junction' },
      'kl006': { id: 'kl006', lat: 3.1570, lon: 101.7120, name: 'Titiwangsa' },
      'kl007': { id: 'kl007', lat: 3.1193, lon: 101.6767, name: 'KL Sentral' },
      'kl008': { id: 'kl008', lat: 3.1520, lon: 101.7010, name: 'Ampang Park' },
      'kl009': { id: 'kl009', lat: 3.1280, lon: 101.6920, name: 'Pavilion KL' },
      'kl010': { id: 'kl010', lat: 3.1540, lon: 101.7150, name: 'PWTC' },
    },
    edges: {
      'kl001': [
        { target: 'kl002', distance: 1.2 },
        { target: 'kl003', distance: 0.3 },
        { target: 'kl004', distance: 1.5 },
      ],
      'kl002': [
        { target: 'kl001', distance: 1.2 },
        { target: 'kl005', distance: 2.1 },
        { target: 'kl008', distance: 1.4 },
      ],
      'kl003': [
        { target: 'kl001', distance: 0.3 },
        { target: 'kl009', distance: 0.8 },
      ],
      'kl004': [
        { target: 'kl001', distance: 1.5 },
        { target: 'kl007', distance: 2.0 },
        { target: 'kl009', distance: 0.5 },
      ],
      'kl005': [
        { target: 'kl002', distance: 2.1 },
        { target: 'kl006', distance: 2.3 },
        { target: 'kl008', distance: 1.8 },
      ],
      'kl006': [
        { target: 'kl005', distance: 2.3 },
        { target: 'kl010', distance: 1.2 },
      ],
      'kl007': [
        { target: 'kl004', distance: 2.0 },
      ],
      'kl008': [
        { target: 'kl002', distance: 1.4 },
        { target: 'kl005', distance: 1.8 },
        { target: 'kl010', distance: 1.5 },
      ],
      'kl009': [
        { target: 'kl003', distance: 0.8 },
        { target: 'kl004', distance: 0.5 },
      ],
      'kl010': [
        { target: 'kl006', distance: 1.2 },
        { target: 'kl008', distance: 1.5 },
      ],
    },
  };

  // Helper to find largest connected component in the graph
  function getLargestComponent(graph: RoadGraph): Set<string> {
    const visited = new Set<string>();
    let largest = new Set<string>();
    for (const nodeId of Object.keys(graph.nodes)) {
      if (visited.has(nodeId)) continue;
      const component = new Set<string>();
      const stack = [nodeId];
      while (stack.length) {
        const curr = stack.pop()!;
        if (visited.has(curr)) continue;
        visited.add(curr);
        component.add(curr);
        for (const edge of graph.edges[curr] || []) {
          if (!visited.has(edge.target)) stack.push(edge.target);
        }
      }
      if (component.size > largest.size) largest = component;
    }
    return largest;
  }

  // Compute location options for dropdowns
  const largestComponent = graphData ? getLargestComponent(graphData) : new Set();
  const locationOptions: LocationOption[] = graphData
    ? Object.values(graphData.nodes)
        .filter((node) => largestComponent.has(node.id) && node.name)
        .map(node => ({
          id: node.id,
          name: node.name!,
          lat: node.lat,
          lon: node.lon,
        }))
    : [];

  // Loaders for different graph sources
  const loadOsmHighways = async () => {
    setIsLoading(true);
    try {
      // Request the server-built graph (nodes + edges) instead of fetching the raw GeoJSON
      const API_BASE = (import.meta as any).env?.VITE_API_URL || '';
      const res = await fetch(`${API_BASE}/api/graph`);
      if (!res.ok) throw new Error(`Failed to fetch graph from backend: ${res.status}`);
      const graph = await res.json();
      // The server returns { nodes, edges }
      setGraphData({ nodes: graph.nodes, edges: graph.edges });
      setGraphSource('osm-highways');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  const loadOsmSample = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/data/sample_osm_excerpt.geojson');
      if (!res.ok) throw new Error(`Failed to fetch sample geojson: ${res.status}`);
      const sampleGeo = await res.json();
      const converted = convertGeoJSONToRoadGraph(sampleGeo);
      setGraphData(converted);
      setGraphSource('osm');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  const useSampleGraph = () => {
    setGraphData(sampleGraphData);
    setGraphSource('sample');
  };

  // Load KL highways graph data on mount (default)
  useEffect(() => {
    loadOsmHighways();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    graphData,
    graphSource,
    isLoading,
    error: error || '',
    locationOptions,
    loadOsmHighways,
    loadOsmSample,
    useSampleGraph,
  };
}
