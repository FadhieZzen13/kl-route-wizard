import { Sun, Moon } from "lucide-react";
import { useTheme } from "next-themes";

export const Header = () => {
  const { theme = "system", setTheme } = useTheme();

  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
  };

  return (
    <header className="border-b border-border bg-card/50 backdrop-blur-xl sticky top-0 z-50">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="absolute inset-0 bg-primary/20 blur-lg rounded-full" />
            <div className="relative w-10 h-10 rounded-xl gradient-primary flex items-center justify-center overflow-hidden">
              <img
                src="/favicon.ico"
                alt="KL Route Wizard"
                className="w-6 h-6 object-contain"
              />
            </div>
          </div>
          <div className="flex-1">
            <h1 className="text-xl font-display font-bold text-foreground">
              A* Pathfinder
            </h1>
            <p className="text-xs text-muted-foreground">
              Kuala Lumpur Route Optimization
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              aria-label="Toggle theme"
              onClick={toggleTheme}
              className="inline-flex items-center justify-center rounded-md p-2 hover:bg-accent/10"
            >
              {theme === "light" ? (
                <Moon className="w-5 h-5 text-muted-foreground" />
              ) : (
                <Sun className="w-5 h-5 text-muted-foreground" />
              )}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
