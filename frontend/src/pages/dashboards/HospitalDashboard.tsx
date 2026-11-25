import React, { useState, useEffect, useCallback } from 'react';
import {
  Bell, CheckCircle2, AlertTriangle, ShieldAlert, ArrowRight, Building2, RefreshCw
} from 'lucide-react';
import { api } from '../../services/api';
import { wsClient } from '../../services/websocket';
import { HospitalNotification, HospitalPrepStatus } from '../../types';
import { useUserLocation } from '../../contexts/LocationContext';

const PREP_STEPS: HospitalPrepStatus[] = [
  'NOTIFICATION_RECEIVED',
  'STAFF_ALERTED',
  'DOCTOR_ACKNOWLEDGED',
  'BED_PREPARATION',
  'EMERGENCY_TEAM_READY',
  'PATIENT_ARRIVED',
  'TREATMENT_STARTED',
];

export const HospitalDashboard: React.FC = () => {
  const { location } = useUserLocation();
  const [hospitals, setHospitals] = useState<any[]>([]);
  const [hospitalId, setHospitalId] = useState<number>(1);
  const [notifications, setNotifications] = useState<HospitalNotification[]>([]);
  const [hospital, setHospital] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const selectedHospitalIdRef = React.useRef(hospitalId);

  const loadData = useCallback(async (targetId?: number) => {
    setLoading(true);
    try {
      const hList = await api.getHospitals({ lat: location.lat, lng: location.lng });
      setHospitals(hList);
      const chosenId = targetId ?? (hList[0]?.id || selectedHospitalIdRef.current);
      selectedHospitalIdRef.current = chosenId;
      setHospitalId(chosenId);

      const [hosp, notifs] = await Promise.all([
        api.getHospital(chosenId),
        api.getHospitalNotifications(chosenId),
      ]);
      setHospital(hosp);
      setNotifications(notifs);
    } catch (e) {
      console.warn('Error loading hospital dashboard:', e);
    } finally {
      setLoading(false);
    }
  }, [location.lat, location.lng]);

  useEffect(() => {
    void loadData();

    const unsubPrep = wsClient.on('HOSPITAL_PREP_UPDATED', (data) => {
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === data.notification_id
            ? { ...n, preparation_status: data.preparation_status, acknowledged_by_doctor: data.acknowledged_by }
            : n
        )
      );
    });

    const unsubNewReport = wsClient.on('AMBULANCE_DISPATCHED', () => {
      void loadData(selectedHospitalIdRef.current);
    });

    return () => {
      unsubPrep();
      unsubNewReport();
    };
  }, [loadData]);

  const handleSelectHospital = (id: number) => {
    selectedHospitalIdRef.current = id;
    setHospitalId(id);
    void loadData(id);
  };

  const advancePrepStatus = async (notif: HospitalNotification) => {
    const currentIdx = PREP_STEPS.indexOf(notif.preparation_status);
    if (currentIdx < PREP_STEPS.length - 1) {
      const nextStatus = PREP_STEPS[currentIdx + 1];
      try {
        await api.updateHospitalPrepStatus(notif.id, {
          preparation_status: nextStatus,
          acknowledged_by_doctor: 'Dr. Rajiv Sharma (ER Head)',
        });
        void loadData(hospitalId);
      } catch (err: any) {
        alert('Error updating status: ' + err.message);
      }
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-brand-600 mb-1">
            <Bell className="w-4 h-4 text-brand-600 animate-pulse" />
            Hospital Emergency Terminal • Level-1 Trauma Alert
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            {hospital ? hospital.name : 'Emergency Command Terminal'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Inbound ambulance telemetry, pre-arrival patient triage, and ER bay preparation protocol
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {hospitals.length > 0 && (
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-slate-400" />
              <label htmlFor="hospital-terminal-select" className="sr-only">Select Hospital Terminal</label>
              <select
                id="hospital-terminal-select"
                value={hospitalId}
                onChange={(e) => handleSelectHospital(Number(e.target.value))}
                className="text-xs p-2 rounded-xl border border-slate-300 bg-white font-bold text-slate-800 max-w-xs"
              >
                {hospitals.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name} ({h.city})
                  </option>
                ))}
              </select>
            </div>
          )}
          <span className="px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping-slow"></span>
            Trauma Bays Online
          </span>
          <button
            type="button"
            onClick={() => void loadData(hospitalId)}
            aria-label="Refresh hospital notifications"
            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* ACTIVE INCOMING EMERGENCY NOTIFICATIONS */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-emergency-600" />
            Incoming Critical Patient Alerts ({notifications.length})
          </h2>
          <span className="text-xs text-slate-500 font-semibold">
            Real-Time ER Gateway Sync
          </span>
        </div>

        {loading ? (
          <div className="medical-card p-12 text-center text-slate-400 text-xs">
            Loading hospital emergency alerts...
          </div>
        ) : notifications.length === 0 ? (
          <div className="medical-card p-12 text-center text-slate-500 text-xs">
            No incoming ambulance transports currently en route to this facility.
          </div>
        ) : (
          notifications.map((notif) => {
            const currentStepIdx = PREP_STEPS.indexOf(notif.preparation_status);
            return (
              <div
                key={notif.id}
                className="medical-card p-6 border-l-4 border-l-emergency-600 space-y-6 shadow-card"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 font-bold text-xs border border-rose-200">
                        {notif.notification_type}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">
                        Logged {new Date(notif.created_at).toLocaleTimeString()}
                      </span>
                    </div>
                    <h3 className="text-xl font-black text-slate-900 mt-1.5">{notif.title}</h3>
                    <p className="text-xs text-slate-600 mt-1">{notif.message}</p>
                  </div>

                  <div className="bg-brand-50 border border-brand-200 rounded-2xl p-4 text-center shrink-0 min-w-[130px]">
                    <span className="text-[10px] font-black uppercase text-brand-600 block">ESTIMATED ETA</span>
                    <div className="text-3xl font-black text-brand-700 leading-tight">
                      ~{notif.eta_minutes} <span className="text-xs font-normal">min</span>
                    </div>
                    <span className="text-[10px] font-semibold text-slate-500">Inbound Transit</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
                  <div>
                    <span className="font-bold text-slate-700 block mb-1">Reported Patient Condition:</span>
                    <p className="text-slate-600">{notif.patient_condition}</p>
                  </div>
                  <div>
                    <span className="font-bold text-slate-700 block mb-1">Departments Alerted:</span>
                    <p className="text-brand-700 font-semibold">{notif.required_departments}</p>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Emergency Room Preparation Protocol
                    </span>
                    <span className="text-xs font-bold text-brand-600">
                      Step {currentStepIdx + 1} of {PREP_STEPS.length}: {notif.preparation_status.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                    {PREP_STEPS.map((step, idx) => {
                      const isDone = currentStepIdx >= idx;
                      const isCurrent = currentStepIdx === idx;
                      return (
                        <div
                          key={step}
                          className={`p-2 rounded-lg border text-center transition-all ${
                            isDone
                              ? 'bg-vital-50 border-vital-500 text-vital-800'
                              : 'bg-white border-slate-200 text-slate-400'
                          } ${isCurrent ? 'ring-2 ring-brand-500 font-black' : ''}`}
                        >
                          <div className="text-[10px] uppercase font-bold tracking-wider">0{idx + 1}</div>
                          <div className="text-[10px] font-bold mt-0.5 leading-tight">{step.replace(/_/g, ' ')}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-100">
                  <div className="text-xs text-slate-500">
                    {notif.acknowledged_by_doctor ? (
                      <span className="flex items-center gap-1.5 text-vital-700 font-bold">
                        <CheckCircle2 className="w-4 h-4 text-vital-600" />
                        Acknowledged by {notif.acknowledged_by_doctor}
                      </span>
                    ) : (
                      <span className="text-rose-600 font-bold flex items-center gap-1">
                        <AlertTriangle className="w-4 h-4" /> Awaiting ER Doctor Acknowledgement
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    {currentStepIdx < PREP_STEPS.length - 1 && (
                      <button
                        type="button"
                        onClick={() => advancePrepStatus(notif)}
                        className="flex-1 sm:flex-none px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-subtle transition-all"
                      >
                        Advance Protocol to Next Step
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
