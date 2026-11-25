import React, { useState, useEffect, useCallback } from 'react';
import { ShieldAlert, RefreshCw, Radio } from 'lucide-react';
import { api } from '../../services/api';
import { wsClient } from '../../services/websocket';
import { TrafficAlert } from '../../types';
import { useUserLocation } from '../../contexts/LocationContext';

export const TrafficDashboard: React.FC = () => {
  const { location } = useUserLocation();
  const [alerts, setAlerts] = useState<TrafficAlert[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getTrafficAlerts();
      setAlerts(data);
    } catch (e) {
      console.warn('Error loading traffic alerts:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();

    const unsubTraffic = wsClient.on('GREEN_CORRIDOR_UPDATED', (data) => {
      setAlerts((prev) =>
        prev.map((a) =>
          a.id === data.alert_id
            ? { ...a, signal_clearance_status: data.signal_clearance_status, traffic_officer_notes: data.notes }
            : a
        )
      );
    });

    return () => unsubTraffic();
  }, [loadData]);

  const updateClearance = async (alertId: number, status: string, notes: string) => {
    try {
      await api.updateTrafficClearance(alertId, {
        signal_clearance_status: status,
        traffic_officer_notes: notes,
      });
      void loadData();
    } catch (err: any) {
      alert('Error updating clearance: ' + err.message);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-emerald-600 mb-1">
            <Radio className="w-4 h-4 text-emerald-600 animate-pulse" />
            Smart Traffic Police Command • {location.city || 'Regional'} Green Corridor Protocol
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            Emergency Traffic Signal & Corridor Management
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time ambulance route interception, junction override, and automated green signal corridors
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadData()}
          className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all w-fit"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh Junction Grid
        </button>
      </div>

      <div className="space-y-6">
        <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-emergency-600" />
          Active Green Corridors ({alerts.length})
        </h2>

        {loading ? (
          <div className="medical-card p-12 text-center text-slate-400 text-xs">
            Loading traffic junction signals...
          </div>
        ) : alerts.length === 0 ? (
          <div className="medical-card p-12 text-center text-slate-500 text-xs">
            No active emergency corridor clearances requested at this moment.
          </div>
        ) : (
          alerts.map((al) => (
            <div
              key={al.id}
              className="medical-card p-6 border-l-4 border-l-emerald-500 space-y-4 shadow-card"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs font-black uppercase px-2.5 py-0.5 rounded-full border ${
                        al.signal_clearance_status === 'GREEN_CORRIDOR_ACTIVE'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                          : 'bg-slate-100 text-slate-700 border-slate-300'
                      }`}
                    >
                      {al.signal_clearance_status.replace(/_/g, ' ')}
                    </span>
                    <span className="text-xs text-slate-400">
                      Logged {new Date(al.created_at).toLocaleTimeString()}
                    </span>
                  </div>

                  <h3 className="text-lg font-black text-slate-900 mt-2">
                    Ambulance #{al.ambulance_id} ➔ Destination Hospital #{al.destination_hospital_id}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 font-medium">
                    Route: <strong className="text-slate-800">{al.suggested_corridor_route}</strong>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateClearance(
                        al.id,
                        'GREEN_CORRIDOR_ACTIVE',
                        'Traffic police command has turned all junction signals GREEN on this corridor.'
                      )
                    }
                    className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-subtle"
                  >
                    Set Green Corridor
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateClearance(
                        al.id,
                        'CLEARED',
                        'Ambulance has reached destination hospital. Normal signal timings restored.'
                      )
                    }
                    className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold"
                  >
                    Restore Normal Signal
                  </button>
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Origin Incident:</span>
                  <span className="font-semibold text-slate-800">{al.origin_address || 'GPS Coordinates'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Destination Facility:</span>
                  <span className="font-semibold text-slate-800">{al.destination_address}</span>
                </div>
                {al.traffic_officer_notes && (
                  <div className="pt-2 border-t border-slate-200 text-slate-600">
                    <strong>Traffic Police Log:</strong> {al.traffic_officer_notes}
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
