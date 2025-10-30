import { useState, useEffect } from 'react';
import { MapDisplay } from '@/components/MapDisplay';
import { InputControl } from '@/components/InputControl';
import { RouteSummary } from '@/components/RouteSummary';
import { Header } from '@/components/Header';
import { RoadGraph, RouteResult, LocationOption } from '@/lib/types';
import { aStar } from '@/lib/aStarAlgorithm';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import convertGeoJSONToRoadGraph from '@/lib/osmToGraph';
import { Button } from '@/components/ui/button';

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

const Index = () => {
  const [graphData, setGraphData] = useState<RoadGraph | null>(null);
  const [graphSource, setGraphSource] = useState<'sample' | 'osm' | 'osm-highways'>('sample');
  const [startLocation, setStartLocation] = useState<LocationOption | null>(null);
  const [endLocation, setEndLocation] = useState<LocationOption | null>(null);
  const [routeResult, setRouteResult] = useState<RouteResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  // Load KL highways graph data on mount (default)
  useEffect(() => {
    // Use requestIdleCallback for smoother UI and faster load
    const loadKLHighways = async () => {
      setIsLoading(true);
      try {
        const res = await fetch('/src/data/kl_highways.geojson');
        if (!res.ok) throw new Error(`Failed to fetch KL highways geojson: ${res.status}`);
        const geo = await res.json();
        // Defer heavy conversion to idle time for better responsiveness
        (window as any).requestIdleCallback(() => {
          const converted = convertGeoJSONToRoadGraph(geo);
          setGraphData(converted);
          setGraphSource('osm-highways');
          setIsLoading(false);
        });
      } catch (err) {
        setError((err as Error).message);
        setIsLoading(false);
      }
    };
    loadKLHighways();
  }, []);

  // Helper to load OSM GeoJSON sample and convert to RoadGraph
  const loadOsmSample = async () => {
    try {
      setIsLoading(true);
      // fetch the sample geojson at runtime to avoid TS module issues
      const res = await fetch('/src/data/sample_osm_excerpt.geojson');
      if (!res.ok) throw new Error(`Failed to fetch sample geojson: ${res.status}`);
      const sampleGeo = await res.json();
      const converted = convertGeoJSONToRoadGraph(sampleGeo as any);
      // map node ids to nicer names for location selection
      // we keep node ids as keys but generate LocationOption list elsewhere
      setGraphData(converted);
      setGraphSource('osm');
      setStartLocation(null);
      setEndLocation(null);
      toast({ title: 'OSM sample loaded', description: 'Converted GeoJSON -> RoadGraph' });
    } catch (err) {
      toast({ title: 'Conversion failed', description: (err as Error).message, variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  // Helper to load real KL highways GeoJSON and convert to RoadGraph
  const loadOsmHighways = async () => {
    try {
      setIsLoading(true);
      // fetch the real KL highways geojson
      const res = await fetch('/src/data/kl_highways.geojson');
      if (!res.ok) throw new Error(`Failed to fetch KL highways geojson: ${res.status}`);
      const geo = await res.json();
      const converted = convertGeoJSONToRoadGraph(geo);
      setGraphData(converted);
      setGraphSource('osm-highways');
      setStartLocation(null);
      setEndLocation(null);
      toast({ title: 'KL highways loaded', description: 'Converted OSM highways to graph' });
    } catch (err) {
      toast({ title: 'Conversion failed', description: (err as Error).message, variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  const useSampleGraph = () => {
    setGraphData(sampleGraphData);
    setGraphSource('sample');
    setStartLocation(null);
    setEndLocation(null);
    toast({ title: 'Sample graph loaded', description: 'Using built-in demo graph' });
  };

  // Filter location options for large OSM graphs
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

  const handleFindRoute = async () => {
    if (!startLocation || !endLocation) {
      setError('Please select both start and end locations');
      toast({
        title: 'Validation Error',
        description: 'Please select both start and end locations',
        variant: 'destructive',
      });
      return;
    }

    if (startLocation.id === endLocation.id) {
      setError('Start and end locations cannot be the same');
      toast({
        title: 'Validation Error',
        description: 'Start and end locations cannot be the same',
        variant: 'destructive',
      });
      return;
    }

    if (!graphData) {
      setError('Graph data not loaded');
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      // Run route calculation instantly (no artificial delay)
      const result = aStar(startLocation.id, endLocation.id, graphData);

      if (!result) {
        throw new Error('No path found between selected locations');
      }

      const coordinates: [number, number][] = result.path.map(nodeId => {
        const node = graphData.nodes[nodeId];
        return [node.lat, node.lon];
      });

  // Use a more realistic average speed for KL city roads
  const averageSpeedKmh = 35; // realistic city driving speed
  const estimatedTimeHours = result.distance / averageSpeedKmh;
  const estimatedTimeMinutes = estimatedTimeHours * 60;

      const routeData: RouteResult = {
        path: result.path,
        distance: result.distance,
        coordinates,
        estimatedTime: estimatedTimeMinutes,
      };

      setRouteResult(routeData);
      toast({
        title: '✓ Route Calculated',
        description: `Optimal path found: ${result.distance.toFixed(2)} km in ${estimatedTimeMinutes.toFixed(0)} min`,
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to calculate route';
      setError(errorMessage);
      toast({
        title: 'Calculation Error',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (!graphData) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="relative w-16 h-16 mx-auto">
            <div className="absolute inset-0 rounded-full gradient-primary opacity-20 blur-xl animate-pulse" />
            <Loader2 className="w-16 h-16 animate-spin text-primary relative" />
          </div>
          <div>
            <p className="text-lg font-medium text-foreground">Initializing A* Engine</p>
            <p className="text-sm text-muted-foreground mt-1">Loading Kuala Lumpur road network...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container mx-auto px-4 py-6 lg:py-8">
        <div className="grid lg:grid-cols-[420px,1fr] gap-6 lg:gap-8" style={{ height: 'calc(100vh - 180px)' }}>
          {/* Left Panel - Controls and Summary */}
          <div className="space-y-6 overflow-y-auto pr-2 animate-slide-up" style={{ maxHeight: 'calc(100vh - 180px)' }}>
            <div className="gradient-card border border-border/50 rounded-2xl p-6 card-shadow">
              <div className="flex gap-3 items-center mb-4">
                <Button size="sm" variant={graphSource === 'osm-highways' ? 'secondary' : 'outline'} onClick={loadOsmHighways}>
                  Load KL Highways
                </Button>
                <div className="text-sm text-muted-foreground ml-auto">Graph: {graphSource.toUpperCase()}</div>
              </div>
              <InputControl
                locations={locationOptions}
                startLocation={startLocation}
                endLocation={endLocation}
                onStartSelect={setStartLocation}
                onEndSelect={setEndLocation}
                onFindRoute={handleFindRoute}
                isLoading={isLoading}
              />
            </div>

            {error && (
              <Alert variant="destructive" className="animate-scale-in border-destructive/50 bg-destructive/10">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="font-medium">{error}</AlertDescription>
              </Alert>
            )}

            <RouteSummary routeResult={routeResult} />
          </div>

          {/* Right Panel - Map */}
          <div className="h-full min-h-[500px] animate-slide-up" style={{ animationDelay: '0.1s' }}>
            <MapDisplay routeResult={routeResult} />
          </div>
        </div>
      </main>
    </div>
  );
};

export default Index;
