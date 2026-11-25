import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../services/api';
import { StatusBadge } from '../../components/StatusBadge';

export const UserDashboard: React.FC = () => {
  const { user } = useAuth();
  const [emergencies, setEmergencies] = useState<any[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function loadData() {
      try {
        const list = await api.getEmergencies();
        if (!cancelled) setEmergencies(list);
      } catch (e) {
        console.warn('Error loading user history:', e);
      }
    }
    void loadData();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-brand-100 border border-brand-200 flex items-center justify-center text-brand-700 font-black text-xl">
            {user?.full_name ? user.full_name[0] : 'U'}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black text-slate-900">{user?.full_name || 'Citizen User'}</h1>
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-brand-50 text-brand-700 border border-brand-200">
                {user?.role || 'PUBLIC'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Email: <strong>{user?.email || 'Guest Session'}</strong> • Phone: {user?.phone_number || '+91-9876543210'}
            </p>
          </div>
        </div>
      </div>

      <div className="medical-card p-6 space-y-4">
        <h2 className="text-base font-black text-slate-900">Your Emergency SOS & Incident Reports</h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <caption className="sr-only">User emergency SOS history</caption>
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-extrabold text-[11px]">
              <tr>
                <th scope="col" className="py-3 px-4">Emergency Code</th>
                <th scope="col" className="py-3 px-4">Accident Type</th>
                <th scope="col" className="py-3 px-4">Location</th>
                <th scope="col" className="py-3 px-4">Severity</th>
                <th scope="col" className="py-3 px-4">Status</th>
                <th scope="col" className="py-3 px-4 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {emergencies.map((em) => (
                <tr key={em.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-mono font-bold text-brand-600">{em.emergency_code}</td>
                  <td className="py-3 px-4 font-bold text-slate-900">{em.accident_type}</td>
                  <td className="py-3 px-4 text-slate-600 truncate max-w-xs">{em.address}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        em.severity === 'CRITICAL' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {em.severity}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge status={em.status} size="sm" />
                  </td>
                  <td className="py-3 px-4 text-right text-slate-500">
                    {new Date(em.created_at).toLocaleDateString()}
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
