import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Navigation, RefreshCw, Check, Compass, Search, Globe } from 'lucide-react';
import { useUserLocation } from '../contexts/LocationContext';

const QUICK_PRESETS = [
  { shortLabel: 'Kolkata (NRS)', name: 'Kolkata / Central Emergency Hub', lat: 22.5638, lng: 88.3704, address: 'Sealdah & NRS Medical Corridor, Kolkata', city: 'Kolkata', state: 'West Bengal' },
  { shortLabel: 'Kolkata (SSKM)', name: 'Kolkata / South Trauma Hub (SSKM)', lat: 22.5394, lng: 88.3427, address: 'AJC Bose Road, Bhowanipore, Kolkata', city: 'Kolkata', state: 'West Bengal' },
  { shortLabel: 'New Delhi Hub', name: 'Delhi / AIIMS Trauma Corridor', lat: 28.5672, lng: 77.2100, address: 'Ansari Nagar, Ring Road, New Delhi', city: 'New Delhi', state: 'Delhi' },
  { shortLabel: 'Mumbai Hub', name: 'Mumbai / KEM Trauma Hub (Parel)', lat: 19.0024, lng: 72.8427, address: 'Acharya Donde Marg, Parel, Mumbai', city: 'Mumbai', state: 'Maharashtra' },
  { shortLabel: 'Bengaluru Hub', name: 'Bengaluru / Victoria Hospital Hub', lat: 12.9634, lng: 77.5746, address: 'Fort Road, City Market, Bengaluru', city: 'Bengaluru', state: 'Karnataka' },
  { shortLabel: 'Hyderabad Hub', name: 'Hyderabad / Osmania Emergency Hub', lat: 17.3850, lng: 78.4867, address: 'Afzal Gunj, Hyderabad', city: 'Hyderabad', state: 'Telangana' },
];

