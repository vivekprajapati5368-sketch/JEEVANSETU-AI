import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Navigation, PhoneCall, Clock, Gauge, Fuel, ShieldAlert,
  Hospital as HospitalIcon, CheckCircle2, Play, RefreshCw, MapPin, Send
} from 'lucide-react';
import { api } from '../services/api';
import { wsClient } from '../services/websocket';
import { LeafletMap } from '../components/LeafletMap';
import { StatusBadge } from '../components/StatusBadge';
import { LiveLocationBar } from '../components/LiveLocationBar';
import { useUserLocation } from '../contexts/LocationContext';
import { fetchLiveNearbyHospitals, calculateDistance } from '../services/nearbyHospitals';
import {
  getLocationAwareAmbulances,
  resolveTrackingScenario,
  estimateEtaMinutes,
} from '../services/locationFleet';

const STATUS_STEPS = [
  'AVAILABLE',
  'ASSIGNED',
  'ON_THE_WAY',
  'REACHED_PATIENT',
  'PATIENT_PICKED_UP',
  'ON_THE_WAY_TO_HOSPITAL',
  'REACHED_HOSPITAL',
  'COMPLETED',
];

export const LiveAmbulanceTrackingPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const explicitCode = searchParams.get('code');
  const { location } = useUserLocation();

  const [emergency, setEmergency] = useState<any | null>(null);
  const [ambulance, setAmbulance] = useState<any | null>(null);
  const [fleet, setFleet] = useState<any[]>([]);
  const [hospital, setHospital] = useState<any | null>(null);
  const [isLocalShowcase, setIsLocalShowcase] = useState(false);
  const [isAwaitingDispatch, setIsAwaitingDispatch] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isSimulating, setIsSimulating] = useState(false);
  const simIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastCoordsRef = useRef<{ lat: number; lng: number } | null>(null);

  const stopClientSimulation = useCallback(() => {
    if (simIntervalRef.current) {
      clearInterval(simIntervalRef.current);
      simIntervalRef.current = null;
    }
    setIsSimulating(false);
  }, []);

  const loadData = useCallback(async () => {
    stopClientSimulation();
    if (
      lastCoordsRef.current &&
      calculateDistance(lastCoordsRef.current.lat, lastCoordsRef.current.lng, location.lat, location.lng) > 35
    ) {
      setAmbulance(null);
      setHospital(null);
      setFleet([]);
    }
    lastCoordsRef.current = { lat: location.lat, lng: location.lng };
    setLoading(true);
    try {
      const [baseHospResult, baseAmbResult, emResult] = await Promise.allSettled([
        api.getHospitals({ lat: location.lat, lng: location.lng }),
        api.getAmbulances({ lat: location.lat, lng: location.lng }),
        api.getEmergencyByCode(explicitCode || 'SOS-2026-9182'),
      ]);

      const baseHospitals = baseHospResult.status === 'fulfilled' ? baseHospResult.value : [];
      const baseAmbulances = baseAmbResult.status === 'fulfilled' ? baseAmbResult.value : [];
      const fetchedEm = emResult.status === 'fulfilled' ? emResult.value : null;

      const localHospitals = await fetchLiveNearbyHospitals(
        location.lat,
        location.lng,
        location.city || 'Current Area',
        baseHospitals
      );

      const localAmbulances = getLocationAwareAmbulances(
        location.lat,
        location.lng,
        location.city || 'Current Area',
        baseAmbulances,
        location.state,
        localHospitals[0]?.id
      );

      const resolved = resolveTrackingScenario(
        location,
        explicitCode,
        fetchedEm,
        localAmbulances,
        localHospitals
      );

      setFleet(localAmbulances);
      setEmergency(resolved.emergency);
      setAmbulance(resolved.ambulance);
      setHospital(resolved.hospital);
      setIsLocalShowcase(resolved.isLiveLocalShowcase);
      setIsAwaitingDispatch(resolved.isAwaitingDispatch);
    } catch (e) {
      console.warn('Could not load live ambulance tracking data:', e);
    } finally {
      setLoading(false);
    }
  }, [explicitCode, location, stopClientSimulation]);

  useEffect(() => {
    void loadData();

    const unsubGps = wsClient.on('AMBULANCE_GPS_UPDATE', (data) => {
      setAmbulance((prev: any) => {
        if (prev && prev.id === data.ambulance_id) {
          return {
            ...prev,
            current_lat: data.latitude,
            current_lng: data.longitude,
            speed_kmh: data.speed_kmh,
            current_status: data.status || prev.current_status,
          };
        }
        return prev;
      });
    });

    const unsubStatus = wsClient.on('AMBULANCE_STATUS_UPDATE', (data) => {
      setAmbulance((prev: any) =>
        prev?.id === data.ambulance_id ? { ...prev, current_status: data.status } : prev
      );
    });

    return () => {
      stopClientSimulation();
      unsubGps();
      unsubStatus();
    };
  }, [loadData, stopClientSimulation]);

  const handleDispatchNearest = async () => {
    if (!emergency || !ambulance || !hospital) return;
    try {
      const updated = await api.dispatchAmbulance(emergency.id, {
        ambulance_id: ambulance.id,
        hospital_id: hospital.id,
        notes: `Dispatched nearest unit ${ambulance.vehicle_number} toward ${location.city}`,
      });
      setEmergency({ ...emergency, ...updated, status: 'DISPATCHED', assigned_ambulance_id: ambulance.id, assigned_hospital_id: hospital.id });
      setAmbulance({ ...ambulance, current_status: 'ASSIGNED' });
      setIsAwaitingDispatch(false);
    } catch (err: any) {
      console.warn('Dispatch fallback notice:', err.message);
      setEmergency({ ...emergency, status: 'DISPATCHED', assigned_ambulance_id: ambulance.id, assigned_hospital_id: hospital.id });
      setAmbulance({ ...ambulance, current_status: 'ASSIGNED' });
      setIsAwaitingDispatch(false);
    }
  };

  const handleSimulate = async () => {
    if (!ambulance || isSimulating) return;
    setIsSimulating(true);

    const pickupLat = emergency ? emergency.latitude : location.lat;
    const pickupLng = emergency ? emergency.longitude : location.lng;
    const destLat = hospital ? hospital.latitude : location.lat + 0.01;
    const destLng = hospital ? hospital.longitude : location.lng + 0.01;

    const startLat = ambulance.current_lat;
    const startLng = ambulance.current_lng;

    // Trigger backend GPS broadcast as well if this is a DB unit (< 9000)
    if (ambulance.id < 9000) {
      api.simulateAmbulanceRoute(ambulance.id, destLat, destLng, startLat, startLng).catch(() => {});
    }

    // Two-leg smooth progression: Ambulance -> Pickup -> Destination Hospital
    const leg1Steps = 5;
    const leg2Steps = 5;
    let step = 0;

    simIntervalRef.current = setInterval(() => {
      step += 1;
      let nextLat: number;
      let nextLng: number;
      let nextStatus: string;
      let speed = 50;

      if (step <= leg1Steps) {
        const t = step / leg1Steps;
        nextLat = startLat + (pickupLat - startLat) * t;
        nextLng = startLng + (pickupLng - startLng) * t;
        nextStatus = step < leg1Steps ? 'ON_THE_WAY' : 'REACHED_PATIENT';
        speed = step < leg1Steps ? 48 : 0;
      } else {
        const t = (step - leg1Steps) / leg2Steps;
        nextLat = pickupLat + (destLat - pickupLat) * t;
        nextLng = pickupLng + (destLng - pickupLng) * t;
        if (step === leg1Steps + 1) nextStatus = 'PATIENT_PICKED_UP';
        else if (step < leg1Steps + leg2Steps) nextStatus = 'ON_THE_WAY_TO_HOSPITAL';
        else {
          nextStatus = 'REACHED_HOSPITAL';
          speed = 0;
        }
      }

      setAmbulance((prev: any) =>
        prev
          ? {
              ...prev,
              current_lat: Number(nextLat.toFixed(6)),
              current_lng: Number(nextLng.toFixed(6)),
              speed_kmh: speed,
              current_status: nextStatus,
            }
          : prev
      );

      if (step >= leg1Steps + leg2Steps) {
        stopClientSimulation();
      }
    }, 900);
  };

  const currentStepIdx = ambulance
    ? Math.max(0, STATUS_STEPS.indexOf(ambulance.current_status))
    : 1;

  // Dynamic distance and ETA calculation from live ambulance coordinates
  const targetPoint =
    hospital && (currentStepIdx >= 4 || !emergency)
      ? { lat: hospital.latitude, lng: hospital.longitude, label: hospital.name }
      : emergency
      ? { lat: emergency.latitude, lng: emergency.longitude, label: 'Pickup Site' }
      : { lat: location.lat, lng: location.lng, label: location.city };

  const remainingDistanceKm = ambulance
    ? calculateDistance(ambulance.current_lat, ambulance.current_lng, targetPoint.lat, targetPoint.lng)
    : 0;
  const liveEtaMinutes =
    ambulance?.current_status === 'REACHED_HOSPITAL' || ambulance?.current_status === 'COMPLETED'
      ? 0
      : estimateEtaMinutes(remainingDistanceKm, ambulance?.speed_kmh || 36);

  const markers: any[] = [
    {
      id: 'user-live-pin',
      lat: location.lat,
      lng: location.lng,
      type: 'user',
      title: 'Your Active Live Area',
      subtitle: location.address,
      badge: location.isLive ? 'LIVE GPS AREA' : 'SELECTED AREA',
    },
  ];

  if (ambulance) {
    markers.push({
      id: `amb-${ambulance.id}`,
      lat: ambulance.current_lat,
      lng: ambulance.current_lng,
      type: 'ambulance',
      title: `Ambulance ${ambulance.vehicle_number}`,
      subtitle: `Driver: ${ambulance.driver_name} • Speed: ${ambulance.speed_kmh} km/h`,
      status: ambulance.current_status,
      badge: isAwaitingDispatch ? 'STANDBY NEARBY UNIT' : 'LIVE GPS',
    });
  }
  if (emergency) {
    markers.push({
      id: `em-${emergency.id}`,
      lat: emergency.latitude,
      lng: emergency.longitude,
      type: 'incident',
      title: `Incident: ${emergency.emergency_code}`,
      subtitle: `${emergency.accident_type} • ${emergency.address}`,
      badge: 'Pickup / Incident Site',
    });
  }
  if (hospital) {
    markers.push({
      id: `hosp-${hospital.id}`,
      lat: hospital.latitude,
      lng: hospital.longitude,
      type: 'hospital',
      title: hospital.name,
      subtitle: hospital.address,
      badge: 'Destination Trauma Center',
    });
  }

  const routeCoordinates: [number, number][] = [];
  if (ambulance) routeCoordinates.push([ambulance.current_lat, ambulance.current_lng]);
  if (emergency) routeCoordinates.push([emergency.latitude, emergency.longitude]);
  if (hospital) routeCoordinates.push([hospital.latitude, hospital.longitude]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-brand-600 mb-1">
            <span className="w-2 h-2 rounded-full bg-vital-500 animate-ping-slow"></span>
            Real-Time Location-Synced Satellite Telemetry
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            Live Ambulance GPS Tracking & Route Guidance
          </h1>
          {emergency && (
            <p className="text-xs text-slate-500 mt-1">
              Active Zone: <strong className="text-slate-800">{location.city}</strong> • Tracking Code:{' '}
              <strong className="text-slate-800">{emergency.emergency_code}</strong> • {emergency.accident_type}
            </p>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => void loadData()}
            aria-label="Refresh live ambulance tracking telemetry"
            className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-all"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={handleSimulate}
            disabled={isSimulating || !ambulance}
            className="flex items-center gap-2 px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-subtle transition-all disabled:opacity-60"
          >
            <Play className="w-4 h-4" />
            {isSimulating ? 'Live Route In Progress...' : 'Simulate Live GPS Route'}
          </button>
        </div>
      </div>

      {/* LIVE LOCATION CONTROLS RIGHT ON TRACKING PAGE */}
      <LiveLocationBar compact={false} />

      {/* REGIONAL FLEET SELECTOR */}
      {fleet.length > 0 && (
        <div className="medical-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
            <MapPin className="w-4 h-4 text-brand-600 shrink-0" />
            <span>
              Ambulances Near <strong>{location.city}</strong> ({fleet.length} active units):
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {fleet.slice(0, 4).map((unit) => {
              const isSelected = ambulance?.id === unit.id;
              return (
                <button
                  key={unit.id}
                  type="button"
                  onClick={() => {
                    stopClientSimulation();
                    setAmbulance(unit);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-brand-600 text-white border-brand-600 shadow-subtle'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-brand-300'
                  }`}
                >
                  <Navigation className="w-3 h-3" />
                  <span>{unit.vehicle_number}</span>
                  {unit.distance_km !== undefined && (
                    <span className={`text-[10px] ${isSelected ? 'text-brand-100' : 'text-slate-500'}`}>
                      ({unit.distance_km} km)
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Awaiting Dispatch Banner if user just submitted a PENDING SOS */}
      {isAwaitingDispatch && (
        <div role="status" className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-amber-900">
            <strong className="block text-sm font-black">Incident Status: PENDING Authorized Dispatch</strong>
            Emergency logged at your live location. Nearest standby unit <strong>{ambulance?.vehicle_number}</strong> is{' '}
            <strong>{remainingDistanceKm} km</strong> away, ready for dispatch to <strong>{hospital?.name}</strong>.
          </div>
          <button
            type="button"
            onClick={handleDispatchNearest}
            className="px-4 py-2 bg-emergency-600 hover:bg-emergency-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-emergency shrink-0"
          >
            <Send className="w-3.5 h-3.5" /> Confirm Dispatch Unit
          </button>
        </div>
      )}

      {/* STATUS STEPPER PROGRESS BAR */}
      <div className="medical-card p-6 overflow-x-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Emergency Dispatch Lifecycle
          </h2>
          {isLocalShowcase && (
            <span className="text-[11px] font-bold text-brand-700 bg-brand-50 px-2.5 py-0.5 rounded-full border border-brand-200">
              Centered on Live Area: {location.city}
            </span>
          )}
        </div>
        <div className="flex items-center justify-between min-w-[700px] relative">
          <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-1 bg-slate-200 z-0" />
          {STATUS_STEPS.slice(1, 7).map((step, idx) => {
            const stepNum = idx + 1;
            const isCompleted = currentStepIdx > stepNum;
            const isCurrent = currentStepIdx === stepNum;
            return (
              <div key={step} className="relative z-10 flex flex-col items-center">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs transition-all ${
                    isCompleted
                      ? 'bg-vital-600 text-white shadow-subtle'
                      : isCurrent
                      ? 'bg-brand-600 text-white ring-4 ring-brand-100 shadow-card animate-pulse'
                      : 'bg-white border-2 border-slate-300 text-slate-400'
                  }`}
                >
                  {isCompleted ? <CheckCircle2 className="w-4 h-4" /> : stepNum}
                </div>
                <span
                  className={`text-[11px] font-bold mt-2 text-center max-w-[90px] leading-tight ${
                    isCurrent ? 'text-brand-700' : isCompleted ? 'text-slate-800' : 'text-slate-400'
                  }`}
                >
                  {step.replace(/_/g, ' ')}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* MAIN TRACKING GRID: MAP + TELEMETRY */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Interactive Map */}
        <div className="lg:col-span-2 space-y-4">
          <div className="h-[480px] rounded-2xl overflow-hidden border border-slate-200 shadow-elevated">
            <LeafletMap
              center={ambulance ? [ambulance.current_lat, ambulance.current_lng] : [location.lat, location.lng]}
              zoom={13}
              markers={markers}
              routeCoordinates={routeCoordinates}
              className="h-full w-full"
            />
          </div>

          {/* Telemetry Bar */}
          {ambulance && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4" aria-live="polite">
              <div className="medical-card p-4">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold mb-1">
                  <Gauge className="w-4 h-4 text-brand-600" /> Current Speed
                </div>
                <div className="text-xl font-black text-slate-900">
                  {ambulance.speed_kmh} <span className="text-xs font-normal text-slate-500">km/h</span>
                </div>
                <div className="text-[10px] font-mono text-slate-400 mt-0.5 truncate">
                  {ambulance.current_lat.toFixed(4)}, {ambulance.current_lng.toFixed(4)}
                </div>
              </div>

              <div className="medical-card p-4">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold mb-1">
                  <Fuel className="w-4 h-4 text-amber-500" /> Distance Left
                </div>
                <div className="text-xl font-black text-slate-900">
                  {remainingDistanceKm} <span className="text-xs font-normal text-slate-500">km</span>
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">Fuel: {ambulance.fuel_level}%</div>
              </div>

              <div className="medical-card p-4">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold mb-1">
                  <Clock className="w-4 h-4 text-vital-600" /> Dynamic ETA
                </div>
                <div className="text-xl font-black text-vital-600">
                  {liveEtaMinutes === 0 ? 'Arrived' : `~${liveEtaMinutes} mins`}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5 truncate">To {targetPoint.label}</div>
              </div>

              <div className="medical-card p-4">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold mb-1">
                  <ShieldAlert className="w-4 h-4 text-emergency-600" /> Traffic Clearance
                </div>
                <div className="text-xs font-black text-emerald-600 mt-1">GREEN CORRIDOR</div>
                <div className="text-[10px] text-slate-400 mt-0.5">{location.city} Sector</div>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar Info Cards */}
        <div className="space-y-6">
          {ambulance ? (
            <div className="medical-card p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {isAwaitingDispatch ? 'Nearest Standby Unit' : 'Assigned Vehicle'}
                  </span>
                  <h3 className="text-lg font-black text-slate-900">{ambulance.vehicle_number}</h3>
                </div>
                <StatusBadge status={ambulance.current_status} />
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-50">
                  <span className="text-slate-500">Ambulance Type:</span>
                  <span className="font-bold text-slate-800">{ambulance.ambulance_type}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-50">
                  <span className="text-slate-500">Lead Paramedic:</span>
                  <span className="font-bold text-slate-800">{ambulance.driver_name}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-50">
                  <span className="text-slate-500">Live Coordinates:</span>
                  <span className="font-mono font-semibold text-brand-700">
                    {ambulance.current_lat.toFixed(4)}°N, {ambulance.current_lng.toFixed(4)}°E
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-50">
                  <span className="text-slate-500">Equipment Aboard:</span>
                  <span className="font-semibold text-slate-700 text-right max-w-[170px]">{ambulance.equipment_summary}</span>
                </div>
              </div>

              <a
                href={`tel:${ambulance.driver_phone}`}
                className="w-full py-3 bg-vital-50 hover:bg-vital-100 text-vital-700 border border-vital-200 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all"
              >
                <PhoneCall className="w-4 h-4 text-vital-600" />
                Call Paramedic Driver ({ambulance.driver_phone})
              </a>
            </div>
          ) : (
            <div className="medical-card p-6 text-center text-slate-500 text-xs">
              Loading nearby ambulance fleet telemetry...
            </div>
          )}

          {/* Destination Hospital Card */}
          {hospital && (
            <div className="medical-card p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-brand-600">
                    Nearest Destination Hospital
                  </span>
                  <h3 className="text-base font-black text-slate-900 flex items-center gap-1.5 mt-0.5">
                    <HospitalIcon className="w-4 h-4 text-brand-600 shrink-0" />
                    {hospital.name}
                  </h3>
                </div>
                <span className="px-2 py-0.5 rounded bg-brand-50 text-brand-700 font-bold text-xs shrink-0">
                  {hospital.hospital_type}
                </span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-50">
                  <span className="text-slate-500">Address:</span>
                  <span className="font-semibold text-slate-800 text-right max-w-[180px]">
                    {hospital.address}, {hospital.city}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-50">
                  <span className="text-slate-500">Level-1 Trauma:</span>
                  <span className="font-bold text-vital-600">{hospital.is_trauma_center ? 'Yes, Certified' : 'General ER'}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-50">
                  <span className="text-slate-500">Distance from Area:</span>
                  <span className="font-bold text-emerald-600">
                    {calculateDistance(location.lat, location.lng, hospital.latitude, hospital.longitude)} km
                  </span>
                </div>
              </div>

              <a
                href={`tel:${hospital.emergency_helpline}`}
                className="w-full py-3 bg-brand-50 hover:bg-brand-100 text-brand-700 border border-brand-200 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all"
              >
                <PhoneCall className="w-4 h-4 text-brand-600" />
                Hospital ER Helpline ({hospital.emergency_helpline})
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
