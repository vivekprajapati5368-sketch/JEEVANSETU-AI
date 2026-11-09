import React, { useState } from 'react';
import { MapPin, Navigation, RefreshCw, Check, AlertCircle, ChevronDown, Compass } from 'lucide-react';
import { useUserLocation } from '../contexts/LocationContext';

const QUICK_PRESETS = [
  { name: 'AIIMS / South Delhi', lat: 28.5672, lng: 77.2100, address: 'Ansari Nagar, Ring Road, New Delhi', city: 'New Delhi' },
  { name: 'Connaught Place / Central', lat: 28.6315, lng: 77.2167, address: 'Connaught Place, Inner Circle, New Delhi', city: 'New Delhi' },
  { name: 'Safdarjung / Ring Road', lat: 28.5705, lng: 77.2078, address: 'Ring Road Opp AIIMS, Safdarjung, New Delhi', city: 'New Delhi' },
  { name: 'Saket / Press Enclave', lat: 28.5276, lng: 77.2144, address: 'Press Enclave Marg, Saket, New Delhi', city: 'New Delhi' },
  { name: 'Sarita Vihar / Mathura Rd', lat: 28.5414, lng: 77.2831, address: 'Delhi-Mathura Road, Sarita Vihar, New Delhi', city: 'New Delhi' },
  { name: 'Dhaula Kuan / NH-48', lat: 28.5950, lng: 77.1650, address: 'Dhaula Kuan Flyover, New Delhi', city: 'New Delhi' },
];

export const LiveLocationBar: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { location, status, detectLiveLocation, setManualLocation } = useUserLocation();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);

  const handleDetect = async () => {
    setIsDetecting(true);
    await detectLiveLocation(true);
    setIsDetecting(false);
    setDropdownOpen(false);
  };

  const handleSelectPreset = (p: typeof QUICK_PRESETS[0]) => {
    setManualLocation(p.lat, p.lng, p.address, p.city);
    setDropdownOpen(false);
  };

  if (compact) {
    return (
      <div className="relative">
        <button
          onClick={() => setDropdownOpen(!dropdownOpen)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold border border-slate-200 transition-all max-w-[210px] sm:max-w-[280px]"
          title="Click to view or change your emergency response area"
        >
          <span className="relative flex h-2 w-2">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${location.isLive ? 'bg-emerald-400' : 'bg-brand-400'}`}></span>
            <span className={`relative inline-flex rounded-full h-2 w-2 ${location.isLive ? 'bg-emerald-500' : 'bg-brand-500'}`}></span>
          </span>
          <MapPin className="w-3.5 h-3.5 text-brand-600 shrink-0" />
          <span className="truncate">{location.address}</span>
          <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
        </button>

        {dropdownOpen && (
          <div
            onMouseLeave={() => setDropdownOpen(false)}
            className="absolute left-0 sm:right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-elevated border border-slate-200 p-4 z-50 animate-fade-in text-xs"
          >
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
              <span className="font-extrabold text-slate-900 flex items-center gap-1.5">
                <Compass className="w-4 h-4 text-brand-600" /> Live Response Area
              </span>
              <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${location.isLive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                {location.isLive ? 'GPS Live Sync' : 'Station Coordinates'}
              </span>
            </div>

            <p className="text-slate-600 mb-3 text-[11px] leading-relaxed">
              Nearby ambulances, hospitals, and emergency dispatch calculate distances based on this area.
            </p>

            <button
              onClick={handleDetect}
              disabled={isDetecting}
              className="w-full mb-3 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-bold flex items-center justify-center gap-2 shadow-subtle transition-all active:scale-95 disabled:opacity-50"
            >
              <Navigation className={`w-4 h-4 ${isDetecting ? 'animate-spin' : ''}`} />
              {isDetecting ? 'Detecting Satellite GPS...' : 'Detect My Exact Live Location'}
            </button>

            <div className="font-bold text-slate-400 text-[10px] uppercase tracking-wider mb-1.5">
              Or Select Strategic Response Hub
            </div>
            <div className="space-y-1 max-h-48 overflow-y-auto">
              {QUICK_PRESETS.map((p) => (
                <button
                  key={p.name}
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
    <div className="bg-brand-50/80 border border-brand-200/80 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-subtle">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-brand-600 text-white flex items-center justify-center shrink-0 shadow-card">
          <Navigation className={`w-5 h-5 ${location.isLive ? 'animate-pulse' : ''}`} />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-brand-700 bg-brand-100 px-2 py-0.5 rounded">
              {location.isLive ? 'LIVE GPS ACTIVE' : 'SELECTED DISPATCH AREA'}
            </span>
            {location.accuracy && (
              <span className="text-[10px] font-semibold text-slate-500">
                Accurate to ±{location.accuracy}m
              </span>
            )}
          </div>
          <h4 className="text-sm font-black text-slate-900 mt-0.5">{location.address}</h4>
          <span className="text-[11px] text-slate-500 font-mono">
            Coordinates: {location.lat.toFixed(5)}°N, {location.lng.toFixed(5)}°E
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 w-full sm:w-auto">
        <button
          onClick={handleDetect}
          disabled={isDetecting}
          className="flex-1 sm:flex-none px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-subtle transition-all active:scale-95 disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isDetecting ? 'animate-spin' : ''}`} />
          {isDetecting ? 'Detecting Location...' : 'Refresh Live GPS'}
        </button>
      </div>
    </div>
  );
};
