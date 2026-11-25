import React, { useState, useEffect, useCallback } from 'react';
import { ShieldAlert, RefreshCw, Key } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { StatusBadge } from '../../components/StatusBadge';

export const AdminDashboard: React.FC = () => {
  const { user, quickDemoLogin } = useAuth();
  const [summary, setSummary] = useState<any | null>(null);
  const [emergencies, setEmergencies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [sum, emList] = await Promise.all([
        api.getAnalyticsSummary(),
        api.getEmergencies(),
      ]);
      setSummary(sum);
      setEmergencies(emList);
    } catch (e) {
      console.warn('Error loading admin dashboard:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-purple-600 mb-1">
            <ShieldAlert className="w-4 h-4 text-purple-600" />
            National Directorate • Master Emergency Control Command
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            JEEVANSETU AI Super Administrator Command Center
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            System-wide infrastructure oversight, facility onboarding, and multi-agency coordination
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadData()}
          className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all w-fit"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh Grid
        </button>
      </div>

      {summary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="medical-card p-5">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Total Emergency Cases</span>
            <div className="text-3xl font-black text-slate-900 mt-1">{summary.total_emergency_cases}</div>
            <p className="text-[11px] text-slate-500 mt-1">Critical: {summary.critical_cases_pct}%</p>
          </div>

          <div className="medical-card p-5">
            <span className="text-xs font-bold uppercase tracking-wider text-vital-600">Active Fleet Dispatched</span>
            <div className="text-3xl font-black text-vital-600 mt-1">{summary.active_dispatches}</div>
            <p className="text-[11px] text-slate-500 mt-1">Across {summary.participating_hospitals} hospitals</p>
          </div>

          <div className="medical-card p-5">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-600">Available Beds (Total)</span>
            <div className="text-3xl font-black text-brand-700 mt-1">{summary.system_wide_available_beds}</div>
            <p className="text-[11px] text-slate-500 mt-1">Across all networked hospitals</p>
          </div>

          <div className="medical-card p-5">
            <span className="text-xs font-bold uppercase tracking-wider text-purple-600">Golden Hour Survival Rate</span>
            <div className="text-3xl font-black text-purple-700 mt-1">{summary.golden_hour_survival_rate_pct}%</div>
            <p className="text-[11px] text-slate-500 mt-1">Avg Response: {summary.avg_system_response_minutes} min</p>
          </div>
        </div>
      )}

      {/* DEMO ROLE SWITCHER */}
      <div className="medical-card p-6 bg-gradient-to-r from-brand-900 to-slate-900 text-white">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-base font-bold flex items-center gap-2">
              <Key className="w-5 h-5 text-amber-400" />
              Instant Role Switcher for Verification & Testing
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              Switch role context instantly to test workflows without needing multiple browsers.
            </p>
          </div>
          <span className="text-xs font-mono px-3 py-1 bg-white/10 rounded-lg">
            Active: <strong>{user?.role || 'Guest'}</strong>
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => quickDemoLogin('SUPER_ADMIN')} className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs font-bold border border-white/20">
            Super Admin
          </button>
          <button type="button" onClick={() => quickDemoLogin('HOSPITAL_ADMIN')} className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs font-bold border border-white/20">
            Hospital Admin
          </button>
          <button type="button" onClick={() => quickDemoLogin('DOCTOR')} className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs font-bold border border-white/20">
            ER Doctor (Dr. Sharma)
          </button>
          <button type="button" onClick={() => quickDemoLogin('AMBULANCE_OPERATOR')} className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs font-bold border border-white/20">
            Ambulance Paramedic
          </button>
          <button type="button" onClick={() => quickDemoLogin('TRAFFIC_POLICE')} className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs font-bold border border-white/20">
            Traffic Police Command
          </button>
        </div>
      </div>

      {/* ALL RECENT EMERGENCIES TABLE */}
      <div className="medical-card p-6 space-y-4">
        <h2 className="text-base font-black text-slate-900">Live Incident Stream & Dispatch Queue</h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <caption className="sr-only">Recent emergency SOS reports</caption>
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-extrabold text-[11px]">
              <tr>
                <th scope="col" className="py-3 px-4">Emergency Code</th>
                <th scope="col" className="py-3 px-4">Accident Type</th>
                <th scope="col" className="py-3 px-4">Severity</th>
                <th scope="col" className="py-3 px-4">Injured</th>
                <th scope="col" className="py-3 px-4">Status</th>
                <th scope="col" className="py-3 px-4">Logged Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {emergencies.map((em) => (
                <tr key={em.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-mono font-bold text-brand-700">{em.emergency_code}</td>
                  <td className="py-3 px-4 font-bold text-slate-900">{em.accident_type}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        em.severity === 'CRITICAL' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {em.severity}
                    </span>
                  </td>
                  <td className="py-3 px-4">{em.injured_count}</td>
                  <td className="py-3 px-4">
                    <StatusBadge status={em.status} size="sm" />
                  </td>
                  <td className="py-3 px-4 text-slate-500">
                    {new Date(em.created_at).toLocaleTimeString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
