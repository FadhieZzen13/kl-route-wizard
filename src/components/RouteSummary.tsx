import { Card } from "@/components/ui/card";
import { RouteResult } from "@/lib/types";
import { Route, Clock, Navigation, TrendingUp } from "lucide-react";
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { encodeRoutePath } from '@/lib/share';

interface RouteSummaryProps {
  routeResult: RouteResult | null;
}

export const RouteSummary = ({ routeResult }: RouteSummaryProps) => {
  const { toast } = useToast();
  if (!routeResult) {
    return (
      <Card className="p-8 bg-card border-border card-shadow animate-slide-up">
        <div className="text-center text-muted-foreground">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-secondary/50 flex items-center justify-center">
            <Navigation className="w-8 h-8 opacity-40" />
          </div>
          <p className="text-sm">Select locations to calculate optimal route</p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6 gradient-card border border-border/50 card-shadow animate-scale-in overflow-hidden relative">
      {/* Decorative gradient background */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl" />
      <div className="absolute bottom-0 left-0 w-32 h-32 bg-accent/5 rounded-full blur-3xl" />
      
      <div className="relative">
        <div className="flex items-center gap-2 mb-6">
          <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
            <Route className="w-4 h-4 text-primary-foreground" />
          </div>
          <h2 className="text-lg font-display font-bold text-foreground">
            Route Summary
          </h2>
        </div>
        
        <div className="space-y-3">
          <div className="group p-4 bg-secondary/50 backdrop-blur-sm rounded-xl border border-border/50 hover:border-primary/50 transition-all duration-300">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3 flex-1">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                  <Route className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1">
                  <p className="text-xs font-medium text-muted-foreground mb-1">Total Distance</p>
                  <p className="text-3xl font-display font-bold text-foreground">
                    {routeResult.distance.toFixed(2)}
                  </p>
                  <p className="text-sm text-muted-foreground mt-0.5">kilometers</p>
                </div>
              </div>
            </div>
          </div>

          <div className="group p-4 bg-secondary/50 backdrop-blur-sm rounded-xl border border-border/50 hover:border-accent/50 transition-all duration-300">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3 flex-1">
                <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center group-hover:bg-accent/20 transition-colors">
                  <Clock className="w-5 h-5 text-accent" />
                </div>
                <div className="flex-1">
                  <p className="text-xs font-medium text-muted-foreground mb-1">Estimated Time</p>
                  <p className="text-3xl font-display font-bold text-foreground">
                    {routeResult.estimatedTime.toFixed(0)}
                  </p>
                  <p className="text-sm text-muted-foreground mt-0.5">minutes</p>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-3 mt-3 border-t border-border/50">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>A* Algorithm • {routeResult.path.length} waypoints • 35 km/h avg</span>
            </div>
          </div>

          {/* Turn-by-turn directions */}
          {routeResult.segments && routeResult.segments.length > 0 && (
            <div className="mt-4">
              <h3 className="text-sm font-medium mb-2">Turn-by-turn</h3>
              {(() => {
                const segs = routeResult.segments || [];
                if (segs.length === 0) return null;

                // Build sequence of street names and accumulate per-street distance
                const names: string[] = [];
                const dists: number[] = [];

                // start with first segment's from street
                names.push((segs[0].fromName || segs[0].from).toString());
                dists.push(0);

                for (const s of segs) {
                  const toStreet = (s.toName || s.to).toString();
                  // add distance to current street bucket
                  dists[dists.length - 1] += s.distance;
                  // if next street is different, append it as new bucket (distance will start accumulating on next iterations)
                  if (toStreet !== names[names.length - 1]) {
                    names.push(toStreet);
                    dists.push(0);
                  }
                }

                // Heuristic: collapse very short intermediate visits of the form A -> B -> A where B is tiny
                const MIN_SHORT_KM = 0.05; // 50 meters
                let changed = true;
                while (changed) {
                  changed = false;
                  for (let i = 1; i + 1 < names.length; i++) {
                    if (names[i - 1] === names[i + 1] && dists[i] < MIN_SHORT_KM) {
                      // merge B into neighbors: add its distance to previous bucket and remove middle
                      dists[i - 1] += dists[i];
                      names.splice(i, 1);
                      dists.splice(i, 1);
                      changed = true;
                      break;
                    }
                  }
                }

                // If after collapsing we still only have one street, show single-line summary
                if (names.length === 1) {
                  return (
                    <div className="p-2 bg-muted/5 rounded-md text-sm text-muted-foreground">
                      <div className="font-medium text-foreground">{names[0]}</div>
                      <div className="text-xs mt-1">{dists[0].toFixed(2)} km</div>
                    </div>
                  );
                }

                // Build transitions: each entry is names[i] -> names[i+1] with distance spent on names[i]
                const rawInstructions = names.slice(0, -1).map((n, i) => ({ from: n, to: names[i + 1], distance: dists[i] }));

                // Filter out noisy same->same entries (e.g., Jalan Pudu → Jalan Pudu) by merging their distance
                const instructions: { from: string; to: string; distance: number }[] = [];
                for (const ins of rawInstructions) {
                  if (ins.from === ins.to) {
                    // merge into previous instruction if exists, otherwise accumulate (rare)
                    if (instructions.length > 0) {
                      instructions[instructions.length - 1].distance += ins.distance;
                    } else {
                      instructions.push(ins);
                    }
                  } else {
                    instructions.push(ins);
                  }
                }

                return (
                  <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
                    {instructions.map((ins, idx) => (
                      <li key={`${ins.from}-${ins.to}-${idx}`} className="p-2 bg-muted/5 rounded-md">
                        <div className="font-medium text-foreground">
                          {ins.from} → {ins.to}
                        </div>
                        <div className="text-xs text-muted-foreground">{ins.distance.toFixed(2)} km</div>
                      </li>
                    ))}
                  </ol>
                );
              })()}

              <div className="mt-3 flex gap-2">
                <Button
                  size="sm"
                  onClick={async () => {
                    const encoded = encodeRoutePath(routeResult.path);
                    const url = `${window.location.origin}${window.location.pathname}?route=${encoded}`;

                    const copyFallback = (text: string) => {
                      return new Promise<boolean>((resolve) => {
                        try {
                          const ta = document.createElement('textarea');
                          ta.value = text;
                          // prevent scrolling to bottom
                          ta.style.position = 'fixed';
                          ta.style.left = '-9999px';
                          document.body.appendChild(ta);
                          ta.select();
                          const ok = document.execCommand('copy');
                          document.body.removeChild(ta);
                          resolve(!!ok);
                        } catch (err) {
                          resolve(false);
                        }
                      });
                    };

                    try {
                      let ok = false;
                      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                        try {
                          await navigator.clipboard.writeText(url);
                          ok = true;
                        } catch (e) {
                          // fall through to fallback
                          ok = await copyFallback(url);
                        }
                      } else {
                        ok = await copyFallback(url);
                      }

                      if (ok) {
                        toast({ title: 'Link copied', description: 'Route link copied to clipboard' });
                      } else {
                        toast({ title: 'Copy failed', description: 'Could not copy link to clipboard' });
                      }
                    } catch (err) {
                      toast({ title: 'Copy failed', description: 'Could not copy link to clipboard' });
                    }
                  }}
                >
                  Copy Link
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
};
