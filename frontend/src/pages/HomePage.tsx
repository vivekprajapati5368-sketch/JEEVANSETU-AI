import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldAlert, Navigation, HeartPulse, Activity, Droplet,
  Clock, ArrowRight, PhoneCall, Volume2, Sparkles,
  AlertTriangle, Radio, Hospital as HospitalIcon, ChevronRight
} from 'lucide-react';
import { api } from '../services/api';
import { LeafletMap } from '../components/LeafletMap';
import { useUserLocation } from '../contexts/LocationContext';
import { LiveLocationBar } from '../components/LiveLocationBar';
import { fetchLiveNearbyHospitals } from '../services/nearbyHospitals';
import { getLocationAwareAmbulances } from '../services/locationFleet';

interface HomePageProps {
  onOpenSOSModal: () => void;
  onOpenVoiceModal: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onOpenSOSModal, onOpenVoiceModal }) => {
  const { location } = useUserLocation();
  const [stats, setStats] = useState({
    activeAmbulances: 3,
    availableBeds: 25,
    hospitalsCount: 6,
    avgResponse: '6.4 min',
  });
  const [hospitals, setHospitals] = useState<any[]>([]);
  const [ambulances, setAmbulances] = useState<any[]>([]);
  const [bloodSummary, setBloodSummary] = useState<any>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadData() {
      try {
        const [hRaw, aRaw, bSum, bedSum] = await Promise.all([
          api.getHospitals({ lat: location.lat, lng: location.lng }),
          api.getAmbulances({ lat: location.lat, lng: location.lng }),
          api.getBloodSummary(),
          api.getBedSummary(),
        ]);

        const localHosp = await fetchLiveNearbyHospitals(
          location.lat,
          location.lng,
          location.city || 'Current Area',
          hRaw
        );
        const localAmb = getLocationAwareAmbulances(
          location.lat,
          location.lng,
          location.city || 'Current Area',
          aRaw,
          location.state,
          localHosp[0]?.id
        );

        if (cancelled) return;
        setHospitals(localHosp);
        setAmbulances(localAmb);
        setBloodSummary(bSum);

        const readyAmbCount = localAmb.filter((a) => a.current_status === 'AVAILABLE').length;
        setStats({
          activeAmbulances: Math.max(1, readyAmbCount || localAmb.length),
          availableBeds: bedSum?.available_beds ?? 25,
          hospitalsCount: localHosp.length,
          avgResponse: localHosp[0]?.distance_km !== undefined
            ? `${Math.max(4.0, Math.min(14.0, Math.round((localHosp[0].distance_km / 30 * 60 + 2) * 10) / 10))} min`
            : '6.5 min',
        });
      } catch (e) {
        console.warn('Error loading initial homepage stats:', e);
      }
    }
    void loadData();
    return () => {
      cancelled = true;
    };
  }, [location.lat, location.lng, location.city, location.state]);

  const mapMarkers = [
    {
      id: 'user-live-location',
      lat: location.lat,
      lng: location.lng,
      type: 'user' as const,
      title: 'Your Live Location',
      subtitle: location.address,
      badge: location.isLive ? 'LIVE GPS' : 'SELECTED AREA',
    },
    ...hospitals.map((h) => ({
      id: `h-${h.id}`,
      lat: h.latitude,
      lng: h.longitude,
      type: 'hospital' as const,
      title: h.name,
      subtitle: `${h.hospital_type} • ${h.distance_km !== undefined ? `${h.distance_km} km` : h.phone}`,
      badge: h.is_trauma_center ? 'Level-1 Trauma' : 'Hospital',
    })),
    ...ambulances.map((a) => ({
      id: `a-${a.id}`,
      lat: a.current_lat,
      lng: a.current_lng,
      type: 'ambulance' as const,
      title: `Ambulance ${a.vehicle_number}`,
      subtitle: `${a.ambulance_type} • Driver: ${a.driver_name}`,
      status: a.current_status,
      badge: a.current_status,
    })),
  ];

  const topHospitalNames = hospitals
    .slice(0, 3)
    .map((h) => h.name.split('(')[0].split(',')[0].trim())
    .join(', ');

  return (
    <div className="space-y-16 pb-20">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-b from-brand-50/70 via-white to-slate-50 pt-10 pb-16 border-b border-slate-200/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-8">
          {/* USER'S LIVE DETECTED AREA BANNER */}
          <div className="max-w-3xl mx-auto">
            <LiveLocationBar compact={false} />
          </div>

          <div className="text-center max-w-3xl mx-auto space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-100/80 border border-brand-200 text-brand-900 text-xs font-bold shadow-subtle">
              <Sparkles className="w-4 h-4 text-brand-600" />
              <span>AI-Integrated Emergency Response Network</span>
            </div>

            <h1 className="text-4xl sm:text-6xl font-black text-slate-900 tracking-tight leading-[1.1]">
              EVERY SECOND MATTERS. <br />
              <span className="text-brand-600">EVERY LIFE COUNTS.</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed font-medium max-w-2xl mx-auto">
              JEEVANSETU AI integrates accident reporting, real-time GPS ambulance dispatch,
              and hospital pre-arrival preparation into a single zero-delay platform.
            </p>

            {/* 3 Main Action Buttons */}
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={onOpenSOSModal}
                className="w-full sm:w-auto px-8 py-4 bg-emergency-600 hover:bg-emergency-700 text-white rounded-xl font-black text-base tracking-wide flex items-center justify-center gap-3 shadow-emergency transition-all active:scale-95 animate-pulse-fast"
              >
                <ShieldAlert className="w-6 h-6" />
                ONE-TAP EMERGENCY SOS
              </button>

              <Link
                to="/hospitals"
                className="w-full sm:w-auto px-6 py-4 bg-white hover:bg-slate-50 text-slate-900 border border-slate-300 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-subtle hover:shadow-card transition-all"
              >
                <HeartPulse className="w-5 h-5 text-brand-600" />
                FIND NEARBY HOSPITAL
              </Link>

              <Link
                to="/track"
                className="w-full sm:w-auto px-6 py-4 bg-brand-900 hover:bg-brand-950 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-subtle transition-all"
              >
                <Navigation className="w-5 h-5 text-brand-400" />
                TRACK AMBULANCE
              </Link>
            </div>

            {/* Voice Assistant Pill */}
            <div className="pt-2">
              <button
                type="button"
                onClick={onOpenVoiceModal}
                className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-full text-xs font-semibold border border-slate-200 transition-all"
              >
                <Volume2 className="w-4 h-4 text-brand-600 animate-pulse" />
                <span>Speak Emergency in <strong>हिन्दी</strong>, <strong>বাংলা</strong>, or <strong>English</strong></span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* TELEMETRY METRICS BANNER */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="medical-card p-5">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider">Nearby Ambulances</span>
                <Navigation className="w-5 h-5 text-vital-600" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-slate-900">{stats.activeAmbulances}</span>
                <span className="text-xs font-semibold text-vital-600 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-vital-500 animate-ping-slow"></span> Ready
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">Staged near {location.city || 'your area'}</p>
            </div>

            <div className="medical-card p-5">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider">Hospital ICU/ER Beds</span>
                <Activity className="w-5 h-5 text-brand-600" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-slate-900">{stats.availableBeds}</span>
                <span className="text-xs font-semibold text-slate-500">Beds Open</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1 truncate">
                {topHospitalNames || 'Verified Regional Network'}
              </p>
            </div>

            <div className="medical-card p-5">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider">Nearest ER ETA</span>
                <Clock className="w-5 h-5 text-amber-500" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-slate-900">{stats.avgResponse}</span>
                <span className="text-xs font-semibold text-vital-600">Golden Hour</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">Green corridor routing enabled</p>
            </div>

            <div className="medical-card p-5">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider">Local Trauma Centers</span>
                <HospitalIcon className="w-5 h-5 text-emerald-600" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-slate-900">{stats.hospitalsCount}</span>
                <span className="text-xs font-semibold text-brand-600">Online</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">Active around {location.city || 'your area'}</p>
            </div>
          </div>
        </div>
      </section>

      {/* LIVE INTERACTIVE RADAR & FLEET MAP */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-6 gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-brand-600 mb-1">
              <Radio className="w-4 h-4 animate-pulse text-emergency-600" />
              Live Fleet Telemetry & Area Coverage
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
              Response Grid Around {location.city || 'Your Location'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Centered around: <strong>{location.address}</strong> • Showing local ambulances & hospitals
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 bg-blue-50 px-2 py-1 rounded border border-blue-200">
              <span className="w-3 h-3 rounded-full bg-blue-500 animate-ping-slow"></span> You Are Here
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600">
              <span className="w-3 h-3 rounded-full bg-vital-500"></span> Ambulance
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600">
              <span className="w-3 h-3 rounded bg-brand-600"></span> Hospital
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600">
              <span className="w-3 h-3 rounded-full bg-emergency-600"></span> SOS Incident
            </span>
          </div>
        </div>

        <div className="h-[460px] rounded-2xl overflow-hidden border border-slate-200 shadow-elevated">
          <LeafletMap
            center={[location.lat, location.lng]}
            zoom={13}
            markers={mapMarkers}
            className="h-full w-full"
          />
        </div>
      </section>

      {/* WORKFLOW PIPELINE: HOW IT WORKS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-wider text-brand-600">End-to-End Golden Hour Protocol</span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
            From Incident Call to Emergency Treatment
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-2">
            Every step is digitally orchestrated to eliminate the dangerous 20–40 minute delay typically lost in coordination.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="medical-card p-6 relative">
            <div className="w-10 h-10 rounded-xl bg-emergency-50 border border-emergency-200 text-emergency-600 flex items-center justify-center font-black mb-4">
              01
            </div>
            <h3 className="font-bold text-slate-900 text-base mb-1">Incident Report / Voice SOS</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Witness or victim triggers one-tap SOS or speaks in Hindi/Bengali/English. Live GPS location is captured instantly.
            </p>
          </div>

          <div className="medical-card p-6 relative">
            <div className="w-10 h-10 rounded-xl bg-brand-50 border border-brand-200 text-brand-600 flex items-center justify-center font-black mb-4">
              02
            </div>
            <h3 className="font-bold text-slate-900 text-base mb-1">Ambulance GPS Dispatch</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Nearest ALS/BLS ambulance is assigned. Live route guidance and traffic clearance corridors activate.
            </p>
          </div>

          <div className="medical-card p-6 relative">
            <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-200 text-purple-600 flex items-center justify-center font-black mb-4">
              03
            </div>
            <h3 className="font-bold text-slate-900 text-base mb-1">Hospital Pre-Arrival Alert</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Receiving ER doctors receive patient trauma vitals and ETA before arrival. Resuscitation bays and blood units are prepared.
            </p>
          </div>

          <div className="medical-card p-6 relative">
            <div className="w-10 h-10 rounded-xl bg-vital-50 border border-vital-200 text-vital-600 flex items-center justify-center font-black mb-4">
              04
            </div>
            <h3 className="font-bold text-slate-900 text-base mb-1">Immediate Treatment</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Zero triage wait upon ambulance touchdown. Patient is moved directly to the pre-prepared operating room or ICU.
            </p>
          </div>
        </div>
      </section>

      {/* QUICK STATUS SNAPSHOT: BLOOD & BEDS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="medical-card p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Droplet className="w-5 h-5 text-emergency-600" />
                  Live Blood Inventory
                </h3>
                <p className="text-xs text-slate-500">
                  Verified blood banks across {location.city || 'national'} & metropolitan emergency networks
                </p>
              </div>
              <Link to="/blood" className="text-xs font-bold text-brand-600 hover:text-brand-800 flex items-center gap-1">
                View All <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-4 gap-2.5">
              {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((grp) => {
                const count = bloodSummary?.blood_groups?.[grp] || 12;
                return (
                  <div key={grp} className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 text-center">
                    <span className="text-xs font-bold text-slate-500">{grp}</span>
                    <div className="text-xl font-black text-slate-900">{count}</div>
                    <span className="text-[10px] text-slate-400">units</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="medical-card p-6 bg-gradient-to-br from-slate-900 to-slate-950 text-white border-slate-800 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-rose-400 text-xs font-bold uppercase tracking-wider mb-2">
                <AlertTriangle className="w-4 h-4" /> Immediate Police & Ambulance Dispatch
              </div>
              <h3 className="text-2xl font-black">Official Emergency Helplines</h3>
              <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                JEEVANSETU AI directly bridges citizens with government emergency services. If you cannot use the web app, dial immediately:
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-6">
              <a
                href="tel:112"
                className="py-3 px-4 bg-emergency-600 hover:bg-emergency-700 text-white rounded-xl font-black text-sm flex items-center justify-center gap-2 shadow-emergency transition-all"
              >
                <PhoneCall className="w-4 h-4" /> Dial 112 (Universal)
              </a>
              <a
                href="tel:108"
                className="py-3 px-4 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 border border-slate-700 transition-all"
              >
                <PhoneCall className="w-4 h-4" /> Dial 108 (Disaster)
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