export const LiveLocationBar: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { location, detectLiveLocation, setManualLocation, searchAndSetCity } = useUserLocation();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [cityInput, setCityInput] = useState('');
  const [isSearchingCity, setIsSearchingCity] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!dropdownOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDropdownOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [dropdownOpen]);

  const handleDetect = async () => {
    setIsDetecting(true);
    setSearchError(null);
    await detectLiveLocation(true);
    setIsDetecting(false);
    setDropdownOpen(false);
  };

  const handleSelectPreset = (p: typeof QUICK_PRESETS[0]) => {
    setSearchError(null);
    setManualLocation(p.lat, p.lng, p.address, p.city, p.state);
    setDropdownOpen(false);
  };

  const handleSearchCity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cityInput.trim()) return;
    setIsSearchingCity(true);
    setSearchError(null);
    const ok = await searchAndSetCity(cityInput.trim());
    setIsSearchingCity(false);
    if (ok) {
      setCityInput('');
      setDropdownOpen(false);
    } else {
      setSearchError('Area not found — try a city or neighborhood name.');
    }
  };

  const getSourceBadge = () => {
    switch (location.source) {
      case 'gps':
        return { label: 'High-Precision GPS', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
      case 'network':
        return { label: 'Wi-Fi / Network Fix', color: 'bg-blue-50 text-blue-700 border-blue-200' };
      case 'ip':
        return { label: 'Live Network Area', color: 'bg-amber-50 text-amber-700 border-amber-200' };
      default:
        return { label: 'Selected Location', color: 'bg-slate-100 text-slate-700 border-slate-200' };
    }
  };

  const badge = getSourceBadge();

  if (compact) {
    return (
      <div ref={containerRef} className="relative">
        <button
          type="button"
          onClick={() => setDropdownOpen(!dropdownOpen)}
          aria-expanded={dropdownOpen}
          aria-label="Change active live response location"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold border border-slate-200 transition-all max-w-[140px] lg:max-w-[165px]"
        >
          <span className="relative flex h-2 w-2 shrink-0">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${location.isLive ? 'bg-emerald-400' : 'bg-brand-400'}`}></span>
            <span className={`relative inline-flex rounded-full h-2 w-2 ${location.isLive ? 'bg-emerald-500' : 'bg-brand-500'}`}></span>
          </span>
          <MapPin className="w-3.5 h-3.5 text-brand-600 shrink-0" />
          <span className="truncate">{location.city || 'Live Area'}: {location.address}</span>
        </button>

        {dropdownOpen && (
          <div className="absolute left-0 sm:right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-elevated border border-slate-200 p-4 z-50 animate-fade-in text-xs">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
              <span className="font-extrabold text-slate-900 flex items-center gap-1.5">
                <Compass className="w-4 h-4 text-brand-600" /> Live Response Area
              </span>
              <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] border ${badge.color}`}>
                {badge.label}
              </span>
            </div>

            <p className="text-slate-600 mb-3 text-[11px] leading-relaxed">
              Nearby hospitals, live ambulance GPS tracking, and dispatch routes automatically center on this location.
            </p>

            <button
              type="button"
              onClick={handleDetect}
              disabled={isDetecting}
              className="w-full mb-3 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-bold flex items-center justify-center gap-2 shadow-subtle transition-all active:scale-95 disabled:opacity-50"
            >
              <Navigation className={`w-4 h-4 ${isDetecting ? 'animate-spin' : ''}`} />
              {isDetecting ? 'Detecting Live Area...' : 'Auto-Detect My Live Location'}
            </button>

            <form onSubmit={handleSearchCity} className="mb-2 flex gap-1.5">
              <label htmlFor="compact-city-search" className="sr-only">Search city or locality</label>
              <input
                id="compact-city-search"
                type="text"
                value={cityInput}
                onChange={(e) => setCityInput(e.target.value)}
                placeholder="Search city or locality (e.g. Kolkata, Pune, Delhi)..."
                className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
              <button
                type="submit"
                disabled={isSearchingCity || !cityInput.trim()}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-[11px] font-bold disabled:opacity-50"
              >
                {isSearchingCity ? '...' : 'Set'}
              </button>
            </form>
            {searchError && (
              <p role="alert" className="text-[11px] text-rose-600 font-semibold mb-2">{searchError}</p>
            )}

            <div className="font-bold text-slate-400 text-[10px] uppercase tracking-wider mb-1.5">
              Or Select Emergency Hub
            </div>
            <div className="space-y-1 max-h-48 overflow-y-auto">
              {QUICK_PRESETS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => handleSelectPreset(p)}
                  className="w-full text-left p-2 rounded-lg hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-all flex items-center justify-between"
                >
                  <div>
                    <strong className="text-slate-900 block text-xs">{p.name}</strong>
                    <span className="text-[10px] text-slate-500 truncate block">{p.address}</span>
                  </div>
                  {location.address === p.address && <Check className="w-3.5 h-3.5 text-vital-600 shrink-0" />}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Full Banner Mode
  return (
    <div className="bg-gradient-to-r from-brand-50 via-white to-blue-50 border border-brand-200 rounded-2xl p-4 sm:p-5 shadow-subtle space-y-3">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-brand-600 to-brand-700 text-white flex items-center justify-center shrink-0 shadow-card">
            <Navigation className={`w-5 h-5 ${location.isLive ? 'animate-pulse' : ''}`} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border ${badge.color}`}>
                {badge.label}
              </span>
              <span className="text-[11px] font-bold text-slate-600 flex items-center gap-1">
                <Globe className="w-3 h-3 text-brand-600" />
                {location.city || 'Detected City'}{location.state ? `, ${location.state}` : ''}
              </span>
              {location.accuracy && (
                <span className="text-[10px] text-slate-400 font-medium">
                  (±{location.accuracy}m radius)
                </span>
              )}
            </div>
            <h2 className="text-sm sm:text-base font-black text-slate-900 mt-1 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-emergency-600 shrink-0" />
              {location.address}
            </h2>
            <span className="text-[11px] text-slate-500 font-mono">
              GPS Coordinates: {location.lat.toFixed(5)}°N, {location.lng.toFixed(5)}°E
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDetect}
            disabled={isDetecting}
            className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-subtle transition-all active:scale-95 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isDetecting ? 'animate-spin' : ''}`} />
            {isDetecting ? 'Locating Area...' : 'Auto-Detect My Live Location'}
          </button>
        </div>
      </div>

      {/* Quick City Switch Bar */}
      <div className="pt-2 border-t border-slate-200/60 flex flex-wrap items-center gap-2 text-xs">
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
          Quick Switch Hub:
        </span>
        {QUICK_PRESETS.slice(0, 5).map((p) => {
          const isActive = location.address === p.address;
          return (
            <button
              key={p.name}
              type="button"
              onClick={() => handleSelectPreset(p)}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all ${
                isActive
                  ? 'bg-brand-600 border-brand-600 text-white shadow-subtle'
                  : 'bg-white border-slate-200 text-slate-700 hover:border-brand-300 hover:bg-brand-50/50'
              }`}
            >
              {p.shortLabel}
            </button>
          );
        })}

        <form onSubmit={handleSearchCity} className="flex items-center gap-1.5 ml-auto w-full sm:w-auto">
          <div className="relative flex-1 sm:w-48">
            <label htmlFor="banner-city-search" className="sr-only">Search custom city or locality</label>
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              id="banner-city-search"
              type="text"
              value={cityInput}
              onChange={(e) => setCityInput(e.target.value)}
              placeholder="Search custom city/locality..."
              className="w-full pl-8 pr-2.5 py-1 bg-white border border-slate-300 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>
          <button
            type="submit"
            disabled={isSearchingCity || !cityInput.trim()}
            className="px-3 py-1 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold disabled:opacity-50"
          >
            {isSearchingCity ? '...' : 'Go'}
          </button>
        </form>
      </div>
      {searchError && (
        <p role="alert" className="text-xs text-rose-600 font-semibold">{searchError}</p>
      )}
    </div>
  );
};
