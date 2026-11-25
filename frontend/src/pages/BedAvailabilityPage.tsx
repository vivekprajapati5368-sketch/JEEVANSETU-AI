import React, { useState, useEffect, useCallback } from 'react';
import { Activity, RefreshCw, Edit3, Check, X, Building2 } from 'lucide-react';
import { api } from '../services/api';
import { wsClient } from '../services/websocket';
import { Hospital, HospitalBed } from '../types';

export const BedAvailabilityPage: React.FC = () => {
  const [beds, setBeds] = useState<HospitalBed[]>([]);
  const [summary, setSummary] = useState<{ total_beds: number; occupied_beds: number; reserved_beds: number; available_beds: number; occupancy_rate_pct?: number } | null>(null);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [selectedHospitalId, setSelectedHospitalId] = useState<number | 'ALL'>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [editingBed, setEditingBed] = useState<HospitalBed | null>(null);
  const [editOccupied, setEditOccupied] = useState<number>(0);
  const [editReserved, setEditReserved] = useState<number>(0);
  const [isUpdating, setIsUpdating] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [bList, bSum, hList] = await Promise.all([
        api.getBeds({
          hospital_id: selectedHospitalId !== 'ALL' ? selectedHospitalId : undefined,
          category: selectedCategory !== 'ALL' ? selectedCategory : undefined,
        }),
        api.getBedSummary(),
        api.getHospitals(),
      ]);
      setBeds(bList);
      setSummary(bSum);
      setHospitals(hList);
    } catch (e) {
      console.warn('Error loading bed inventory:', e);
    }
  }, [selectedHospitalId, selectedCategory]);

  useEffect(() => {
    void loadData();

    // Real-time WebSocket updates
    const unsub = wsClient.on('BED_INVENTORY_UPDATED', (data) => {
      setBeds((prev) =>
        prev.map((b) =>
          b.id === data.bed_id
            ? { ...b, available_beds: data.available_beds, occupied_beds: data.occupied_beds }
            : b
        )
      );
    });

    return () => unsub();
  }, [loadData]);

  useEffect(() => {
    if (!editingBed) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setEditingBed(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [editingBed]);

  const handleOpenEdit = (bed: HospitalBed) => {
    setEditingBed(bed);
    setEditOccupied(bed.occupied_beds);
    setEditReserved(bed.reserved_beds);
  };

  const handleSaveBed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBed) return;
    setIsUpdating(true);
    try {
      await api.updateBed(editingBed.id, {
        occupied_beds: Number(editOccupied),
        reserved_beds: Number(editReserved),
      });
      setEditingBed(null);
      loadData();
    } catch (err: any) {
      alert('Error updating bed record: ' + err.message);
    } finally {
      setIsUpdating(false);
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
            <Activity className="w-4 h-4 text-brand-600" />
            National Emergency Medical Bed Census
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            Hospital Bed Availability Management
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time live bed tracking across General, Emergency, ICU, NICU, PICU, and Trauma wards
          </p>
        </div>

        <button
          onClick={loadData}
          className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all w-fit"
        >
          <RefreshCw className="w-4 h-4" /> Refresh Bed Registry
        </button>
      </div>

      {/* SUMMARY METRIC CARDS */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="medical-card p-5">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Total Bed Capacity</span>
            <div className="text-3xl font-black text-slate-900 mt-1">{summary.total_beds}</div>
            <p className="text-[11px] text-slate-500 mt-1">
              Across {hospitals.length} networked hospital{hospitals.length === 1 ? '' : 's'}
            </p>
          </div>

          <div className="medical-card p-5">
            <span className="text-xs font-bold uppercase tracking-wider text-vital-600">Available Now</span>
            <div className="text-3xl font-black text-vital-600 mt-1">{summary.available_beds}</div>
            <p className="text-[11px] text-slate-500 mt-1">Immediately admittable</p>
          </div>

          <div className="medical-card p-5">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-600">Occupied</span>
            <div className="text-3xl font-black text-slate-900 mt-1">{summary.occupied_beds}</div>
            <p className="text-[11px] text-slate-500 mt-1">Occupancy: {summary.occupancy_rate_pct}%</p>
          </div>

          <div className="medical-card p-5">
            <span className="text-xs font-bold uppercase tracking-wider text-purple-600">In Transit / Reserved</span>
            <div className="text-3xl font-black text-slate-900 mt-1">{summary.reserved_beds}</div>
            <p className="text-[11px] text-slate-500 mt-1">Reserved for inbound ambulances</p>
          </div>
        </div>
      )}

      {/* FILTER CONTROLS */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Hospital Filter */}
        <div className="flex items-center gap-2">
          <Building2 className="w-4 h-4 text-slate-400" />
          <label htmlFor="bed-hospital-filter" className="sr-only">Filter beds by hospital</label>
          <select
            id="bed-hospital-filter"
            value={selectedHospitalId}
            onChange={(e) => setSelectedHospitalId(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))}
            className="text-xs p-2 rounded-lg border border-slate-300 bg-white font-semibold text-slate-800"
          >
            <option value="ALL">All Hospitals</option>
            {hospitals.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
          </select>
        </div>

        {/* Category Filter */}
        <div className="flex flex-wrap gap-1.5">
          {['ALL', 'EMERGENCY', 'ICU', 'TRAUMA', 'GENERAL', 'NICU', 'PICU', 'SPECIAL'].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                selectedCategory === cat
                  ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* BED TABLE */}
      <div className="medical-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <caption className="sr-only">Hospital ward bed capacity and live availability inventory</caption>
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-extrabold text-[11px]">
              <tr>
                <th scope="col" className="py-3 px-4">Hospital Name</th>
                <th scope="col" className="py-3 px-4">Ward / Bed Category</th>
                <th scope="col" className="py-3 px-4 text-center">Total</th>
                <th scope="col" className="py-3 px-4 text-center">Occupied</th>
                <th scope="col" className="py-3 px-4 text-center">Reserved</th>
                <th scope="col" className="py-3 px-4 text-center">Available</th>
                <th scope="col" className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {beds.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 px-4 font-bold text-slate-900">
                    {getHospitalName(b.hospital_id)}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="font-extrabold px-2 py-0.5 rounded bg-brand-50 text-brand-800 text-[11px]">
                      {b.bed_category}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-center font-bold text-slate-700">{b.total_beds}</td>
                  <td className="py-3.5 px-4 text-center text-slate-600">{b.occupied_beds}</td>
                  <td className="py-3.5 px-4 text-center text-amber-600 font-semibold">{b.reserved_beds}</td>
                  <td className="py-3.5 px-4 text-center font-black text-sm text-vital-600">
                    {b.available_beds}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      onClick={() => handleOpenEdit(b)}
                      className="px-2.5 py-1 text-slate-600 hover:text-brand-700 bg-slate-100 hover:bg-slate-200 rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Edit3 className="w-3 h-3" /> Update
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* EDIT MODAL */}
      {editingBed && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="bed-edit-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in"
        >
          <div className="bg-white rounded-2xl shadow-elevated border border-slate-200 max-w-sm w-full p-6 relative">
            <button
              type="button"
              onClick={() => setEditingBed(null)}
              aria-label="Close bed editor"
              className="absolute top-4 right-4 p-1 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 id="bed-edit-modal-title" className="text-base font-black text-slate-900 mb-1">
              Update {editingBed.bed_category} Beds
            </h3>
            <p className="text-xs text-slate-500 mb-4">{getHospitalName(editingBed.hospital_id)}</p>

            <form onSubmit={handleSaveBed} className="space-y-3">
              <div>
                <label htmlFor="bed-total-capacity" className="block text-xs font-bold text-slate-700 mb-1">Total Fixed Capacity</label>
                <input
                  id="bed-total-capacity"
                  type="number"
                  disabled
                  value={editingBed.total_beds}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-200 bg-slate-100 text-slate-500"
                />
              </div>

              <div>
                <label htmlFor="bed-occupied-input" className="block text-xs font-bold text-slate-700 mb-1">Currently Occupied</label>
                <input
                  id="bed-occupied-input"
                  type="number"
                  min={0}
                  max={editingBed.total_beds}
                  value={editOccupied}
                  onChange={(e) => setEditOccupied(Number(e.target.value))}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 text-slate-800"
                />
              </div>

              <div>
                <label htmlFor="bed-reserved-input" className="block text-xs font-bold text-slate-700 mb-1">Reserved for Inbound Ambulances</label>
                <input
                  id="bed-reserved-input"
                  type="number"
                  min={0}
                  max={editingBed.total_beds - editOccupied}
                  value={editReserved}
                  onChange={(e) => setEditReserved(Number(e.target.value))}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 text-slate-800"
                />
              </div>

              <div className="pt-2 text-xs font-bold text-slate-700 flex justify-between">
                <span>Calculated Available Beds:</span>
                <span className="text-vital-600 text-sm">
                  {Math.max(0, editingBed.total_beds - editOccupied - editReserved)}
                </span>
              </div>

              <button
                type="submit"
                disabled={isUpdating}
                className="w-full mt-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-subtle"
              >
                <Check className="w-4 h-4" />
                {isUpdating ? 'Saving...' : 'Save Bed Count'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
