export interface GraphNode {
  id: string;
  lat: number;
  lon: number;
  name?: string;
}

export interface GraphEdge {
  target: string;
  distance: number;
  // Optional geometry for this edge as sequence of [lat, lon] coordinates
  geometry?: [number, number][];
}

export interface RoadGraph {
  nodes: Record<string, GraphNode>;
  edges: Record<string, GraphEdge[]>;
}

export interface RouteResult {
  path: string[];
  distance: number;
  coordinates: [number, number][];
  estimatedTime: number;
  segments?: { from: string; to: string; distance: number; fromName?: string; toName?: string; geometry?: [number, number][] }[];
}

export interface LocationOption {
  id: string;
  name: string;
  lat: number;
  lon: number;
}
