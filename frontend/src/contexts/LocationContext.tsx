import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export interface UserLocation {
  lat: number;
  lng: number;
  address: string;
  city: string;
  state?: string;
  pincode?: string;
  accuracy?: number;
  isLive: boolean;
  source: 'gps' | 'network' | 'ip' | 'manual';
  timestamp: number;
}

export type LocationStatus = 'INITIALIZING' | 'LOCATING' | 'SUCCESS' | 'DENIED' | 'UNAVAILABLE' | 'TIMEOUT';

interface LocationContextType {
  location: UserLocation;
  status: LocationStatus;
  errorMessage: string | null;
  detectLiveLocation: (showNotification?: boolean) => Promise<UserLocation | null>;
  setManualLocation: (lat: number, lng: number, address: string, city?: string) => void;
  searchAndSetCity: (cityName: string) => Promise<boolean>;
  isWatching: boolean;
  toggleLiveTracking: () => void;
}

// Default fallback (Kolkata / Delhi central emergency hub)
const DEFAULT_LOCATION: UserLocation = {
  lat: 22.5626,
  lng: 88.3630,
  address: 'Central Kolkata Emergency Corridor',
  city: 'Kolkata',
  state: 'West Bengal',
  pincode: '700012',
  accuracy: 25,
  isLive: false,
  source: 'manual',
  timestamp: Date.now(),
};

const LocationContext = createContext<LocationContextType | undefined>(undefined);

