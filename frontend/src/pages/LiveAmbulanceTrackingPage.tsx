import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Navigation, PhoneCall, Clock, Gauge, Fuel, ShieldAlert,
  Hospital, CheckCircle2, Play, AlertCircle, RefreshCw
} from 'lucide-react';
import { api } from '../services/api';
import { wsClient } from '../services/websocket';
import { LeafletMap } from '../components/LeafletMap';
import { StatusBadge } from '../components/StatusBadge';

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
  const emergencyCode = searchParams.get('code') || 'SOS-2026-9182';

  const [emergency, setEmergency] = useState<any | null>(null);
  const [ambulance, setAmbulance] = useState<any | null>(null);
  const [hospital, setHospital] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSimulating, setIsSimulating] = useState(false);

  async function loadData() {
    try {
      setLoading(true);
      const em = await api.getEmergencyByCode(emergencyCode);
      setEmergency(em);
      if (em.assigned_ambulance_id) {
        const amb = await api.getAmbulance(em.assigned_ambulance_id);
        setAmbulance(amb);
      }
      if (em.assigned_hospital_id) {
        const hosp = await api.getHospital(em.assigned_hospital_id);
        setHospital(hosp);
      }
    } catch (e) {
      console.warn('Could not load specific emergency, loading active fleet ambulance:', e);
      const fleet = await api.getAmbulances();
      if (fleet.length > 0) {
        setAmbulance(fleet[1] || fleet[0]);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();

    // Listen to real-time GPS updates from WebSockets
    const unsubGps = wsClient.on('AMBULANCE_GPS_UPDATE', (data) => {
      setAmbulance((prev: any) => {
        if (!prev || prev.id === data.ambulance_id) {
          return {
            ...prev,
            current_lat: data.latitude,
            current_lng: data.longitude,
            speed_kmh: data.speed_kmh,
            current_status: data.status,
          };
        }
        return prev;
      });
    });

    const unsubStatus = wsClient.on('AMBULANCE_STATUS_UPDATE', (data) => {
      setAmbulance((prev: any) => (prev?.id === data.ambulance_id ? { ...prev, current_status: data.status } : prev));
    });

    return () => {
      unsubGps();
      unsubStatus();
    };
  }, [emergencyCode]);

  const handleSimulate = async () => {
    if (!ambulance) return;
    setIsSimulating(true);
    try {
      // Simulate route towards AIIMS Hospital
      const targetLat = hospital ? hospital.latitude : 28.5672;
      const targetLng = hospital ? hospital.longitude : 77.2100;
      await api.simulateAmbulanceRoute(ambulance.id, targetLat, targetLng);
    } catch (err: any) {
      alert('Error triggering simulation: ' + err.message);
    } finally {
      setTimeout(() => setIsSimulating(false), 2000);
    }
  };

  const currentStepIdx = ambulance
    ? STATUS_STEPS.indexOf(ambulance.current_status)
    : 1;

  const markers: any[] = [];
  if (ambulance) {
    markers.push({
      id: `amb-${ambulance.id}`,
      lat: ambulance.current_lat,
      lng: ambulance.current_lng,
      type: 'ambulance',
      title: `Ambulance ${ambulance.vehicle_number}`,
      subtitle: `Driver: ${ambulance.driver_name} • Speed: ${ambulance.speed_kmh} km/h`,
      status: ambulance.current_status,
      badge: 'LIVE GPS',
    });
  }
  if (emergency) {
    markers.push({
      id: `em-${emergency.id}`,
      lat: emergency.latitude,
      lng: emergency.longitude,
      type: 'incident',
      title: `Incident: ${emergency.emergency_code}`,
      subtitle: emergency.accident_type,
      badge: 'Accident Site',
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-brand-600 mb-1">
            <span className="w-2 h-2 rounded-full bg-vital-500 animate-ping-slow"></span>
            Real-Time Satellite Telemetry
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            Live Ambulance Tracking & Route Guidance
          </h1>
          {emergency && (
            <p className="text-xs text-slate-500 mt-1">
              Tracking Incident Code: <strong className="text-slate-800">{emergency.emergency_code}</strong> • Category: {emergency.accident_type}
            </p>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadData}
            className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-all"
            title="Refresh status"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          <button
            onClick={handleSimulate}
            disabled={isSimulating}
            className="flex items-center gap-2 px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-subtle transition-all"
          >
            <Play className="w-4 h-4" />
            {isSimulating ? 'Simulating Movement...' : 'Simulate Live GPS Route'}
          </button>
        </div>
      </div>

      {/* STATUS STEPPER PROGRESS BAR */}
      <div className="medical-card p-6 overflow-x-auto">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4">
          Emergency Dispatch Lifecycle
        </h3>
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
              center={ambulance ? [ambulance.current_lat, ambulance.current_lng] : [28.5700, 77.2080]}
              zoom={13}
              markers={markers}
              routeCoordinates={routeCoordinates}
              className="h-full w-full"
            />
          </div>

          {/* Telemetry Bar */}
          {ambulance && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="medical-card p-4">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold mb-1">
                  <Gauge className="w-4 h-4 text-brand-600" /> Current Speed
                </div>
                <div className="text-xl font-black text-slate-900">{ambulance.speed_kmh} <span className="text-xs font-normal text-slate-500">km/h</span></div>
              </div>

              <div className="medical-card p-4">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold mb-1">
                  <Fuel className="w-4 h-4 text-amber-500" /> Fuel Level
                </div>
                <div className="text-xl font-black text-slate-900">{ambulance.fuel_level}%</div>
              </div>

              <div className="medical-card p-4">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold mb-1">
                  <Clock className="w-4 h-4 text-vital-600" /> Estimated ETA
                </div>
                <div className="text-xl font-black text-vital-600">~6 mins</div>
              </div>

              <div className="medical-card p-4">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold mb-1">
                  <ShieldAlert className="w-4 h-4 text-emergency-600" /> Traffic Clearance
                </div>
                <div className="text-xs font-black text-emerald-600 mt-1">GREEN CORRIDOR</div>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar Info Cards */}
        <div className="space-y-6">
          {/* Ambulance Card */}
          {ambulance ? (
            <div className="medical-card p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Assigned Vehicle</span>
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
              No ambulance currently assigned to this incident code.
            </div>
          )}

          {/* Destination Hospital Card */}
          {hospital && (
            <div className="medical-card p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-brand-600">Destination Hospital</span>
                  <h3 className="text-base font-black text-slate-900">{hospital.name}</h3>
                </div>
                <span className="px-2 py-0.5 rounded bg-brand-50 text-brand-700 font-bold text-xs">
                  {hospital.hospital_type}
                </span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-50">
                  <span className="text-slate-500">Address:</span>
                  <span className="font-semibold text-slate-800 text-right max-w-[180px]">{hospital.address}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-50">
                  <span className="text-slate-500">Level-1 Trauma:</span>
                  <span className="font-bold text-vital-600">{hospital.is_trauma_center ? 'Yes, Certified' : 'General ER'}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-50">
                  <span className="text-slate-500">ICU Status:</span>
                  <span className="font-bold text-emerald-600">Beds Pre-Reserved</span>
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
