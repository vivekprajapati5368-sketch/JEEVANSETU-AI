import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Navigation, CheckCircle2, Play, Activity, ArrowRight, RefreshCw
} from 'lucide-react';
import { api } from '../../services/api';
import { wsClient } from '../../services/websocket';
import { Ambulance, EmergencyReport, AmbulanceStatus, Hospital } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';
import { LeafletMap } from '../../components/LeafletMap';
import { LiveLocationBar } from '../../components/LiveLocationBar';
import { useUserLocation } from '../../contexts/LocationContext';
import { fetchLiveNearbyHospitals, calculateDistance } from '../../services/nearbyHospitals';
import { getLocationAwareAmbulances } from '../../services/locationFleet';

const PROGRESS_STEPS: AmbulanceStatus[] = [
  'ASSIGNED',
  'ON_THE_WAY',
  'REACHED_PATIENT',
  'PATIENT_PICKED_UP',
  'ON_THE_WAY_TO_HOSPITAL',
  'REACHED_HOSPITAL',
  'COMPLETED',
];

export const AmbulanceDashboard: React.FC = () => {
  const { location } = useUserLocation();

  const [fleet, setFleet] = useState<Ambulance[]>([]);
  const [selectedAmbulanceId, setSelectedAmbulanceId] = useState<number | null>(null);
  const [ambulance, setAmbulance] = useState<Ambulance | null>(null);
  const [nearestHospital, setNearestHospital] = useState<Hospital | null>(null);
  const [emergencies, setEmergencies] = useState<EmergencyReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSimulating, setIsSimulating] = useState(false);
  const simTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastCoordsRef = useRef<{ lat: number; lng: number } | null>(null);

  // Vitals input state
  const [vitalsBP, setVitalsBP] = useState('115/75');
  const [vitalsPulse, setVitalsPulse] = useState('108 bpm');
  const [vitalsSpO2, setVitalsSpO2] = useState('95%');
  const [vitalsNotes, setVitalsNotes] = useState('Patient conscious. Oxygen via nasal cannula 4L/min.');
  const [vitalsSaved, setVitalsSaved] = useState(false);

  const loadData = useCallback(async () => {
    if (
      lastCoordsRef.current &&
      calculateDistance(lastCoordsRef.current.lat, lastCoordsRef.current.lng, location.lat, location.lng) > 35
    ) {
      setAmbulance(null);
      setNearestHospital(null);
      setFleet([]);
    }
    lastCoordsRef.current = { lat: location.lat, lng: location.lng };
    setLoading(true);
    try {
      const [ambRaw, hospRaw, emList] = await Promise.all([
        api.getAmbulances({ lat: location.lat, lng: location.lng }),
        api.getHospitals({ lat: location.lat, lng: location.lng }),
        api.getEmergencies(),
      ]);

      const localHosp = await fetchLiveNearbyHospitals(location.lat, location.lng, location.city, hospRaw);
      const localFleet = getLocationAwareAmbulances(
        location.lat,
        location.lng,
        location.city,
        ambRaw,
        location.state,
        localHosp[0]?.id
      );

      setFleet(localFleet);
      setNearestHospital(localHosp[0] || null);
      setEmergencies(emList);

      const chosen =
        (selectedAmbulanceId ? localFleet.find((a) => a.id === selectedAmbulanceId) : null) ||
        localFleet[0] ||
        null;
      setAmbulance(chosen);
      if (chosen && selectedAmbulanceId !== chosen.id) {
        setSelectedAmbulanceId(chosen.id);
      }
    } catch (e) {
      console.warn('Error loading ambulance dashboard:', e);
    } finally {
      setLoading(false);
    }
  }, [location.lat, location.lng, location.city, location.state, selectedAmbulanceId]);

  useEffect(() => {
    void loadData();

    const unsubGps = wsClient.on('AMBULANCE_GPS_UPDATE', (data) => {
      setAmbulance((prev) =>
        prev && prev.id === data.ambulance_id
          ? { ...prev, current_lat: data.latitude, current_lng: data.longitude, speed_kmh: data.speed_kmh }
          : prev
      );
    });

    return () => {
      unsubGps();
      if (simTimerRef.current) clearInterval(simTimerRef.current);
    };
  }, [loadData]);

  const advanceStatus = async () => {
    if (!ambulance) return;
    const currentIdx = PROGRESS_STEPS.indexOf(ambulance.current_status);
    const nextIdx = currentIdx === -1 ? 0 : Math.min(PROGRESS_STEPS.length - 1, currentIdx + 1);
    const nextStatus = PROGRESS_STEPS[nextIdx];
    try {
      if (ambulance.id < 9000) {
        await api.updateAmbulanceStatus(ambulance.id, {
          current_status: nextStatus,
          notes: `Paramedic advanced lifecycle to ${nextStatus}`,
        });
      }
      setAmbulance({ ...ambulance, current_status: nextStatus });
    } catch (err: any) {
      alert('Error updating status: ' + err.message);
    }
  };

  const handleSimulateRoute = async () => {
    if (!ambulance || isSimulating) return;
    setIsSimulating(true);
    const targetLat = nearestHospital ? nearestHospital.latitude : location.lat + 0.012;
    const targetLng = nearestHospital ? nearestHospital.longitude : location.lng + 0.012;
    const startLat = ambulance.current_lat;
    const startLng = ambulance.current_lng;

    if (ambulance.id < 9000) {
      api.simulateAmbulanceRoute(ambulance.id, targetLat, targetLng, startLat, startLng).catch(() => {});
    }

    let step = 0;
    const totalSteps = 8;
    simTimerRef.current = setInterval(() => {
      step += 1;
      const t = step / totalSteps;
      const lat = startLat + (targetLat - startLat) * t;
      const lng = startLng + (targetLng - startLng) * t;
      setAmbulance((prev) =>
        prev
          ? {
              ...prev,
              current_lat: Number(lat.toFixed(6)),
              current_lng: Number(lng.toFixed(6)),
              speed_kmh: step < totalSteps ? 50 : 0,
              current_status: step < totalSteps ? 'ON_THE_WAY_TO_HOSPITAL' : 'REACHED_HOSPITAL',
            }
          : prev
      );
      if (step >= totalSteps && simTimerRef.current) {
        clearInterval(simTimerRef.current);
        simTimerRef.current = null;
        setIsSimulating(false);
      }
    }, 850);
  };

  const handleSaveVitals = async (e: React.FormEvent) => {
    e.preventDefault();
    const activeEm = emergencies.find((em) => em.assigned_ambulance_id === ambulance?.id) || emergencies[0];
    if (!activeEm) return;

    try {
      await api.createPatientRecord({
        emergency_id: activeEm.id,
        hospital_id: nearestHospital?.id || activeEm.assigned_hospital_id || 1,
        patient_name: 'Patient In-Transit (Paramedic Logged)',
        reported_injuries: activeEm.description || 'Trauma from incident site',
        vitals_summary: `BP: ${vitalsBP}, Pulse: ${vitalsPulse}, SpO2: ${vitalsSpO2}`,
        initial_treatment_notes: vitalsNotes,
        status: 'TRANSPORTING',
      });
      setVitalsSaved(true);
      setTimeout(() => setVitalsSaved(false), 3000);
    } catch (err: any) {
      alert('Error saving vitals: ' + err.message);
    }
  };

  const activeEmergency =
    emergencies.find((em) => em.assigned_ambulance_id === ambulance?.id && em.status !== 'RESOLVED') || null;

  const cockpitMarkers: any[] = [
    {
      id: 'user-area',
      lat: location.lat,
      lng: location.lng,
      type: 'user',
      title: 'Assigned Dispatch Area',
      subtitle: location.address,
      badge: 'LIVE AREA',
    },
  ];
  if (ambulance) {
    cockpitMarkers.push({
      id: `amb-${ambulance.id}`,
      lat: ambulance.current_lat,
      lng: ambulance.current_lng,
      type: 'ambulance',
      title: ambulance.vehicle_number,
      subtitle: `${ambulance.driver_name} • ${ambulance.speed_kmh} km/h`,
      status: ambulance.current_status,
      badge: 'THIS VEHICLE',
    });
  }
  if (nearestHospital) {
    cockpitMarkers.push({
      id: `hosp-${nearestHospital.id}`,
      lat: nearestHospital.latitude,
      lng: nearestHospital.longitude,
      type: 'hospital',
      title: nearestHospital.name,
      subtitle: nearestHospital.address,
      badge: 'TARGET HOSPITAL',
    });
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-vital-600 mb-1">
            <Navigation className="w-4 h-4 text-vital-600" />
            Ambulance Paramedic & Operator Cockpit • {location.city} Sector
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            Ambulance: {ambulance ? ambulance.vehicle_number : 'Syncing Fleet...'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {ambulance ? (
              <>Lead Paramedic: <strong>{ambulance.driver_name}</strong> • Phone: {ambulance.driver_phone}</>
            ) : (
              <>Connecting regional dispatch units near {location.city || 'current area'}...</>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {fleet.length > 0 && (
            <div>
              <label htmlFor="cockpit-unit-select" className="sr-only">Select active ambulance</label>
              <select
                id="cockpit-unit-select"
                value={selectedAmbulanceId || ''}
                onChange={(e) => {
                  const id = Number(e.target.value);
                  setSelectedAmbulanceId(id);
                  const found = fleet.find((f) => f.id === id) || null;
                  setAmbulance(found);
                }}
                className="text-xs p-2 rounded-xl border border-slate-300 bg-white font-bold text-slate-800"
              >
                {fleet.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.vehicle_number} ({u.distance_km ?? '?'} km)
                  </option>
                ))}
              </select>
            </div>
          )}

          {ambulance && <StatusBadge status={ambulance.current_status} />}
          <button
            type="button"
            onClick={handleSimulateRoute}
            disabled={isSimulating || !ambulance}
            className="flex items-center gap-1.5 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-subtle transition-all disabled:opacity-60"
          >
            <Play className="w-3.5 h-3.5" />
            {isSimulating ? 'Simulating GPS...' : 'Simulate GPS Route'}
          </button>
          <button
            type="button"
            onClick={() => void loadData()}
            aria-label="Refresh ambulance cockpit"
            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <LiveLocationBar compact={false} />

      {/* Embedded Live Route Map */}
      {ambulance && (
        <div className="h-[320px] rounded-2xl overflow-hidden border border-slate-200 shadow-card">
          <LeafletMap
            center={[ambulance.current_lat, ambulance.current_lng]}
            zoom={13}
            markers={cockpitMarkers}
            routeCoordinates={
              nearestHospital
                ? [
                    [ambulance.current_lat, ambulance.current_lng],
                    [nearestHospital.latitude, nearestHospital.longitude],
                  ]
                : []
            }
            className="h-full w-full"
          />
        </div>
      )}

      {/* ACTIVE CALL CARD */}
      <div className="medical-card p-6 border-l-4 border-l-brand-600 space-y-6 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <span className="px-2.5 py-0.5 rounded-full bg-emergency-50 text-emergency-700 font-black text-xs border border-emergency-200">
              {activeEmergency ? `ACTIVE ASSIGNMENT (${activeEmergency.emergency_code})` : `REGIONAL STANDBY (${location.city.toUpperCase()})`}
            </span>
            <h2 className="text-xl font-black text-slate-900 mt-2">
              {activeEmergency ? activeEmergency.accident_type : `Ready for Dispatch near ${location.address}`}
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              {activeEmergency
                ? activeEmergency.description
                : ambulance
                ? `Unit ${ambulance.vehicle_number} positioned at GPS ${ambulance.current_lat.toFixed(4)}°N, ${ambulance.current_lng.toFixed(4)}°E.`
                : `Synchronizing regional ambulance telemetry near ${location.city || 'active zone'}...`}
            </p>
          </div>

          <div className="sm:text-right">
            <span className="text-xs text-slate-500">Nearest Receiving Hospital</span>
            <h3 className="text-sm font-black text-slate-900">{nearestHospital?.name || 'Local Emergency Hospital'}</h3>
            <span className="text-xs font-bold text-vital-600">Green Corridor Armed</span>
          </div>
        </div>

        {/* Stepper advancement */}
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Current Mission Status
            </span>
            <button
              type="button"
              onClick={advanceStatus}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-subtle transition-all"
            >
              Advance to Next Step <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {PROGRESS_STEPS.map((st, i) => {
              const isCurrent = ambulance?.current_status === st;
              return (
                <span
                  key={st}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                    isCurrent
                      ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  {i + 1}. {st.replace(/_/g, ' ')}
                </span>
              );
            })}
          </div>
        </div>

        {/* In-Transit Patient Vitals Form */}
        <form onSubmit={handleSaveVitals} className="space-y-4 pt-2 border-t border-slate-100">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
            <Activity className="w-4 h-4 text-brand-600" />
            Transmit In-Transit Patient Vitals to Hospital ER
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="vitals-bp" className="block text-xs font-bold text-slate-600 mb-1">Blood Pressure</label>
              <input
                id="vitals-bp"
                type="text"
                value={vitalsBP}
                onChange={(e) => setVitalsBP(e.target.value)}
                className="w-full text-xs p-2.5 rounded-lg border border-slate-300 text-slate-800"
                placeholder="120/80"
              />
            </div>
            <div>
              <label htmlFor="vitals-pulse" className="block text-xs font-bold text-slate-600 mb-1">Heart Rate / Pulse</label>
              <input
                id="vitals-pulse"
                type="text"
                value={vitalsPulse}
                onChange={(e) => setVitalsPulse(e.target.value)}
                className="w-full text-xs p-2.5 rounded-lg border border-slate-300 text-slate-800"
                placeholder="100 bpm"
              />
            </div>
            <div>
              <label htmlFor="vitals-spo2" className="block text-xs font-bold text-slate-600 mb-1">Oxygen Saturation (SpO2)</label>
              <input
                id="vitals-spo2"
                type="text"
                value={vitalsSpO2}
                onChange={(e) => setVitalsSpO2(e.target.value)}
                className="w-full text-xs p-2.5 rounded-lg border border-slate-300 text-slate-800"
                placeholder="96%"
              />
            </div>
          </div>

          <div>
            <label htmlFor="vitals-notes" className="block text-xs font-bold text-slate-600 mb-1">Paramedic Vitals & Resuscitation Notes</label>
            <textarea
              id="vitals-notes"
              value={vitalsNotes}
              onChange={(e) => setVitalsNotes(e.target.value)}
              rows={2}
              className="w-full text-xs p-2.5 rounded-lg border border-slate-300 text-slate-800 resize-none"
            />
          </div>

          <div className="flex items-center justify-between">
            {vitalsSaved ? (
              <span role="status" className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" /> Vitals transmitted to {nearestHospital?.name || 'ER Bay'}!
              </span>
            ) : (
              <span className="text-xs text-slate-400">Streamed in real-time to receiving doctors</span>
            )}

            <button
              type="submit"
              className="px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-subtle"
            >
              Transmit Vitals Now
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
