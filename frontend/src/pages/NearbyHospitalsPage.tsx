import React, { useState, useEffect } from 'react';
import {
  HeartPulse, Search, MapPin, PhoneCall, Activity,
  Award, Droplet, Clock, Navigation, RefreshCw
} from 'lucide-react';
import { api } from '../services/api';
import { Hospital } from '../types';
import { LeafletMap } from '../components/LeafletMap';
import { useUserLocation } from '../contexts/LocationContext';
import { LiveLocationBar } from '../components/LiveLocationBar';

export const NearbyHospitalsPage: React.FC = () => {
  const { location, detectLiveLocation } = useUserLocation();

  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [traumaOnly, setTraumaOnly] = useState(false);
  const [icuOnly, setIcuOnly] = useState(false);
  const [selectedHospital, setSelectedHospital] = useState<Hospital | null>(null);

  async function fetchHospitals() {
    setLoading(true);
    try {
      const data = await api.getHospitals({
        lat: location.lat,
        lng: location.lng,
        trauma_only: traumaOnly,
        has_icu: icuOnly,
        search: search || undefined,
      });
      setHospitals(data);
      if (data.length > 0 && !selectedHospital) {
        setSelectedHospital(data[0]);
      }
    } catch (e) {
      console.warn('Error fetching hospitals:', e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchHospitals();
  }, [location.lat, location.lng, traumaOnly, icuOnly]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchHospitals();
  };

  const markers = [
    {
      id: 'user-live-pin',
      lat: location.lat,
      lng: location.lng,
      type: 'user' as const,
      title: 'Your Current Area',
      subtitle: location.address,
      badge: location.isLive ? 'LIVE GPS' : 'SELECTED AREA',
    },
    ...hospitals.map((h) => ({
      id: `h-${h.id}`,
      lat: h.latitude,
      lng: h.longitude,
      type: 'hospital' as const,
      title: h.name,
      subtitle: `${h.hospital_type} • ${h.phone}`,
      badge: h.is_trauma_center ? 'Level-1 Trauma' : 'Hospital',
      onClick: () => setSelectedHospital(h),
    })),
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-brand-600 mb-1">
            <HeartPulse className="w-4 h-4 text-brand-600" />
            Verified Emergency Medical Infrastructure
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            Nearby Hospital & Trauma Center Finder
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time emergency bed capacity, trauma certification, and distance calculated from your live area
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setTraumaOnly(!traumaOnly)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
              traumaOnly
                ? 'bg-emergency-50 border-emergency-500 text-emergency-700'
                : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
            }`}
          >
            Level-1 Trauma Only
          </button>
          <button
            onClick={() => setIcuOnly(!icuOnly)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
              icuOnly
                ? 'bg-brand-50 border-brand-500 text-brand-700'
                : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
            }`}
          >
            ICU Facilities
          </button>
        </div>
      </div>

      {/* LIVE LOCATION AREA BAR */}
      <LiveLocationBar compact={false} />

      {/* Search Bar */}
      <form onSubmit={handleSearch} className="flex gap-2 max-w-xl">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by hospital name, locality, or landmark (e.g. AIIMS, Saket, Safdarjung)..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-subtle"
        >
          Search
        </button>
      </form>

      {/* Main Grid: Hospital List + Map */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* List of Hospitals */}
        <div className="lg:col-span-7 space-y-4">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
            Showing {hospitals.length} verified hospitals sorted by nearest distance to your location
          </div>

          {loading ? (
            <div className="text-center py-12 text-slate-400 text-xs">Loading hospitals near your area...</div>
          ) : hospitals.length === 0 ? (
            <div className="medical-card p-8 text-center text-slate-500 text-xs">
              No hospitals matching the search criteria were found in this area.
            </div>
          ) : (
            hospitals.map((h) => {
              const isSelected = selectedHospital?.id === h.id;
              return (
                <div
                  key={h.id}
                  onClick={() => setSelectedHospital(h)}
                  className={`medical-card p-5 cursor-pointer transition-all ${
                    isSelected ? 'ring-2 ring-brand-500 border-transparent shadow-card' : ''
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          {h.hospital_type}
                        </span>
                        {h.is_trauma_center && (
                          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 flex items-center gap-1">
                            <Award className="w-3 h-3" /> Level-1 Trauma
                          </span>
                        )}
                        <span className="text-xs font-bold text-slate-500">
                          ★ {h.rating}
                        </span>
                      </div>
                      <h3 className="text-lg font-black text-slate-900 mt-1">{h.name}</h3>
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {h.address}, {h.city}
                      </p>
                    </div>

                    <div className="text-right sm:text-right">
                      <span className="text-xs font-bold text-brand-600 block">
                        {h.distance_km !== undefined ? `~${h.distance_km} km away` : 'Near you'}
                      </span>
                      <a
                        href={`tel:${h.emergency_helpline}`}
                        onClick={(e) => e.stopPropagation()}
                        className="mt-1 inline-flex items-center gap-1 text-xs font-extrabold text-emergency-600 hover:text-emergency-700"
                      >
                        <PhoneCall className="w-3.5 h-3.5" /> {h.emergency_helpline}
                      </a>
                    </div>
                  </div>

                  {/* Badges strip */}
                  <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-100 text-xs">
                    <span className="text-slate-600 flex items-center gap-1">
                      <Activity className="w-3.5 h-3.5 text-brand-600" />
                      ICU Facility: <strong>{h.has_icu ? 'Available' : 'No'}</strong>
                    </span>
                    <span className="text-slate-600 flex items-center gap-1">
                      <Droplet className="w-3.5 h-3.5 text-emergency-600" />
                      Blood Bank: <strong>{h.has_blood_bank ? '24x7 Ready' : 'External'}</strong>
                    </span>
                    <span className="text-slate-600 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-vital-600" />
                      Emergency Reception: <strong>24/7</strong>
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Map & Selected Detail View */}
        <div className="lg:col-span-5 space-y-4">
          <div className="h-[380px] rounded-2xl overflow-hidden border border-slate-200 shadow-elevated sticky top-24">
            <LeafletMap
              center={selectedHospital ? [selectedHospital.latitude, selectedHospital.longitude] : [location.lat, location.lng]}
              zoom={13}
              markers={markers}
              className="h-full w-full"
            />
          </div>

          {selectedHospital && (
            <div className="medical-card p-5 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-brand-600">
                Selected Hospital Actions
              </h4>
              <p className="text-sm font-black text-slate-900">{selectedHospital.name}</p>
              <div className="flex gap-2">
                <a
                  href={`tel:${selectedHospital.emergency_helpline}`}
                  className="flex-1 py-2.5 bg-emergency-600 hover:bg-emergency-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-emergency transition-all"
                >
                  <PhoneCall className="w-4 h-4" /> Direct ER Call
                </a>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${selectedHospital.latitude},${selectedHospital.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center justify-center gap-1"
                >
                  <MapPin className="w-4 h-4 text-slate-600" /> Directions
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
