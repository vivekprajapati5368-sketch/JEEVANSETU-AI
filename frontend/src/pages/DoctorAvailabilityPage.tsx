import React, { useState, useEffect, useCallback } from 'react';
import { PhoneCall, Stethoscope, RefreshCw, ToggleLeft, ToggleRight } from 'lucide-react';
import { api } from '../services/api';
import { wsClient } from '../services/websocket';
import { Doctor, Hospital } from '../types';
import { StatusBadge } from '../components/StatusBadge';

const SPECIALIZATIONS = [
  'ALL',
  'Emergency Physician',
  'Trauma Specialist',
  'Cardiologist',
  'Neurosurgeon',
  'Orthopedic Surgeon',
  'Critical Care Anesthesiologist',
  'Pediatric Emergency',
];

export const DoctorAvailabilityPage: React.FC = () => {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [selectedSpec, setSelectedSpec] = useState<string>('ALL');
  const [selectedHospitalId, setSelectedHospitalId] = useState<number | 'ALL'>('ALL');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [dList, hList] = await Promise.all([
        api.getDoctors({
          hospital_id: selectedHospitalId !== 'ALL' ? selectedHospitalId : undefined,
          specialization: selectedSpec !== 'ALL' ? selectedSpec : undefined,
          available_only: availableOnly,
        }),
        api.getHospitals(),
      ]);
      setDoctors(dList);
      setHospitals(hList);
      setActionError(null);
    } catch (e) {
      console.warn('Error loading doctors:', e);
    } finally {
      setLoading(false);
    }
  }, [selectedSpec, selectedHospitalId, availableOnly]);

  useEffect(() => {
    void loadData();

    // Real-time WebSocket updates for doctor duty changes
    const unsub = wsClient.on('DOCTOR_STATUS_UPDATED', (data) => {
      setDoctors((prev) =>
        prev.map((doc) =>
          doc.id === data.doctor_id
            ? { ...doc, is_on_duty: data.is_on_duty, current_status: data.current_status }
            : doc
        )
      );
    });

    return () => unsub();
  }, [loadData]);

  const toggleDoctorDuty = async (doc: Doctor) => {
    const newStatus = doc.current_status === 'AVAILABLE' ? 'IN_EMERGENCY' : 'AVAILABLE';
    setActionError(null);
    try {
      await api.updateDoctorStatus(doc.id, {
        is_on_duty: true,
        current_status: newStatus,
      });
      await loadData();
    } catch (err) {
      setActionError('Error updating doctor status: ' + (err instanceof Error ? err.message : 'Unknown error'));
    }
  };

  const getHospitalName = (id: number) => {
    const h = hospitals.find((item) => item.id === id);
    return h ? h.name : `Hospital #${id}`;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-brand-600 mb-1">
            <Stethoscope className="w-4 h-4 text-brand-600" />
            Specialist On-Call & Trauma Surgeon Registry
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            Emergency Doctor Duty & Availability Roster
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Verified state medical council registrations, active hospital shifts, and real-time status
          </p>
        </div>

        <button
          onClick={loadData}
          className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all w-fit"
        >
          <RefreshCw className="w-4 h-4" /> Refresh Roster
        </button>
      </div>

      {actionError && (
        <div role="alert" className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-medium">
          {actionError}
        </div>
      )}

      {/* Filter Controls */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Hospital selector */}
        <label htmlFor="doctor-hospital-filter" className="sr-only">Filter by hospital</label>
        <select
          id="doctor-hospital-filter"
          value={selectedHospitalId}
          onChange={(e) => setSelectedHospitalId(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))}
          className="text-xs p-2.5 rounded-lg border border-slate-300 bg-white font-semibold text-slate-800"
        >
          <option value="ALL">All Hospitals</option>
          {hospitals.map((h) => (
            <option key={h.id} value={h.id}>
              {h.name}
            </option>
          ))}
        </select>

        {/* Specialization pills */}
        <div className="flex flex-wrap gap-1.5">
          {SPECIALIZATIONS.map((spec) => (
            <button
              key={spec}
              onClick={() => setSelectedSpec(spec)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                selectedSpec === spec
                  ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              {spec}
            </button>
          ))}
        </div>

        {/* Toggle Available Only */}
        <button
          onClick={() => setAvailableOnly(!availableOnly)}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1.5 transition-all ${
            availableOnly
              ? 'bg-vital-50 text-vital-700 border-vital-400'
              : 'bg-white text-slate-600 border-slate-200'
          }`}
        >
          {availableOnly ? <ToggleRight className="w-4 h-4 text-vital-600" /> : <ToggleLeft className="w-4 h-4 text-slate-400" />}
          Available Only
        </button>
      </div>

      {/* Doctors Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full py-12 text-center text-slate-400 text-xs">
            Querying active doctor duty rosters...
          </div>
        ) : doctors.length === 0 ? (
          <div className="col-span-full medical-card p-8 text-center text-slate-500 text-xs">
            No doctors matching the selected criteria.
          </div>
        ) : (
          doctors.map((doc) => (
            <div key={doc.id} className="medical-card p-5 flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">
                    Reg: {doc.registration_number}
                  </span>
                  <StatusBadge status={doc.current_status} size="sm" />
                </div>

                <h3 className="text-base font-black text-slate-900">{doc.name}</h3>
                <p className="text-xs font-bold text-brand-600 mt-0.5">{doc.specialization}</p>

                <div className="mt-3 pt-3 border-t border-slate-100 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Hospital:</span>
                    <span className="font-semibold text-slate-800 text-right max-w-[170px]">
                      {getHospitalName(doc.hospital_id)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Clinical Experience:</span>
                    <span className="font-bold text-slate-700">{doc.experience_years} years</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Current Shift:</span>
                    <span className="font-semibold text-emerald-600">On Duty (Active)</span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-2 border-t border-slate-100">
                <a
                  href={`tel:${doc.phone}`}
                  className="flex-1 py-2 bg-brand-50 hover:bg-brand-100 text-brand-700 border border-brand-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
                >
                  <PhoneCall className="w-3.5 h-3.5" /> Emergency Page
                </a>
                <button
                  onClick={() => toggleDoctorDuty(doc)}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold"
                  title="Toggle status"
                >
                  Toggle
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
