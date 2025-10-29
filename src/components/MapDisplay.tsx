import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { RouteResult } from '@/lib/types';

// Fix for default marker icons in Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

interface MapDisplayProps {
  routeResult: RouteResult | null;
}

export const MapDisplay = ({ routeResult }: MapDisplayProps) => {
  const mapRef = useRef<L.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);

  // Initialize map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    // Create map centered on Kuala Lumpur
    const map = L.map(mapContainerRef.current, {
      center: [3.139, 101.6869], // Kuala Lumpur coordinates
      zoom: 12,
      zoomControl: true,
    });

    // Add OpenStreetMap tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;
    routeLayerRef.current = L.layerGroup().addTo(map);

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Update route when routeResult changes
  useEffect(() => {
    if (!mapRef.current || !routeLayerRef.current) return;

    // Clear previous route
    routeLayerRef.current.clearLayers();

    if (routeResult && routeResult.coordinates.length > 0) {
      // Create start marker (red)
      const startIcon = L.divIcon({
        className: 'custom-marker',
        html: `<div style="background-color: hsl(var(--start-marker)); width: 24px; height: 24px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });

      const startMarker = L.marker(routeResult.coordinates[0], { icon: startIcon })
        .bindPopup('<b>Start Location</b>')
        .addTo(routeLayerRef.current);

      // Create end marker (green)
      const endIcon = L.divIcon({
        className: 'custom-marker',
        html: `<div style="background-color: hsl(var(--end-marker)); width: 24px; height: 24px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });

      const endMarker = L.marker(
        routeResult.coordinates[routeResult.coordinates.length - 1],
        { icon: endIcon }
      )
        .bindPopup('<b>End Location</b>')
        .addTo(routeLayerRef.current);

      // Create polyline for the route
      const polyline = L.polyline(routeResult.coordinates, {
        color: 'hsl(var(--route-line))',
        weight: 4,
        opacity: 0.8,
        smoothFactor: 1,
      }).addTo(routeLayerRef.current);

      // Fit map bounds to show entire route
      const bounds = L.latLngBounds(routeResult.coordinates);
      mapRef.current.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [routeResult]);

  return (
    <div 
      ref={mapContainerRef} 
      className="w-full h-full rounded-lg border border-border shadow-lg"
      style={{ minHeight: '400px' }}
    />
  );
};
