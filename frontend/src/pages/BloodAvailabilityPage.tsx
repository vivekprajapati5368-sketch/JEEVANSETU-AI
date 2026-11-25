import React, { useState, useEffect, useCallback } from 'react';
import { Droplet, PhoneCall, ShieldCheck, MapPin } from 'lucide-react';
import { api } from '../services/api';
import { BloodBank } from '../types';
import { useUserLocation } from '../contexts/LocationContext';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export const BloodAvailabilityPage: React.FC = () => {
  const { location } = useUserLocation();
  const [bloodBanks, setBloodBanks] = useState<BloodBank[]>([]);
  const [summary, setSummary] = useState<{ total_units_available: number; blood_groups?: Record<string, number> } | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [banks, sum] = await Promise.all([
        api.getBloodBanks(selectedGroup !== 'ALL' ? selectedGroup : undefined),
        api.getBloodSummary(),
      ]);
      setBloodBanks(banks);
      setSummary(sum);
    } catch (e) {
      console.warn('Error loading blood data:', e);
    } finally {
      setLoading(false);
    }
  }, [selectedGroup]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-emergency-600 mb-1">
            <Droplet className="w-4 h-4 text-emergency-600" />
            National Emergency Transfusion Grid
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            Blood Bank Inventory & Donor Center Matrix
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Verified licensed blood banks compliant with e-RaktKosh standards ({location.city || 'Regional'} & national dispatch grid)
          </p>
        </div>
      </div>

      {/* BLOOD GROUP SUMMARY STRIP */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {BLOOD_GROUPS.map((grp) => {
            const units = summary.blood_groups?.[grp] || 0;
            const isSelected = selectedGroup === grp;
            const isCritical = units < 10;
            return (
              <button
                key={grp}
                onClick={() => setSelectedGroup(selectedGroup === grp ? 'ALL' : grp)}
                className={`p-4 rounded-xl border text-center transition-all ${
                  isSelected
                    ? 'bg-emergency-600 text-white border-emergency-600 shadow-emergency font-black'
                    : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-900 shadow-subtle'
                }`}
              >
                <div className={`text-xs font-extrabold ${isSelected ? 'text-white' : 'text-slate-500'}`}>{grp}</div>
                <div className="text-2xl font-black mt-1">{units}</div>
                <div className={`text-[10px] font-semibold mt-0.5 ${isCritical ? 'text-rose-500' : 'text-slate-400'}`}>
                  {isCritical ? 'Rare / Low' : 'Adequate'}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* FILTER BUTTONS */}
      <div className="flex items-center justify-between">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedGroup('ALL')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-all ${
              selectedGroup === 'ALL'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
            }`}
          >
            Show All Groups
          </button>
          {BLOOD_GROUPS.map((g) => (
            <button
              key={g}
              onClick={() => setSelectedGroup(g)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                selectedGroup === g
                  ? 'bg-emergency-600 text-white border-emergency-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              {g}
            </button>
          ))}
        </div>

        <span className="text-xs text-slate-500 font-semibold hidden sm:inline">
          {bloodBanks.length} Licensed Transfusion Units
        </span>
      </div>

      {/* BLOOD BANKS CARDS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full py-12 text-center text-slate-400 text-xs">
            Querying active blood bank inventories...
          </div>
        ) : bloodBanks.length === 0 ? (
          <div className="col-span-full medical-card p-8 text-center text-slate-500 text-xs">
            No blood banks found with available units for group {selectedGroup}.
          </div>
        ) : (
          bloodBanks.map((b) => (
            <div key={b.id} className="medical-card p-5 flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" /> Licensed Transfusion Unit
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    Lic: {b.government_license_no}
                  </span>
                </div>

                <h3 className="text-base font-black text-slate-900">{b.name}</h3>
                <p className="text-xs text-slate-500 flex items-start gap-1 mt-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  {b.address}
                </p>

                {/* Units Breakdown */}
                <div className="mt-4 pt-3 border-t border-slate-100">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                    Available Units by Group
                  </span>
                  <div className="grid grid-cols-4 gap-1.5 text-center">
                    {b.inventory?.map((inv) => (
                      <div
                        key={inv.blood_group}
                        className={`p-1.5 rounded-lg border text-xs ${
                          selectedGroup === inv.blood_group
                            ? 'bg-emergency-50 border-emergency-400 font-bold text-emergency-700'
                            : 'bg-slate-50 border-slate-100 text-slate-700'
                        }`}
                      >
                        <span className="block text-[10px] text-slate-500">{inv.blood_group}</span>
                        <strong className="text-xs">{inv.units_available}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Call Blood Bank */}
              <a
                href={`tel:${b.contact_phone}`}
                className="w-full py-2.5 bg-brand-50 hover:bg-brand-100 text-brand-700 border border-brand-200 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all mt-2"
              >
                <PhoneCall className="w-3.5 h-3.5 text-brand-600" />
                Contact Transfusion Officer ({b.contact_phone})
              </a>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
