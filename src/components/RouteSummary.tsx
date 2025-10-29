import { Card } from "@/components/ui/card";
import { RouteResult } from "@/lib/types";
import { Route, Clock, Navigation } from "lucide-react";

interface RouteSummaryProps {
  routeResult: RouteResult | null;
}

export const RouteSummary = ({ routeResult }: RouteSummaryProps) => {
  if (!routeResult) {
    return (
      <Card className="p-6 bg-card border-border">
        <div className="text-center text-muted-foreground">
          <Navigation className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>Select start and end locations to calculate route</p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6 bg-card border-border shadow-lg">
      <h2 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2">
        <Route className="w-5 h-5 text-accent" />
        Route Summary
      </h2>
      
      <div className="space-y-4">
        <div className="flex items-center justify-between p-4 bg-secondary rounded-lg">
          <div className="flex items-center gap-3">
            <Route className="w-6 h-6 text-primary" />
            <div>
              <p className="text-sm text-muted-foreground">Total Distance</p>
              <p className="text-2xl font-bold text-foreground">
                {routeResult.distance.toFixed(2)} <span className="text-lg">km</span>
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between p-4 bg-secondary rounded-lg">
          <div className="flex items-center gap-3">
            <Clock className="w-6 h-6 text-primary" />
            <div>
              <p className="text-sm text-muted-foreground">Estimated Time</p>
              <p className="text-2xl font-bold text-foreground">
                {routeResult.estimatedTime.toFixed(0)} <span className="text-lg">min</span>
              </p>
            </div>
          </div>
        </div>

        <div className="pt-2 border-t border-border">
          <p className="text-xs text-muted-foreground">
            Route calculated using A* pathfinding algorithm
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {routeResult.path.length} nodes • Average speed: 60 km/h
          </p>
        </div>
      </div>
    </Card>
  );
};
