import React, { useState, useEffect, Suspense } from 'react';
// MapDisplay is a named export; wrap the dynamic import to provide a default export for React.lazy
// Provide an explicit component type so TypeScript recognizes the component props.
const MapDisplay = React.lazy<React.ComponentType<{ routeResult: import('@/lib/types').RouteResult | null; resizeTrigger?: number }>>(
  () => import('@/components/MapDisplay').then(mod => ({ default: (mod as any).MapDisplay }))
);
import { InputControl } from '@/components/InputControl';
import { RouteSummary } from '@/components/RouteSummary';
import { Header } from '@/components/Header';
import { LocationOption } from '@/lib/types';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';

import { useGraphLoader } from '@/hooks/useGraphLoader';
import { useRouteFinder } from '@/hooks/useRouteFinder';



const Index = () => {
  const { toast } = useToast();
  const [startLocation, setStartLocation] = useState<LocationOption | null>(null);
  const [endLocation, setEndLocation] = useState<LocationOption | null>(null);
  const {
    graphData,
    graphSource,
    isLoading: graphLoading,
    error: graphError,
    locationOptions,
    loadOsmHighways,
    loadOsmSample,
    useSampleGraph,
  } = useGraphLoader();

  const {
    routeResult,
    error: routeError,
    isLoading: routeLoading,
    findRoute,
    loadRouteFromPath,
  } = useRouteFinder(graphData);

  // Mobile: control visibility of left panel to give map full width on small screens
  // default true for desktop; auto-close on small viewports after mount
  const [leftOpen, setLeftOpen] = useState(true);
  const [leftToggleCount, setLeftToggleCount] = useState(0);

  // Simulated closures: list of node ids that are disabled
  const [disabledNodes, setDisabledNodes] = useState<string[]>([]);
  // Streets closed as a whole (by street name)
  const [closedStreets, setClosedStreets] = useState<string[]>([]);
  // Expanded groups for viewing individual nodes
  const [expandedStreets, setExpandedStreets] = useState<Record<string, boolean>>({});
  // Search query for filtering the closures list
  const [closureQuery, setClosureQuery] = useState<string>('');

  const toggleDisabledNode = (nodeId: string) => {
    setDisabledNodes(prev =>
      prev.includes(nodeId) ? prev.filter(id => id !== nodeId) : [...prev, nodeId]
    );
  };

  const toggleStreetClosed = (streetName: string, nodeIds: string[]) => {
    setClosedStreets(prev => {
      if (prev.includes(streetName)) {
        // remove street from closed list and remove its nodes from disabledNodes
        setDisabledNodes(dprev => dprev.filter(id => !nodeIds.includes(id)));
        return prev.filter(s => s !== streetName);
      } else {
        // add street and include all its node ids in disabledNodes
        setDisabledNodes(dprev => Array.from(new Set([...dprev, ...nodeIds])));
        return [...prev, streetName];
      }
    });
  };

  const toggleExpandStreet = (streetName: string) => {
    setExpandedStreets(prev => ({ ...prev, [streetName]: !prev[streetName] }));
  };

  const isLoading = graphLoading || routeLoading;
  const error = graphError || routeError;

  // (No bottom-sheet in the mobile-left layout) -- sheet state removed

  // On first render, if viewport is small, show the left info panel so the map becomes smaller and info sits on the left
  useEffect(() => {
    try {
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        setLeftOpen(true);
      }
    } catch (e) {
      // ignore in non-browser environments
    }
  }, []);

  // Parse route from URL query param ?route=... and restore it if present
  useEffect(() => {
    try {
      if (!graphData || !loadRouteFromPath) return;
      const params = new URLSearchParams(window.location.search);
      const encoded = params.get('route');
      if (!encoded) return;
      // Lazy import decode to keep module graph simple
      import('@/lib/share').then(mod => {
        const path = mod.decodeRoutePath(encoded);
        if (path && path.length > 0) {
          loadRouteFromPath(path);
        }
      }).catch(() => {});
    } catch (e) {
      // ignore
    }
  }, [graphData, loadRouteFromPath]);

  // Responsive left-column width: use 240px on very small screens (<=380px), 300px default on mobile, and let lg breakpoint use CSS-defined 420px
  const [leftColWidth, setLeftColWidth] = useState<number | null>(() => {
    if (typeof window !== 'undefined') {
      const w = window.innerWidth;
      if (w <= 380) return 240;
      if (w < 1024) return 300;
    }
    return null; // null means use the lg CSS rule
  });

  useEffect(() => {
    function onResize() {
      const w = window.innerWidth;
      if (w <= 380) setLeftColWidth(240);
      else if (w < 1024) setLeftColWidth(300);
      else setLeftColWidth(null);
    }
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Controls content (shared between desktop left panel and mobile bottom sheet)
  const controls = (
    <>
      <div className="gradient-card border border-border/50 rounded-2xl p-6 card-shadow">
        {/* Header: aligned Load button and Graph label */}
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <Button size="sm" variant={graphSource === 'osm-highways' ? 'secondary' : 'outline'} onClick={loadOsmHighways} className="flex-shrink-0">
              Load KL Highways
            </Button>
            <div className="text-sm text-muted-foreground hidden sm:block">&nbsp;</div>
          </div>

          {/* Graph label removed on user request to simplify mobile layout */}
        </div>

        <div className="pt-1">
          <InputControl
            locations={locationOptions}
            startLocation={startLocation}
            endLocation={endLocation}
            onStartSelect={setStartLocation}
            onEndSelect={setEndLocation}
            onFindRoute={() => findRoute(startLocation, endLocation, { disabledNodes: new Set(disabledNodes) })}
            isLoading={isLoading}
          />
        </div>
      </div>

      <div className="gradient-card border border-border/50 rounded-2xl p-4 card-shadow">
        <h4 className="text-sm font-medium mb-2">Simulate Road Closures</h4>
        <p className="text-xs text-muted-foreground mb-2">Close whole streets or individual nodes. A* will avoid disabled nodes.</p>
        <div className="mb-3">
          <input
            aria-label="Search closures"
            placeholder="Search street or node id..."
            value={closureQuery}
            onChange={(e) => setClosureQuery(e.target.value)}
            className="w-full px-3 py-2 rounded-md border border-border/20 bg-background text-sm placeholder:text-muted-foreground focus:outline-none"
          />
        </div>

        <div className="max-h-64 overflow-y-auto hide-scrollbar">
          {/* Group locationOptions by name */}
          {(() => {
            const groups: Record<string, { id: string; lat: number; lon: number }[]> = {};
            for (const loc of locationOptions) {
              const key = loc.name || 'Unnamed';
              groups[key] = groups[key] || [];
              groups[key].push({ id: loc.id, lat: loc.lat, lon: loc.lon });
            }
            const q = (closureQuery || '').trim().toLowerCase();
            let entries = Object.entries(groups).sort((a, b) => a[0].localeCompare(b[0]));
            if (q) {
              entries = entries.filter(([name, nodes]) => {
                if (name.toLowerCase().includes(q)) return true;
                return nodes.some(n => n.id.toLowerCase().includes(q) || `${n.lat},${n.lon}`.toLowerCase().includes(q));
              });
            }

            if (entries.length === 0) {
              return (
                <div className="text-sm text-muted-foreground p-3">No streets or nodes match "{closureQuery}"</div>
              );
            }

            return entries.map(([name, nodes]) => (
              <div key={name} className="mb-2 border-b border-border/20 pb-2">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={closedStreets.includes(name)}
                      onChange={() => toggleStreetClosed(name, nodes.map(n => n.id))}
                    />
                    <span className="font-medium">{name}</span>
                    <span className="text-xs text-muted-foreground ml-2">({nodes.length})</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <button className="text-xs text-primary underline" onClick={() => toggleExpandStreet(name)}>
                      {expandedStreets[name] ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>
                {expandedStreets[name] && (
                  <div className="mt-2 pl-6 space-y-1 text-sm text-muted-foreground">
                    {nodes.map(n => (
                      <label key={n.id} className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={disabledNodes.includes(n.id)}
                          onChange={() => toggleDisabledNode(n.id)}
                        />
                        <span>{n.id} — {n.lat.toFixed(5)}, {n.lon.toFixed(5)}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            ));
          })()}
        </div>
      </div>

      {error && (
        <Alert variant="destructive" className="animate-scale-in border-destructive/50 bg-destructive/10">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="font-medium">{error}</AlertDescription>
        </Alert>
      )}

      <RouteSummary routeResult={routeResult} />
    </>
  );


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
    // Lock viewport height and hide body scrollbar; inner panels handle scrolling
    <div className="h-screen overflow-hidden bg-background">
      <Header />
      <main className="container mx-auto px-4 py-6 lg:py-8">
  <div className="grid lg:grid-cols-[420px,1fr] gap-6 lg:gap-8" style={{ height: 'calc(100vh - 180px)', gridTemplateColumns: leftColWidth ? `${leftColWidth}px 1fr` : undefined }}>
          {/* Left Panel - Controls and Summary */}
          {/* Left panel: hide on small screens when closed */}
          <div
            className={`${leftOpen ? 'block' : 'hidden'} lg:block overflow-y-auto hide-scrollbar animate-slide-up`}
            style={{
              maxHeight: 'calc(100vh - 160px)',
              // make the left column width explicit and animatable on small screens
              width: leftColWidth ? `${leftColWidth}px` : undefined,
              transition: 'width 220ms ease',
            }}
          >
            {/* centralize spacing control here so cards have consistent gaps */}
            <div className={leftColWidth && leftColWidth <= 240 ? 'px-3 text-sm space-y-4' : 'px-6 space-y-6'}>
              {controls}
            </div>
          </div>

          {/* Right Panel - Map */}
          <div className="h-full min-h-[300px] animate-slide-up" style={{ animationDelay: '0.1s' }}>
            {/* On small screens make the map height match the left panel so both align visually */}
            <div className="w-full h-full" style={{ height: leftColWidth ? 'calc(100vh - 160px)' : undefined }}>
              <Suspense fallback={<div className="w-full h-full flex items-center justify-center">Loading map…</div>}>
                <MapDisplay routeResult={routeResult} resizeTrigger={leftToggleCount} />
              </Suspense>
            </div>

            {/* Mobile toggle floating button to open left panel (existing left panel toggle) */}
            <button
              onClick={() => { setLeftOpen(v => !v); setLeftToggleCount(c => c + 1); }}
              className={`lg:hidden fixed z-40 bottom-6 left-4 bg-card/90 border border-border/70 rounded-full p-3 shadow-lg`}
              aria-label="Toggle sidebar"
            >
              {leftOpen ? '←' : '≡'}
            </button>

            {/* No mobile bottom-sheet in this layout; controls live in the left column on small screens */}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Index;
