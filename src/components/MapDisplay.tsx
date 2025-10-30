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
  // simple numeric trigger to force map invalidateSize when layout changes (e.g., left panel hide/show)
  resizeTrigger?: number;
  // optional callbacks/markers for interactive selection on the map
  onMapClick?: (lat: number, lon: number) => void;
  startPoint?: { lat: number; lon: number } | null;
  endPoint?: { lat: number; lon: number } | null;
}

export const MapDisplay = ({ routeResult, resizeTrigger, onMapClick, startPoint, endPoint }: MapDisplayProps) => {
  const mapRef = useRef<L.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const clickHandlerRef = useRef<any>(null);
  const startMarkerRef = useRef<L.Marker | null>(null);
  const endMarkerRef = useRef<L.Marker | null>(null);

  // Initialize map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    // Create map centered on Kuala Lumpur
    const map = L.map(mapContainerRef.current, {
      center: [3.139, 101.6869],
      zoom: 12,
      zoomControl: true,
      attributionControl: false,
    });

    // Add dark mode map tiles
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap, &copy; CartoDB',
      maxZoom: 19,
    }).addTo(map);

  // Add custom zoom control. Use top-right position to avoid overlap with mobile bottom-sheet.
  L.control.zoom({ position: 'topright' }).addTo(map);

    mapRef.current = map;
    routeLayerRef.current = L.layerGroup().addTo(map);

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Map click handler: forward to parent
  useEffect(() => {
    if (!mapRef.current) return;
    // remove previous
    if (clickHandlerRef.current) {
      mapRef.current.off('click', clickHandlerRef.current);
      clickHandlerRef.current = null;
    }
    if (onMapClick) {
      const h = (e: L.LeafletMouseEvent) => onMapClick(e.latlng.lat, e.latlng.lng);
      clickHandlerRef.current = h;
      mapRef.current.on('click', h);
    }
    return () => {
      if (mapRef.current && clickHandlerRef.current) {
        mapRef.current.off('click', clickHandlerRef.current);
        clickHandlerRef.current = null;
      }
    };
  }, [onMapClick]);

  // Update route when routeResult changes
  useEffect(() => {
    if (!mapRef.current || !routeLayerRef.current) return;

    // Clear previous route
    routeLayerRef.current.clearLayers();

    if (routeResult && routeResult.coordinates.length > 0) {
      // Create pulsing start marker (red/pink)
      const startIcon = L.divIcon({
        className: 'custom-marker',
        html: `
          <div style="position: relative;">
            <div style="
              position: absolute;
              width: 40px;
              height: 40px;
              border-radius: 50%;
              background: hsl(346, 77%, 58%);
              opacity: 0.3;
              animation: pulse 2s ease-in-out infinite;
              top: 50%;
              left: 50%;
              transform: translate(-50%, -50%);
            "></div>
            <div style="
              position: relative;
              background: linear-gradient(135deg, hsl(346, 77%, 58%), hsl(346, 90%, 68%));
              width: 32px;
              height: 32px;
              border-radius: 50%;
              border: 3px solid hsl(220, 25%, 6%);
              box-shadow: 0 4px 12px rgba(244, 63, 94, 0.6), 0 0 0 4px rgba(244, 63, 94, 0.2);
              display: flex;
              align-items: center;
              justify-content: center;
            ">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3">
                <circle cx="12" cy="12" r="3"/>
              </svg>
            </div>
          </div>
          <style>
            @keyframes pulse {
              0%, 100% { transform: translate(-50%, -50%) scale(1); opacity: 0.3; }
              50% { transform: translate(-50%, -50%) scale(1.3); opacity: 0; }
            }
          </style>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const startMarker = L.marker(routeResult.coordinates[0], { icon: startIcon })
        .bindPopup('<div style="color: #000; font-weight: 600;">🚀 Start Location</div>')
        .addTo(routeLayerRef.current);

      // Create pulsing end marker (green)
      const endIcon = L.divIcon({
        className: 'custom-marker',
        html: `
          <div style="position: relative;">
            <div style="
              position: absolute;
              width: 40px;
              height: 40px;
              border-radius: 50%;
              background: hsl(142, 76%, 52%);
              opacity: 0.3;
              animation: pulse 2s ease-in-out infinite;
              top: 50%;
              left: 50%;
              transform: translate(-50%, -50%);
            "></div>
            <div style="
              position: relative;
              background: linear-gradient(135deg, hsl(142, 76%, 52%), hsl(142, 86%, 62%));
              width: 32px;
              height: 32px;
              border-radius: 50%;
              border: 3px solid hsl(220, 25%, 6%);
              box-shadow: 0 4px 12px rgba(34, 197, 94, 0.6), 0 0 0 4px rgba(34, 197, 94, 0.2);
              display: flex;
              align-items: center;
              justify-content: center;
            ">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
            </div>
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const endMarker = L.marker(
        routeResult.coordinates[routeResult.coordinates.length - 1],
        { icon: endIcon }
      )
        .bindPopup('<div style="color: #000; font-weight: 600;">🎯 Destination</div>')
        .addTo(routeLayerRef.current);

      // Create animated polyline for the route
      const polyline = L.polyline(routeResult.coordinates, {
        color: '#3b82f6',
        weight: 5,
        opacity: 0.9,
        smoothFactor: 2,
        className: 'route-line',
      }).addTo(routeLayerRef.current);

      // Add gradient effect to the route
      const polylineElement = polyline.getElement();
      if (polylineElement) {
        polylineElement.style.filter = 'drop-shadow(0 0 8px rgba(59, 130, 246, 0.8))';
      }

      // Fit map bounds to show entire route with padding
      const bounds = L.latLngBounds(routeResult.coordinates);
      mapRef.current.fitBounds(bounds, { padding: [80, 80], maxZoom: 14 });
    }
  }, [routeResult]);

  // Render start/end pin markers when props change
  useEffect(() => {
    if (!mapRef.current || !routeLayerRef.current) return;

    // Start marker
    if (startPoint) {
      if (startMarkerRef.current) startMarkerRef.current.remove();
      const sm = L.circleMarker([startPoint.lat, startPoint.lon], {
        radius: 8,
        fillColor: '#f43f5e',
        color: '#111827',
        weight: 2,
        fillOpacity: 0.9,
      }).addTo(routeLayerRef.current as any);
      startMarkerRef.current = (sm as unknown) as L.Marker;
    } else if (startMarkerRef.current) {
      startMarkerRef.current.remove();
      startMarkerRef.current = null;
    }

    // End marker
    if (endPoint) {
      if (endMarkerRef.current) endMarkerRef.current.remove();
      const em = L.circleMarker([endPoint.lat, endPoint.lon], {
        radius: 8,
        fillColor: '#16a34a',
        color: '#0f172a',
        weight: 2,
        fillOpacity: 0.9,
      }).addTo(routeLayerRef.current as any);
      endMarkerRef.current = (em as unknown) as L.Marker;
    } else if (endMarkerRef.current) {
      endMarkerRef.current.remove();
      endMarkerRef.current = null;
    }

    return () => {
      if (startMarkerRef.current) { startMarkerRef.current.remove(); startMarkerRef.current = null; }
      if (endMarkerRef.current) { endMarkerRef.current.remove(); endMarkerRef.current = null; }
    };
  }, [startPoint, endPoint]);

  // When layout changes on parent (left panel toggle), force Leaflet to recalculate size
  useEffect(() => {
    if (!mapRef.current) return;
    // small timeout to let CSS transitions finish
    const t = setTimeout(() => {
      try { mapRef.current?.invalidateSize(); } catch (e) { /* ignore */ }
    }, 120);
    return () => clearTimeout(t);
  }, [resizeTrigger]);

  return (
    <div className="relative w-full h-full group">
      <div 
        ref={mapContainerRef} 
        className="w-full h-full rounded-2xl overflow-hidden border border-border/50 card-shadow"
        style={{ minHeight: '500px' }}
      />
      {!routeResult && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="bg-card/90 backdrop-blur-sm px-6 py-4 rounded-xl border border-border/50 shadow-lg">
            <p className="text-sm text-muted-foreground text-center">
              Map ready • Select locations to visualize route
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
