import React, { useState, useEffect } from 'react';
import {
  FileText, Plus, ShieldCheck, HeartPulse, User, Clock,
  CheckCircle, Search, Stethoscope, RefreshCw
} from 'lucide-react';
import { api } from '../services/api';
import { PatientEmergencyRecord } from '../types';

export const DigitalPatientRecordsPage: React.FC = () => {
  const [records, setRecords] = useState<PatientEmergencyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);

  // New record form
  const [emergencyId, setEmergencyId] = useState(1);
  const [patientName, setPatientName] = useState('');
  const [age, setAge] = useState<number | ''>('');
  const [gender, setGender] = useState('Male');
  const [bloodGroup, setBloodGroup] = useState('O+');
  const [reportedInjuries, setReportedInjuries] = useState('');
  const [vitalsSummary, setVitalsSummary] = useState('BP: 120/80, HR: 88 bpm, SpO2: 98%');
  const [treatmentNotes, setTreatmentNotes] = useState('');
  const [attendingDoctor, setAttendingDoctor] = useState('Dr. Rajiv Sharma');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function loadData() {
    setLoading(true);
    try {
      const data = await api.getPatientRecords();
      setRecords(data);
    } catch (e) {
      console.warn('Error loading patient records:', e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await api.createPatientRecord({
        emergency_id: Number(emergencyId),
        hospital_id: 1,
        patient_name: patientName || 'Unidentified Trauma Patient',
        age: age ? Number(age) : null,
        gender,
        blood_group: bloodGroup,
        reported_injuries: reportedInjuries,
        vitals_summary: vitalsSummary,
        initial_treatment_notes: treatmentNotes,
        attending_doctor_name: attendingDoctor,
        status: 'UNDER_TREATMENT',
      });
      setShowCreateModal(false);
      loadData();
    } catch (err: any) {
      alert('Error creating patient record: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const filtered = records.filter(
    (r) =>
      r.patient_name.toLowerCase().includes(search.toLowerCase()) ||
      r.reported_injuries.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-brand-600 mb-1">
            <ShieldCheck className="w-4 h-4 text-brand-600" />
            Digital Health Mission & ABDM Ready
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            Digital Emergency Patient Records (EHR)
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Encrypted trauma vitals, paramedic triage records, and authorized ER attending physician logs
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-subtle transition-all"
          >
            <Plus className="w-4 h-4" /> Add Emergency Patient EHR
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="max-w-md">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by patient name, injury description, or emergency ID..."
          className="w-full text-xs p-2.5 rounded-xl border border-slate-300 text-slate-800 bg-white"
        />
      </div>

      {/* Records Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full py-12 text-center text-slate-400 text-xs">
            Decrypting patient records...
          </div>
        ) : filtered.length === 0 ? (
          <div className="col-span-full medical-card p-8 text-center text-slate-500 text-xs">
            No emergency patient records matching criteria.
          </div>
        ) : (
          filtered.map((rec) => (
            <div key={rec.id} className="medical-card p-5 space-y-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-brand-50 text-brand-700 font-bold">
                    EHR #{rec.id} • Emergency #{rec.emergency_id}
                  </span>
                  <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {rec.status}
                  </span>
                </div>

                <h3 className="text-base font-black text-slate-900">{rec.patient_name}</h3>
                <p className="text-xs text-slate-500">
                  {rec.age ? `${rec.age} yrs` : 'Age unknown'} • {rec.gender || 'Gender unrecorded'} • Blood:{' '}
                  <strong className="text-emergency-600">{rec.blood_group || 'Pending'}</strong>
                </p>

                <div className="mt-3 pt-3 border-t border-slate-100 space-y-2 text-xs">
                  <div>
                    <span className="text-slate-500 block">Reported Injuries:</span>
                    <p className="font-semibold text-slate-800">{rec.reported_injuries}</p>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Paramedic Vitals Snapshot:</span>
                    <p className="font-mono text-slate-700 bg-slate-50 p-2 rounded-lg border border-slate-100">
                      {rec.vitals_summary}
                    </p>
                  </div>
                  {rec.initial_treatment_notes && (
                    <div>
                      <span className="text-slate-500 block">Attending Notes:</span>
                      <p className="text-slate-600 italic">{rec.initial_treatment_notes}</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                <span className="flex items-center gap-1 font-semibold text-slate-700">
                  <Stethoscope className="w-3.5 h-3.5 text-brand-600" />
                  {rec.attending_doctor_name || 'ER Physician'}
                </span>
                <span>{new Date(rec.created_at).toLocaleDateString()}</span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* CREATE MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl shadow-elevated border border-slate-200 max-w-lg w-full p-6 relative max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-black text-slate-900 mb-1">Log Emergency Patient Record</h3>
            <p className="text-xs text-slate-500 mb-4">Attach clinical triage information to active emergency</p>

            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Patient Name</label>
                <input
                  type="text"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  placeholder="Unidentified Trauma Patient or Full Name"
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 text-slate-800"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Age</label>
                  <input
                    type="number"
                    value={age}
                    onChange={(e) => setAge(e.target.value ? Number(e.target.value) : '')}
                    placeholder="35"
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Gender</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 text-slate-800"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Blood Group</label>
                  <select
                    value={bloodGroup}
                    onChange={(e) => setBloodGroup(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 text-slate-800 font-bold"
                  >
                    {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                      <option key={bg} value={bg}>{bg}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Reported Injuries *</label>
                <textarea
                  required
                  value={reportedInjuries}
                  onChange={(e) => setReportedInjuries(e.target.value)}
                  rows={2}
                  placeholder="Compound fracture, blunt chest trauma, lacerations..."
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 text-slate-800 resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Vitals Summary</label>
                <input
                  type="text"
                  value={vitalsSummary}
                  onChange={(e) => setVitalsSummary(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Treatment & Clinical Notes</label>
                <textarea
                  value={treatmentNotes}
                  onChange={(e) => setTreatmentNotes(e.target.value)}
                  rows={2}
                  placeholder="IV access secured, 1000ml Ringer Lactate infused, cervical spine immobilized..."
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 text-slate-800 resize-none"
                />
              </div>

              <div className="flex gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-subtle"
                >
                  {isSubmitting ? 'Saving...' : 'Save Patient EHR'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
