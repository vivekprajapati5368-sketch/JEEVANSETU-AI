import React, { useState, useEffect } from 'react';
import {
  Navigation, CheckCircle2, Play, PhoneCall, ShieldAlert,
  Clock, Heart, Activity, AlertCircle, ArrowRight
} from 'lucide-react';
import { api } from '../../services/api';
import { wsClient } from '../../services/websocket';
import { Ambulance, EmergencyReport, AmbulanceStatus } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';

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
  const [ambulanceId] = useState(2); // DL-01-EA-1002 default
  const [ambulance, setAmbulance] = useState<Ambulance | null>(null);
  const [emergencies, setEmergencies] = useState<EmergencyReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSimulating, setIsSimulating] = useState(false);

  // Vitals input state
  const [vitalsBP, setVitalsBP] = useState('115/75');
  const [vitalsPulse, setVitalsPulse] = useState('108 bpm');
  const [vitalsSpO2, setVitalsSpO2] = useState('95%');
  const [vitalsNotes, setVitalsNotes] = useState('Patient conscious. Oxygen via nasal cannula 4L/min.');
  const [vitalsSaved, setVitalsSaved] = useState(false);

  async function loadData() {
    try {
      setLoading(true);
      const [amb, emList] = await Promise.all([
        api.getAmbulance(ambulanceId),
        api.getEmergencies(),
      ]);
      setAmbulance(amb);
      setEmergencies(emList);
    } catch (e) {
      console.warn('Error loading ambulance dashboard:', e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();

    const unsubGps = wsClient.on('AMBULANCE_GPS_UPDATE', (data) => {
      if (data.ambulance_id === ambulanceId) {
        setAmbulance((prev) =>
          prev
            ? { ...prev, current_lat: data.latitude, current_lng: data.longitude, speed_kmh: data.speed_kmh }
            : prev
        );
      }
    });

    return () => unsubGps();
  }, [ambulanceId]);

  const advanceStatus = async () => {
    if (!ambulance) return;
    const currentIdx = PROGRESS_STEPS.indexOf(ambulance.current_status);
    if (currentIdx < PROGRESS_STEPS.length - 1) {
      const nextStatus = PROGRESS_STEPS[currentIdx + 1];
      try {
        await api.updateAmbulanceStatus(ambulance.id, {
          current_status: nextStatus,
          notes: `Paramedic advanced ambulance lifecycle to ${nextStatus}`,
        });
        loadData();
      } catch (err: any) {
        alert('Error updating status: ' + err.message);
      }
    }
  };

  const handleSimulateRoute = async () => {
    if (!ambulance) return;
    setIsSimulating(true);
    try {
      // AIIMS coordinates
      await api.simulateAmbulanceRoute(ambulance.id, 28.5672, 77.2100);
    } catch (err: any) {
      alert('Error triggering simulation: ' + err.message);
    } finally {
      setTimeout(() => setIsSimulating(false), 2000);
    }
  };

  const handleSaveVitals = async (e: React.FormEvent) => {
    e.preventDefault();
    const activeEm = emergencies.find((em) => em.assigned_ambulance_id === ambulanceId);
    if (!activeEm) return;

    try {
      await api.createPatientRecord({
        emergency_id: activeEm.id,
        hospital_id: activeEm.assigned_hospital_id || 1,
        patient_name: 'Patient In-Transit (Paramedic Logged)',
        reported_injuries: activeEm.description || 'Trauma from accident site',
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

  const activeEmergency = emergencies.find(
    (em) => em.assigned_ambulance_id === ambulanceId && em.status !== 'RESOLVED'
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-vital-600 mb-1">
            <Navigation className="w-4 h-4 text-vital-600" />
            Ambulance Paramedic & Operator Cockpit
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            Ambulance: {ambulance ? ambulance.vehicle_number : 'DL-01-EA-1002'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Lead Paramedic: <strong>{ambulance?.driver_name}</strong> • Phone: {ambulance?.driver_phone}
          </p>
        </div>

        {ambulance && (
          <div className="flex items-center gap-3">
            <StatusBadge status={ambulance.current_status} />
            <button
              onClick={handleSimulateRoute}
              disabled={isSimulating}
              className="flex items-center gap-1.5 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-subtle transition-all"
            >
              <Play className="w-3.5 h-3.5" />
              {isSimulating ? 'Simulating GPS...' : 'Simulate GPS Route'}
            </button>
          </div>
        )}
      </div>

      {/* ACTIVE CALL CARD */}
      {activeEmergency ? (
        <div className="medical-card p-6 border-l-4 border-l-brand-600 space-y-6 shadow-card">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <span className="px-2.5 py-0.5 rounded-full bg-emergency-50 text-emergency-700 font-black text-xs border border-emergency-200">
                ACTIVE ASSIGNMENT ({activeEmergency.emergency_code})
              </span>
              <h3 className="text-xl font-black text-slate-900 mt-2">
                {activeEmergency.accident_type}
              </h3>
              <p className="text-xs text-slate-600 mt-1">{activeEmergency.description}</p>
              <p className="text-xs text-slate-500 font-semibold mt-1">
                Caller: {activeEmergency.caller_name} ({activeEmergency.caller_phone})
              </p>
            </div>

            <div className="text-right">
              <span className="text-xs text-slate-500">Destination Hospital</span>
              <h4 className="text-sm font-black text-slate-900">AIIMS Trauma Center</h4>
              <span className="text-xs font-bold text-vital-600">Green Corridor Active</span>
            </div>
          </div>

          {/* Stepper advancement */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Current Mission Status
              </span>
              <button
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
                <label className="block text-xs font-bold text-slate-600 mb-1">Blood Pressure</label>
                <input
                  type="text"
                  value={vitalsBP}
                  onChange={(e) => setVitalsBP(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 text-slate-800"
                  placeholder="120/80"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Heart Rate / Pulse</label>
                <input
                  type="text"
                  value={vitalsPulse}
                  onChange={(e) => setVitalsPulse(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 text-slate-800"
                  placeholder="100 bpm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Oxygen Saturation (SpO2)</label>
                <input
                  type="text"
                  value={vitalsSpO2}
                  onChange={(e) => setVitalsSpO2(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 text-slate-800"
                  placeholder="96%"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Paramedic Vitals & Resuscitation Notes</label>
              <textarea
                value={vitalsNotes}
                onChange={(e) => setVitalsNotes(e.target.value)}
                rows={2}
                className="w-full text-xs p-2.5 rounded-lg border border-slate-300 text-slate-800 resize-none"
              />
            </div>

            <div className="flex items-center justify-between">
              {vitalsSaved ? (
                <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" /> Vitals transmitted successfully to AIIMS ER Bay!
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
      ) : (
        <div className="medical-card p-12 text-center text-slate-500 text-xs">
          Ambulance is currently on standby in South Delhi cluster. No active calls assigned.
        </div>
      )}
    </div>
  );
};
