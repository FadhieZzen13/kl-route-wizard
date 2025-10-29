import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LocationOption } from "@/lib/types";
import { MapPin, Navigation } from "lucide-react";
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
  PopoverContent,
  PopoverTrigger,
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground mb-2">
          A* Route Finder
        </h1>
        <p className="text-muted-foreground">
          Optimal pathfinding for Kuala Lumpur
        </p>
      </div>

      <div className="space-y-4">
        {/* Start Location */}
        <div className="space-y-2">
          <Label htmlFor="start-location" className="text-sm font-medium">
            Start Location
          </Label>
          <Popover open={startOpen} onOpenChange={setStartOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                role="combobox"
                aria-expanded={startOpen}
                className="w-full justify-between h-auto py-3"
              >
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-start-marker" />
                  <span className={startLocation ? "text-foreground" : "text-muted-foreground"}>
                    {startLocation ? startLocation.name : "Select start location"}
                  </span>
                </div>
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[400px] p-0" align="start">
              <Command>
                <CommandInput placeholder="Search locations..." />
                <CommandList>
                  <CommandEmpty>No location found.</CommandEmpty>
                  <CommandGroup>
                    {locations.map((location) => (
                      <CommandItem
                        key={location.id}
                        value={location.name}
                        onSelect={() => {
                          onStartSelect(location);
                          setStartOpen(false);
                        }}
                      >
                        <MapPin className="mr-2 h-4 w-4" />
                        {location.name}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        </div>

        {/* End Location */}
        <div className="space-y-2">
          <Label htmlFor="end-location" className="text-sm font-medium">
            End Location
          </Label>
          <Popover open={endOpen} onOpenChange={setEndOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                role="combobox"
                aria-expanded={endOpen}
                className="w-full justify-between h-auto py-3"
              >
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-end-marker" />
                  <span className={endLocation ? "text-foreground" : "text-muted-foreground"}>
                    {endLocation ? endLocation.name : "Select end location"}
                  </span>
                </div>
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[400px] p-0" align="start">
              <Command>
                <CommandInput placeholder="Search locations..." />
                <CommandList>
                  <CommandEmpty>No location found.</CommandEmpty>
                  <CommandGroup>
                    {locations.map((location) => (
                      <CommandItem
                        key={location.id}
                        value={location.name}
                        onSelect={() => {
                          onEndSelect(location);
                          setEndOpen(false);
                        }}
                      >
                        <MapPin className="mr-2 h-4 w-4" />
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
          className="w-full h-12 text-base font-semibold"
          size="lg"
        >
          <Navigation className="w-5 h-5 mr-2" />
          {isLoading ? "Calculating Route..." : "Find Route"}
        </Button>
      </div>
    </div>
  );
};
