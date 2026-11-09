import React from 'react';
import { ShieldCheck, HeartPulse, Sparkles, Navigation, Award, Users, CheckCircle } from 'lucide-react';

export const AboutPage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-brand-700 text-white flex items-center justify-center font-mono font-black text-2xl mx-auto shadow-card">
          JS
        </div>
        <h1 className="text-4xl font-black text-slate-900 tracking-tight">
          About JEEVANSETU AI
        </h1>
        <p className="text-base text-brand-600 font-extrabold uppercase tracking-wider">
          EVERY SECOND MATTERS. EVERY LIFE COUNTS.
        </p>
        <p className="text-sm text-slate-600 max-w-2xl mx-auto leading-relaxed">
          JEEVANSETU AI is a public welfare emergency healthcare response platform engineered to save lives
          during the critical "Golden Hour" of trauma and acute medical emergencies.
        </p>
      </div>

      <div className="medical-card p-8 space-y-6">
        <h2 className="text-xl font-black text-slate-900">The Problem We Solve</h2>
        <p className="text-xs text-slate-600 leading-relaxed">
          In India, road accident and emergency mortality remains heavily impacted by delays in ambulance dispatch,
          traffic gridlock, and lack of pre-arrival coordination with receiving hospitals. Trauma patients routinely
          reach emergency rooms without prior clinical notification, forcing doctors to scramble for vacant ICU beds,
          operating bays, and matching blood units while precious minutes tick away.
        </p>

        <h2 className="text-xl font-black text-slate-900 pt-4 border-t border-slate-100">
          The Integrated JEEVANSETU Architecture
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
            <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emergency-600" /> One-Tap & Multi-Lingual Voice SOS
            </h4>
            <p className="text-slate-600">
              Citizens report accidents without registration. Native speech recognition supports Hindi, Bengali,
              and English with automated severity calculation.
            </p>
          </div>

          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
            <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
              <Navigation className="w-4 h-4 text-brand-600" /> Real-Time GPS Tracking & Fleet Allocation
            </h4>
            <p className="text-slate-600">
              Live OpenStreetMap GIS tracking enables closest ALS/BLS dispatch with dynamic arrival estimation.
            </p>
          </div>

          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
            <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
              <HeartPulse className="w-4 h-4 text-vital-600" /> Hospital Staff Pre-Alert Terminal
            </h4>
            <p className="text-slate-600">
              Emergency doctors receive in-transit patient vitals, preparing trauma resuscitation bays and blood units
              before the ambulance arrives.
            </p>
          </div>

          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
            <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-500" /> Green Corridor Coordination
            </h4>
            <p className="text-slate-600">
              Automated traffic police notification enables simulated and real priority signal clearance.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