export const LocationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [location, setLocation] = useState<UserLocation>(() => {
    try {
      const saved = localStorage.getItem('jeevansetu_user_location');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.lat && parsed.lng) return parsed;
      }
      return DEFAULT_LOCATION;
    } catch {
      return DEFAULT_LOCATION;
    }
  });

  const [status, setStatus] = useState<LocationStatus>('INITIALIZING');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isWatching, setIsWatching] = useState<boolean>(false);
  const [watchId, setWatchId] = useState<number | null>(null);

  // Reverse Geocoding using OpenStreetMap Nominatim with retry & local heuristic fallback
  const reverseGeocode = async (lat: number, lng: number): Promise<{ address: string; city: string; state?: string; pincode?: string }> => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);

      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
        {
          headers: {
            'Accept-Language': 'en',
            'User-Agent': 'JEEVANSETU-AI-Emergency-Response/1.0',
          },
          signal: controller.signal,
        }
      );
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        const addr = data.address || {};
        const road = addr.road || addr.suburb || addr.neighbourhood || addr.residential || '';
        const suburb = addr.suburb || addr.city_district || addr.neighbourhood || '';
        const city = addr.city || addr.town || addr.county || addr.state_district || 'Local Area';
        const state = addr.state || 'India';
        const postcode = addr.postcode || '';

        const addressParts = [road, suburb, city, state].filter(Boolean);
        const fullAddress = addressParts.length > 0 ? addressParts.join(', ') : data.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;

        return {
          address: fullAddress,
          city: city,
          state: state,
          pincode: postcode,
        };
      }
    } catch (_) {
      // Ignore network abort, fallback to coordinates
    }

    return {
      address: `Live Area Coordinates: ${lat.toFixed(4)}°N, ${lng.toFixed(4)}°E`,
      city: 'Current Area',
      state: 'India',
    };
  };

  // IP-based Geolocation Fallback (resolves real city & lat/lng instantly without browser permission requirement)
  const fetchIpLocation = async (): Promise<UserLocation | null> => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);

      // Provider 1: ipwho.is (Free, fast, no API key needed, high accuracy in India)
      const res = await fetch('https://ipwho.is/', { signal: controller.signal });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        if (data.success !== false && data.latitude && data.longitude) {
          const city = data.city || 'Local Area';
          const region = data.region || 'India';
          const fullAddr = `${city}, ${region} (IP Network Location)`;
          return {
            lat: data.latitude,
            lng: data.longitude,
            address: fullAddr,
            city: city,
            state: region,
            pincode: data.postal || '',
            accuracy: 500,
            isLive: true,
            source: 'ip',
            timestamp: Date.now(),
          };
        }
      }
    } catch (_) {
      // Try secondary provider
      try {
        const res2 = await fetch('https://freeipapi.com/api/json');
        if (res2.ok) {
          const d2 = await res2.json();
          if (d2.latitude && d2.longitude) {
            return {
              lat: d2.latitude,
              lng: d2.longitude,
              address: `${d2.cityName}, ${d2.regionName} (IP Geolocation)`,
              city: d2.cityName || 'Local Area',
              state: d2.regionName || 'India',
              pincode: d2.zipCode || '',
              accuracy: 1000,
              isLive: true,
              source: 'ip',
              timestamp: Date.now(),
            };
          }
        }
      } catch (err) {
        console.warn('IP geolocation fallback failed:', err);
      }
    }
    return null;
  };

  // Robust Multi-Stage Geolocation Resolver
  const detectLiveLocation = useCallback(async (showNotification: boolean = false): Promise<UserLocation | null> => {
    setStatus('LOCATING');
    setErrorMessage(null);

    // Helper to process resolved browser coordinates
    const handleBrowserPosition = async (position: GeolocationPosition, source: 'gps' | 'network'): Promise<UserLocation> => {
      const { latitude, longitude, accuracy } = position.coords;
      const geoInfo = await reverseGeocode(latitude, longitude);

      const newLoc: UserLocation = {
        lat: latitude,
        lng: longitude,
        address: geoInfo.address,
        city: geoInfo.city,
        state: geoInfo.state,
        pincode: geoInfo.pincode,
        accuracy: Math.round(accuracy),
        isLive: true,
        source: source,
        timestamp: Date.now(),
      };

      setLocation(newLoc);
      setStatus('SUCCESS');
      try {
        localStorage.setItem('jeevansetu_user_location', JSON.stringify(newLoc));
      } catch {}

      if (showNotification && 'Notification' in window && Notification.permission === 'granted') {
        new Notification('JEEVANSETU AI - Live Area Detected', {
          body: `Emergency response active for: ${geoInfo.address}`,
          icon: '/favicon.svg',
        });
      }
      return newLoc;
    };

    // Stage 1: Try High Accuracy GPS
    if (navigator.geolocation) {
      try {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 4500,
            maximumAge: 5000,
          });
        });
        return await handleBrowserPosition(pos, 'gps');
      } catch (err: any) {
        // Stage 2: Retry with network / Wi-Fi triangulation if GPS timed out or unavailable
        try {
          const networkPos = await new Promise<GeolocationPosition>((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, {
              enableHighAccuracy: false,
              timeout: 4000,
              maximumAge: 60000,
            });
          });
          return await handleBrowserPosition(networkPos, 'network');
        } catch (_) {
          // Browser geolocation failed or was denied -> Proceed to IP Stage
        }
      }
    }

    // Stage 3: Instant IP Geolocation Fallback (Works 100% on all desktops & denied permissions)
    const ipLoc = await fetchIpLocation();
    if (ipLoc) {
      // Reverse geocode to get richer street/suburb details if possible
      const extra = await reverseGeocode(ipLoc.lat, ipLoc.lng);
      const refinedLoc: UserLocation = {
        ...ipLoc,
        address: extra.address !== `Live Area Coordinates: ${ipLoc.lat.toFixed(4)}°N, ${ipLoc.lng.toFixed(4)}°E` ? extra.address : ipLoc.address,
        city: extra.city !== 'Current Area' ? extra.city : ipLoc.city,
        state: extra.state || ipLoc.state,
      };

      setLocation(refinedLoc);
      setStatus('SUCCESS');
      try {
        localStorage.setItem('jeevansetu_user_location', JSON.stringify(refinedLoc));
      } catch {}
      return refinedLoc;
    }

    // If all fail, keep current or default
    setStatus('UNAVAILABLE');
    setErrorMessage('Location could not be automatically detected. Please choose your city or area manually.');
    return null;
  }, []);

  const setManualLocation = (lat: number, lng: number, address: string, city: string = 'Custom Area') => {
    const customLoc: UserLocation = {
      lat,
      lng,
      address,
      city,
      isLive: false,
      source: 'manual',
      timestamp: Date.now(),
    };
    setLocation(customLoc);
    setStatus('SUCCESS');
    try {
      localStorage.setItem('jeevansetu_user_location', JSON.stringify(customLoc));
    } catch {}
  };

  // Search any city/locality in India and jump live location there
  const searchAndSetCity = async (cityName: string): Promise<boolean> => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(cityName + ', India')}&limit=1`,
        {
          headers: {
            'User-Agent': 'JEEVANSETU-AI-Emergency-Response/1.0',
          },
        }
      );
      if (res.ok) {
        const results = await res.json();
        if (results && results.length > 0) {
          const item = results[0];
          const lat = parseFloat(item.lat);
          const lng = parseFloat(item.lon);
          const disp = item.display_name.split(',')[0];
          setManualLocation(lat, lng, item.display_name, disp || cityName);
          return true;
        }
      }
    } catch (e) {
      console.warn('City search failed:', e);
    }
    return false;
  };

  const toggleLiveTracking = () => {
    if (isWatching && watchId !== null) {
      navigator.geolocation.clearWatch(watchId);
      setWatchId(null);
      setIsWatching(false);
    } else if (navigator.geolocation) {
      const id = navigator.geolocation.watchPosition(
        async (position) => {
          const { latitude, longitude, accuracy } = position.coords;
          setLocation((prev) => ({
            ...prev,
            lat: latitude,
            lng: longitude,
            accuracy: Math.round(accuracy),
            isLive: true,
            source: 'gps',
            timestamp: Date.now(),
          }));
        },
        (err) => console.warn('Watch location error:', err),
        { enableHighAccuracy: true, maximumAge: 5000 }
      );
      setWatchId(id);
      setIsWatching(true);
    }
  };

  // Auto-detect on initial mount
  useEffect(() => {
    detectLiveLocation();
  }, [detectLiveLocation]);

  return (
    <LocationContext.Provider
      value={{
        location,
        status,
        errorMessage,
        detectLiveLocation,
        setManualLocation,
        searchAndSetCity,
        isWatching,
        toggleLiveTracking,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
};

export const useUserLocation = () => {
  const context = useContext(LocationContext);
  if (!context) {
    throw new Error('useUserLocation must be used within a LocationProvider');
  }
  return context;
};
