import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, PhoneCall, Heart, MapPin, Activity, Award } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-slate-950 text-slate-300 pt-16 pb-12 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-12 border-b border-slate-800">
          {/* Brand Info */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-brand-600 flex items-center justify-center text-white shadow-card font-black text-lg">
                <span className="font-mono">JS</span>
              </div>
              <span className="font-extrabold text-xl text-white tracking-tight">JEEVANSETU AI</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Autonomous integrated emergency healthcare, smart ambulance tracking, and hospital pre-alert network.
              Reducing avoidable transit delays to save precious lives during the golden hour.
            </p>
            <div className="flex items-center gap-2 text-[11px] text-emerald-400 font-semibold bg-emerald-950/60 border border-emerald-800/60 px-3 py-1.5 rounded-lg w-fit">
              <ShieldCheck className="w-4 h-4" /> 100% Free Public Welfare Service
            </div>
          </div>

          {/* Quick Helplines */}
          <div>
            <h4 className="text-xs font-black uppercase tracking-wider text-white mb-4">
              Emergency Toll-Free Helplines
            </h4>
            <ul className="space-y-2 text-xs">
              <li className="flex justify-between items-center py-1 border-b border-slate-800">
                <span className="text-slate-400">Universal Emergency</span>
                <a href="tel:112" className="font-bold text-rose-400 hover:underline">112</a>
              </li>
              <li className="flex justify-between items-center py-1 border-b border-slate-800">
                <span className="text-slate-400">Medical Disaster Response</span>
                <a href="tel:108" className="font-bold text-white hover:underline">108</a>
              </li>
              <li className="flex justify-between items-center py-1 border-b border-slate-800">
                <span className="text-slate-400">Free Ambulance Service</span>
                <a href="tel:102" className="font-bold text-white hover:underline">102</a>
              </li>
              <li className="flex justify-between items-center py-1 border-b border-slate-800">
                <span className="text-slate-400">National Highway Helpline</span>
                <a href="tel:1033" className="font-bold text-white hover:underline">1033</a>
              </li>
              <li className="flex justify-between items-center py-1">
                <span className="text-slate-400">Delhi Traffic Police Command</span>
                <a href="tel:1095" className="font-bold text-white hover:underline">1095</a>
              </li>
            </ul>
          </div>

          {/* Main Modules */}
          <div>
            <h4 className="text-xs font-black uppercase tracking-wider text-white mb-4">
              Integrated Modules
            </h4>
            <ul className="space-y-2 text-xs">
              <li><Link to="/hospitals" className="hover:text-white transition-colors">Nearby Hospital Directory</Link></li>
              <li><Link to="/track" className="hover:text-white transition-colors">Live Ambulance GPS Tracking</Link></li>
              <li><Link to="/beds" className="hover:text-white transition-colors">Hospital Bed Availability Roster</Link></li>
              <li><Link to="/blood" className="hover:text-white transition-colors">Blood Bank Inventory Matrix</Link></li>
              <li><Link to="/doctors" className="hover:text-white transition-colors">Emergency Specialist Duty Roster</Link></li>
              <li><Link to="/analytics" className="hover:text-white transition-colors">Accident Hotspots & Analytics</Link></li>
            </ul>
          </div>

          {/* Dashboards & Portal */}
          <div>
            <h4 className="text-xs font-black uppercase tracking-wider text-white mb-4">
              Operational Dashboards
            </h4>
            <ul className="space-y-2 text-xs">
              <li><Link to="/dashboards/hospital" className="hover:text-white transition-colors">Hospital ER & Pre-Alert Terminal</Link></li>
              <li><Link to="/dashboards/ambulance" className="hover:text-white transition-colors">Ambulance Fleet Dispatcher</Link></li>
              <li><Link to="/dashboards/traffic" className="hover:text-white transition-colors">Traffic Police Green Corridor</Link></li>
              <li><Link to="/dashboards/admin" className="hover:text-white transition-colors">National Super Admin Control</Link></li>
              <li><Link to="/patient-records" className="hover:text-white transition-colors">Digital Emergency Health Records</Link></li>
              <li><Link to="/about" className="hover:text-white transition-colors">About JEEVANSETU AI</Link></li>
            </ul>
          </div>
        </div>

        {/* Bottom Credits */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <p>© 2026 JEEVANSETU AI. Autonomous Public Healthcare Emergency Response System.</p>
          <div className="flex items-center gap-6">
            <span className="flex items-center gap-1.5 text-slate-400">
              <Activity className="w-3.5 h-3.5 text-brand-400" /> Open Source & Free GIS API
            </span>
            <span className="flex items-center gap-1.5 text-slate-400">
              <Award className="w-3.5 h-3.5 text-emerald-400" /> Digital India Compliant
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};
