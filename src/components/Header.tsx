import { Navigation2 } from "lucide-react";

export const Header = () => {
  return (
    <header className="border-b border-border bg-card/50 backdrop-blur-xl sticky top-0 z-50">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="absolute inset-0 bg-primary/20 blur-lg rounded-full" />
            <div className="relative w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
              <Navigation2 className="w-5 h-5 text-primary-foreground" />
            </div>
          </div>
          <div>
            <h1 className="text-xl font-display font-bold text-foreground">
              A* Pathfinder
            </h1>
            <p className="text-xs text-muted-foreground">
              Kuala Lumpur Route Optimization
            </p>
          </div>
        </div>
      </div>
    </header>
  );
};
