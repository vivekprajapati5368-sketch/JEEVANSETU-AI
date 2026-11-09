import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

interface MapMarker {
  id: string | number;
  lat: number;
  lng: number;
  type: 'hospital' | 'ambulance' | 'incident' | 'user';
  title: string;
  subtitle?: string;
  badge?: string;
  status?: string;
  onClick?: () => void;
}

interface LeafletMapProps {
  center?: [number, number];
  zoom?: number;
  markers?: MapMarker[];
  onLocationSelect?: (lat: number, lng: number) => void;
  interactive?: boolean;
  className?: string;
  routeCoordinates?: [number, number][];
}

export const LeafletMap: React.FC<LeafletMapProps> = ({
  center = [28.6139, 77.2090], // Delhi center default
  zoom = 12,
  markers = [],
  onLocationSelect,
  interactive = true,
  className = 'h-96 w-full',
  routeCoordinates = [],
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.Polyline | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center,
        zoom,
        zoomControl: interactive,
        dragging: interactive,
        scrollWheelZoom: interactive,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);

      markersLayerRef.current = L.layerGroup().addTo(map);

      if (onLocationSelect) {
        map.on('click', (e: L.LeafletMouseEvent) => {
          onLocationSelect(e.latlng.lat, e.latlng.lng);
        });
      }

      mapInstanceRef.current = map;
    }

    return () => {
      // Keep map alive or cleanup on unmount
    };
  }, []);

  // Update center when changed
  useEffect(() => {
    if (mapInstanceRef.current && center) {
      mapInstanceRef.current.setView(center, zoom, { animate: true });
    }
  }, [center[0], center[1], zoom]);

  // Update markers
  useEffect(() => {
    if (!mapInstanceRef.current || !markersLayerRef.current) return;

    markersLayerRef.current.clearLayers();

    markers.forEach((m) => {
      let iconHtml = '';
      if (m.type === 'incident') {
        iconHtml = `
          <div class="custom-pulse-marker flex items-center justify-center w-10 h-10 bg-emergency-600 text-white rounded-full shadow-lg border-2 border-white font-bold text-xs">
            SOS
          </div>
        `;
      } else if (m.type === 'ambulance') {
        const isBusy = m.status && m.status !== 'AVAILABLE';
        iconHtml = `
          <div class="flex items-center justify-center w-10 h-10 ${isBusy ? 'bg-amber-500' : 'bg-vital-600'} text-white rounded-full shadow-lg border-2 border-white">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>
          </div>
        `;
      } else if (m.type === 'hospital') {
        iconHtml = `
          <div class="flex items-center justify-center w-10 h-10 bg-brand-600 text-white rounded-lg shadow-lg border-2 border-white font-bold">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h14a2 2 0 012 2v14a2 2 0 01-2 2zM12 7v10m-5-5h10"/></svg>
          </div>
        `;
      } else {
        iconHtml = `
          <div class="flex items-center justify-center w-8 h-8 bg-blue-500 text-white rounded-full shadow border-2 border-white">
            <div class="w-3 h-3 bg-white rounded-full"></div>
          </div>
        `;
      }

      const customIcon = L.divIcon({
        html: iconHtml,
        className: 'custom-map-icon',
        iconSize: [40, 40],
        iconAnchor: [20, 20],
      });

      const marker = L.marker([m.lat, m.lng], { icon: customIcon });

      const popupContent = `
        <div class="p-2 min-w-[180px]">
          <div class="text-xs uppercase font-bold tracking-wider ${m.type === 'incident' ? 'text-emergency-600' : 'text-brand-600'} mb-1">${m.badge || m.type}</div>
          <h4 class="font-bold text-slate-900 text-sm leading-tight">${m.title}</h4>
          ${m.subtitle ? `<p class="text-xs text-slate-600 mt-1">${m.subtitle}</p>` : ''}
          ${m.status ? `<div class="mt-2 text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700 inline-block">${m.status}</div>` : ''}
        </div>
      `;

      marker.bindPopup(popupContent);
      if (m.onClick) {
        marker.on('click', m.onClick);
      }
      markersLayerRef.current?.addLayer(marker);
    });
  }, [markers]);

  // Update Route Polyline
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    if (routeLayerRef.current) {
      mapInstanceRef.current.removeLayer(routeLayerRef.current);
      routeLayerRef.current = null;
    }

    if (routeCoordinates && routeCoordinates.length >= 2) {
      routeLayerRef.current = L.polyline(routeCoordinates, {
        color: '#0284c7',
        weight: 5,
        opacity: 0.8,
        dashArray: '10, 8',
      }).addTo(mapInstanceRef.current);

      mapInstanceRef.current.fitBounds(routeLayerRef.current.getBounds(), { padding: [40, 40] });
    }
  }, [routeCoordinates]);

  return (
    <div className={`relative overflow-hidden rounded-xl border border-slate-200/80 shadow-subtle ${className}`}>
      <div ref={mapContainerRef} className="h-full w-full" />
    </div>
  );
};
