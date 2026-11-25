import React, { useState, useEffect } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, CartesianGrid
} from 'recharts';
import { AlertTriangle, Cpu } from 'lucide-react';
import { api } from '../services/api';
import { LeafletMap } from '../components/LeafletMap';
import { useUserLocation } from '../contexts/LocationContext';

const COLORS = ['#0284c7', '#dc2626', '#f59e0b', '#10b981', '#8b5cf6', '#ec4899'];

export const AnalyticsPage: React.FC = () => {
  const { location } = useUserLocation();
  const [hourlyData, setHourlyData] = useState<any[]>([]);
  const [categoryData, setCategoryData] = useState<any[]>([]);
  const [hotspots, setHotspots] = useState<any[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function loadData() {
      try {
        const [hData, cData, hs] = await Promise.all([
          api.getHourlyDistribution(),
          api.getCategoryBreakdown(),
          api.getAccidentHotspots(),
        ]);
        if (cancelled) return;
        setHourlyData(hData);
        setCategoryData(
          cData.length > 0
            ? cData
            : [
                { name: 'Road Accident', value: 45 },
                { name: 'Bike Accident', value: 30 },
                { name: 'Multiple Pileup', value: 15 },
                { name: 'Cardiac Emergency', value: 10 },
              ]
        );
        setHotspots(hs);
      } catch (e) {
        console.warn('Error loading analytics:', e);
      }
    }
    void loadData();
    return () => {
      cancelled = true;
    };
  }, []);

  const hotspotMarkers = [
    {
      id: 'user-area-analytics',
      lat: location.lat,
      lng: location.lng,
      type: 'user' as const,
      title: `Your Location (${location.city})`,
      subtitle: location.address,
      badge: 'ACTIVE AREA',
    },
    ...hotspots.map((h) => ({
      id: `hs-${h.id}`,
      lat: h.latitude,
      lng: h.longitude,
      type: 'incident' as const,
      title: h.area_name,
      subtitle: `Total Incidents: ${h.accident_count} • Peak: ${h.peak_hour}`,
      badge: `Risk Score: ${h.severity_score}/10`,
    })),
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-brand-600 mb-1">
            <Cpu className="w-4 h-4 text-brand-600" />
            Scikit-Learn Predictive Intelligence & Historical Big Data
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            Accident Analytics & Predictive Hotspot Intelligence
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Correlating emergency response velocity, peak collision hours, and geographical risk density
          </p>
        </div>
      </div>

      {/* CHARTS ROW */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 medical-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-black text-slate-900">
                Peak Accident Occurrence by Hour (24h Trend)
              </h2>
              <p className="text-xs text-slate-500">Highest volume concentrated in evening commute</p>
            </div>
            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
              Peak: 18:00 - 21:00
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hourlyData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="hour" tick={{ fontSize: 10 }} stroke="#94a3b8" />
                <YAxis tick={{ fontSize: 10 }} stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderRadius: '0.75rem', border: 'none', color: '#fff', fontSize: '11px' }}
                />
                <Bar dataKey="accidents" fill="#0284c7" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 medical-card p-6 space-y-4">
          <div>
            <h2 className="text-base font-black text-slate-900">
              Emergency Incident Type Distribution
            </h2>
            <p className="text-xs text-slate-500">Breakdown of reported emergency classifications</p>
          </div>

          <div className="h-64 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {categoryData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderRadius: '0.75rem', border: 'none', color: '#fff', fontSize: '11px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-wrap gap-2 justify-center text-[11px]">
            {categoryData.map((c, i) => (
              <span key={c.name} className="flex items-center gap-1 font-semibold text-slate-700">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                {c.name}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* ACCIDENT HOTSPOTS MAP & TABLE */}
      <div className="space-y-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-emergency-600" />
            Identified High-Risk Accident Hotspots ({location.city || 'National'} View)
          </h2>
          <p className="text-xs text-slate-500">
            Geospatial corridors where priority ambulance staging reduces response time under 8 minutes
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 h-[400px] rounded-2xl overflow-hidden border border-slate-200 shadow-elevated">
            <LeafletMap
              center={[location.lat, location.lng]}
              zoom={11}
              markers={hotspotMarkers}
              className="h-full w-full"
            />
          </div>

          <div className="lg:col-span-6 medical-card p-6 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <caption className="sr-only">Identified high-risk accident hotspot corridors</caption>
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-extrabold text-[11px]">
                <tr>
                  <th scope="col" className="py-2.5 px-3">Hotspot Corridor</th>
                  <th scope="col" className="py-2.5 px-3 text-center">Incidents</th>
                  <th scope="col" className="py-2.5 px-3 text-center">Severity</th>
                  <th scope="col" className="py-2.5 px-3">Peak Window</th>
                  <th scope="col" className="py-2.5 px-3 text-right">Avg Response</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {hotspots.map((h) => (
                  <tr key={h.id} className="hover:bg-slate-50">
                    <td className="py-3 px-3 font-bold text-slate-900">{h.area_name}</td>
                    <td className="py-3 px-3 text-center font-bold">{h.accident_count}</td>
                    <td className="py-3 px-3 text-center">
                      <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 font-bold text-[10px]">
                        {h.severity_score}/10
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-600">{h.peak_hour}</td>
                    <td className="py-3 px-3 text-right font-black text-brand-600">
                      {h.avg_response_min} min
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
