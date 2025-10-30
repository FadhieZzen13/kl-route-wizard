import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { LocationOption } from "@/lib/types";
import { MapPin, Navigation, Sparkles } from "lucide-react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";

interface InputControlProps {
  locations: LocationOption[];
  startLocation: LocationOption | null;
  endLocation: LocationOption | null;
  onStartSelect: (location: LocationOption) => void;
  onEndSelect: (location: LocationOption) => void;
  onFindRoute: () => void;
  isLoading: boolean;
}

export const InputControl = ({
  locations,
  startLocation,
  endLocation,
  onStartSelect,
  onEndSelect,
  onFindRoute,
  isLoading,
}: InputControlProps) => {
  const [startOpen, setStartOpen] = useState(false);
  const [endOpen, setEndOpen] = useState(false);

  // Filter out duplicate location names for dropdowns
  const uniqueLocations = Array.from(
    locations.reduce((map, loc) => {
      if (!map.has(loc.name)) map.set(loc.name, loc);
      return map;
    }, new Map<string, LocationOption>()).values()
  );

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles className="w-5 h-5 text-primary" />
          <h2 className="text-2xl font-display font-bold text-foreground">
            Plan Your Route
          </h2>
        </div>
        <p className="text-sm text-muted-foreground">
          Select start and destination points to calculate the optimal path
        </p>
      </div>

      <div className="space-y-4">
        {/* Start Location */}
        <div className="space-y-2">
          <Label htmlFor="start-location" className="text-sm font-medium text-foreground flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-start-marker" />
            Start Location
          </Label>
          <Popover open={startOpen} onOpenChange={setStartOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                role="combobox"
                aria-expanded={startOpen}
                className="w-full justify-between h-auto py-4 px-4 bg-secondary/50 border-border/50 hover:bg-secondary hover:border-primary/50 transition-all duration-300"
              >
                <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-start-marker/10 flex items-center justify-center flex-shrink-0">
                      <MapPin className="w-4 h-4 text-start-marker" />
                    </div>
                    <span className={(startLocation ? "text-foreground font-medium" : "text-muted-foreground") + " truncate"}>
                      {startLocation ? startLocation.name : "Choose starting point"}
                    </span>
                  </div>
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0 bg-card border-border" align="start">
              <Command className="bg-transparent">
                <CommandInput placeholder="Search locations..." className="border-none" />
                <CommandList>
                  <CommandEmpty>No location found.</CommandEmpty>
                  <CommandGroup>
                    {uniqueLocations.map((location) => (
                      <CommandItem
                        key={location.id}
                        value={location.name}
                        onSelect={() => {
                          onStartSelect(location);
                          setStartOpen(false);
                        }}
                        className="hover:bg-secondary cursor-pointer"
                      >
                        <MapPin className="mr-2 h-4 w-4 text-start-marker" />
                        {location.name}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        </div>

        {/* Connecting line visual */}
        {startLocation && (
          <div className="flex justify-center py-2 animate-slide-up">
            <div className="w-px h-8 bg-gradient-to-b from-start-marker via-primary to-end-marker opacity-50" />
          </div>
        )}

        {/* End Location */}
        <div className="space-y-2">
          <Label htmlFor="end-location" className="text-sm font-medium text-foreground flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-end-marker" />
            Destination
          </Label>
          <Popover open={endOpen} onOpenChange={setEndOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                role="combobox"
                aria-expanded={endOpen}
                className="w-full justify-between h-auto py-4 px-4 bg-secondary/50 border-border/50 hover:bg-secondary hover:border-accent/50 transition-all duration-300"
              >
                <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-end-marker/10 flex items-center justify-center flex-shrink-0">
                      <MapPin className="w-4 h-4 text-end-marker" />
                    </div>
                    <span className={(endLocation ? "text-foreground font-medium" : "text-muted-foreground") + " truncate"}>
                      {endLocation ? endLocation.name : "Choose destination"}
                    </span>
                  </div>
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0 bg-card border-border" align="start">
              <Command className="bg-transparent">
                <CommandInput placeholder="Search locations..." className="border-none" />
                <CommandList>
                  <CommandEmpty>No location found.</CommandEmpty>
                  <CommandGroup>
                    {uniqueLocations.map((location) => (
                      <CommandItem
                        key={location.id}
                        value={location.name}
                        onSelect={() => {
                          onEndSelect(location);
                          setEndOpen(false);
                        }}
                        className="hover:bg-secondary cursor-pointer"
                      >
                        <MapPin className="mr-2 h-4 w-4 text-end-marker" />
                        {location.name}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        </div>

        <Button
          onClick={onFindRoute}
          disabled={!startLocation || !endLocation || isLoading}
          className="w-full h-14 text-base font-semibold gradient-primary hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed glow-effect mt-6 relative overflow-hidden group"
          size="lg"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-700" />
          <Navigation className="w-5 h-5 mr-2 relative z-10" />
          <span className="relative z-10">
            {isLoading ? "Calculating..." : "Find Optimal Route"}
          </span>
        </Button>
      </div>
    </div>
  );
};