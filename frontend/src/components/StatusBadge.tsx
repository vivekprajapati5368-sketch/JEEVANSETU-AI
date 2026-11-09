import React from 'react';

interface StatusBadgeProps {
  status: string;
  size?: 'sm' | 'md';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'md' }) => {
  const s = status.toUpperCase();
  let bg = 'bg-slate-100 text-slate-800 border-slate-200';
  let dot = 'bg-slate-500';

  if (s === 'AVAILABLE' || s === 'RESOLVED' || s === 'TREATMENT_STARTED' || s === 'EMERGENCY_TEAM_READY') {
    bg = 'bg-emerald-50 text-emerald-700 border-emerald-200';
    dot = 'bg-emerald-500';
  } else if (s === 'DISPATCHED' || s === 'ON_THE_WAY' || s === 'GREEN_CORRIDOR_ACTIVE' || s === 'BED_PREPARATION') {
    bg = 'bg-blue-50 text-blue-700 border-blue-200';
    dot = 'bg-blue-500 animate-pulse';
  } else if (s === 'CRITICAL' || s === 'PENDING' || s === 'ASSIGNED' || s === 'NOTIFICATION_RECEIVED') {
    bg = 'bg-rose-50 text-rose-700 border-rose-200';
    dot = 'bg-rose-600 animate-ping-slow';
  } else if (s === 'HIGH' || s === 'AT_SCENE' || s === 'REACHED_PATIENT' || s === 'CONGESTED') {
    bg = 'bg-amber-50 text-amber-800 border-amber-200';
    dot = 'bg-amber-500';
  }

  const px = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs';

  return (
    <span className={`inline-flex items-center gap-1.5 font-semibold rounded-full border ${bg} ${px}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`}></span>
      {status.replace(/_/g, ' ')}
    </span>
  );
};
