import { Card } from "@/components/ui/card";
import { RouteResult } from "@/lib/types";
import { Route, Clock, Navigation, TrendingUp } from "lucide-react";

interface RouteSummaryProps {
  routeResult: RouteResult | null;
}

export const RouteSummary = ({ routeResult }: RouteSummaryProps) => {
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
        </div>
      </div>
    </Card>
  );
};
