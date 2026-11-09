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
  timestamp: number;
}

export type LocationStatus = 'INITIALIZING' | 'LOCATING' | 'SUCCESS' | 'DENIED' | 'UNAVAILABLE' | 'TIMEOUT';

interface LocationContextType {
  location: UserLocation;
  status: LocationStatus;
  errorMessage: string | null;
  detectLiveLocation: (showNotification?: boolean) => Promise<UserLocation | null>;
  setManualLocation: (lat: number, lng: number, address: string, city?: string) => void;
  isWatching: boolean;
  toggleLiveTracking: () => void;
}

// Default fallback to Delhi NCR if user denies permission or browser has no GPS
const DEFAULT_LOCATION: UserLocation = {
  lat: 28.5672,
  lng: 77.2100,
  address: 'Ansari Nagar, New Delhi (AIIMS Trauma Corridor)',
  city: 'New Delhi',
  state: 'Delhi',
  pincode: '110029',
  accuracy: 15,
  isLive: false,
  timestamp: Date.now(),
};

const LocationContext = createContext<LocationContextType | undefined>(undefined);

export const LocationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [location, setLocation] = useState<UserLocation>(() => {
    try {
      const saved = localStorage.getItem('jeevansetu_user_location');
      return saved ? JSON.parse(saved) : DEFAULT_LOCATION;
    } catch {
      return DEFAULT_LOCATION;
    }
  });

  const [status, setStatus] = useState<LocationStatus>('INITIALIZING');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isWatching, setIsWatching] = useState<boolean>(false);
  const [watchId, setWatchId] = useState<number | null>(null);

  // Reverse Geocoding using OpenStreetMap Nominatim with timeout and local heuristic fallback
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
        const suburb = addr.suburb || addr.city_district || '';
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
    } catch (e) {
      // Heuristic fallback based on coordinates
    }

    return {
      address: `Live GPS: ${lat.toFixed(4)}°N, ${lng.toFixed(4)}°E`,
      city: 'Current Location',
      state: 'India',
    };
  };

  const detectLiveLocation = useCallback(async (showNotification: boolean = false): Promise<UserLocation | null> => {
    if (!navigator.geolocation) {
      setStatus('UNAVAILABLE');
      setErrorMessage('Geolocation is not supported by your browser.');
      return null;
    }

    setStatus('LOCATING');
    setErrorMessage(null);

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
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
            timestamp: Date.now(),
          };

          setLocation(newLoc);
          setStatus('SUCCESS');
          try {
            localStorage.setItem('jeevansetu_user_location', JSON.stringify(newLoc));
          } catch {}

          if (showNotification && 'Notification' in window && Notification.permission === 'granted') {
            new Notification('JEEVANSETU AI - Live Area Detected', {
              body: `Your emergency response area is set to: ${geoInfo.address}`,
              icon: '/favicon.svg',
            });
          }

          resolve(newLoc);
        },
        (error) => {
          let errStatus: LocationStatus = 'UNAVAILABLE';
          let msg = 'Unable to retrieve your location.';

          switch (error.code) {
            case error.PERMISSION_DENIED:
              errStatus = 'DENIED';
              msg = 'Location permission was denied. Please allow location access for immediate emergency dispatch.';
              break;
            case error.POSITION_UNAVAILABLE:
              errStatus = 'UNAVAILABLE';
              msg = 'Location information is currently unavailable.';
              break;
            case error.TIMEOUT:
              errStatus = 'TIMEOUT';
              msg = 'The request to obtain your live location timed out.';
              break;
          }

          setStatus(errStatus);
          setErrorMessage(msg);
          resolve(null);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        }
      );
    });
  }, []);

  const setManualLocation = (lat: number, lng: number, address: string, city: string = 'Custom Area') => {
    const customLoc: UserLocation = {
      lat,
      lng,
      address,
      city,
      isLive: false,
      timestamp: Date.now(),
    };
    setLocation(customLoc);
    setStatus('SUCCESS');
    try {
      localStorage.setItem('jeevansetu_user_location', JSON.stringify(customLoc));
    } catch {}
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

  // Automatically detect user's live location on first load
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
