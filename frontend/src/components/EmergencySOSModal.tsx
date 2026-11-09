import React, { useState, useEffect } from 'react';
import { ShieldAlert, PhoneCall, MapPin, Check, X, ArrowRight, Navigation, RefreshCw } from 'lucide-react';
import { api } from '../services/api';
import { LeafletMap } from './LeafletMap';
import { useUserLocation } from '../contexts/LocationContext';

interface EmergencySOSModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccessSOS?: (emergency: any) => void;
}

const ACCIDENT_CATEGORIES = [
  'Road Accident',
  'Bike Accident',
  'Car Accident',
  'Multiple Vehicle Collision',
  'Fire Accident',
  'Industrial Accident',
  'Serious Injury',
  'Cardiac Emergency',
  'Breathing Emergency',
  'Other Medical Emergency',
];

export const EmergencySOSModal: React.FC<EmergencySOSModalProps> = ({
  isOpen,
  onClose,
  onSuccessSOS,
}) => {
  const { location, detectLiveLocation } = useUserLocation();

  const [callerName, setCallerName] = useState('Anonymous Good Samaritan');
  const [callerPhone, setCallerPhone] = useState('+91-9876543210');
  const [accidentType, setAccidentType] = useState('Road Accident');
  const [severity, setSeverity] = useState<'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'>('CRITICAL');
  const [injuredCount, setInjuredCount] = useState(1);
  const [description, setDescription] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({ lat: location.lat, lng: location.lng });
  const [locationName, setLocationName] = useState(location.address);
  const [showMapPicker, setShowMapPicker] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [submittedEmergency, setSubmittedEmergency] = useState<any | null>(null);

  useEffect(() => {
    if (location) {
      setCoords({ lat: location.lat, lng: location.lng });
      setLocationName(location.address);
    }
  }, [location]);

  const handleRefreshGPS = async () => {
    setIsLocating(true);
    const newLoc = await detectLiveLocation(false);
    if (newLoc) {
      setCoords({ lat: newLoc.lat, lng: newLoc.lng });
      setLocationName(newLoc.address);
    }
    setIsLocating(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const result = await api.createEmergency({
        caller_name: callerName,
        caller_phone: callerPhone,
        accident_type: accidentType,
        severity,
        injured_count: injuredCount,
        description,
        latitude: coords.lat,
        longitude: coords.lng,
        address: locationName,
      });
      setSubmittedEmergency(result);
      if (onSuccessSOS) {
        onSuccessSOS(result);
      }
    } catch (err: any) {
      alert('Error initiating Emergency SOS: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-elevated border border-slate-200 max-w-2xl w-full p-6 relative max-h-[92vh] overflow-y-auto my-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100"
        >
          <X className="w-5 h-5" />
        </button>

        {submittedEmergency ? (
          <div className="text-center py-6 space-y-4 animate-fade-in">
            <div className="w-16 h-16 bg-vital-50 text-vital-600 border border-vital-200 rounded-full flex items-center justify-center mx-auto shadow-subtle">
              <Check className="w-8 h-8" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-vital-600 bg-vital-50 px-3 py-1 rounded-full border border-vital-200">
                EMERGENCY SOS DISPATCHED
              </span>
              <h3 className="text-2xl font-black text-slate-900 mt-2">
                Emergency Code: {submittedEmergency.emergency_code}
              </h3>
              <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
                Incident logged in national emergency pipeline. Nearby ambulances and designated trauma centers have been automatically alerted.
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-left space-y-2 text-xs">
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Incident Category:</span>
                <span className="font-bold text-slate-800">{submittedEmergency.accident_type}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Reported Injured:</span>
                <span className="font-bold text-slate-800">{submittedEmergency.injured_count} person(s)</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Dispatch Location:</span>
                <span className="font-bold text-slate-800">{submittedEmergency.address}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Coordinates:</span>
                <span className="font-mono text-slate-700">{submittedEmergency.latitude.toFixed(5)}, {submittedEmergency.longitude.toFixed(5)}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <a
                href={`/track?code=${submittedEmergency.emergency_code}`}
                className="flex-1 py-3 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-card"
              >
                Track Ambulance & Live Route
                <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href="tel:112"
                className="py-3 px-5 bg-emergency-50 hover:bg-emergency-100 text-emergency-700 border border-emergency-200 rounded-xl font-bold text-sm flex items-center justify-center gap-2"
              >
                <PhoneCall className="w-4 h-4" /> Call 112 Directly
              </a>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-emergency-600 text-white flex items-center justify-center shadow-emergency">
                  <ShieldAlert className="w-6 h-6 animate-pulse" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900 tracking-tight">ONE-TAP PUBLIC EMERGENCY SOS</h3>
                  <p className="text-xs text-slate-500">Live GPS Area Dispatch • Zero registration required</p>
                </div>
              </div>
              <a
                href="tel:112"
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-emergency-50 text-emergency-700 border border-emergency-200 rounded-lg text-xs font-bold hover:bg-emergency-100"
              >
                <PhoneCall className="w-3.5 h-3.5" /> Call India 112
              </a>
            </div>

            {/* LIVE GPS LOCATION BOX */}
            <div className="bg-brand-50/70 border border-brand-200 rounded-xl p-3 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-brand-900 flex items-center gap-1.5">
                  <Navigation className="w-3.5 h-3.5 text-brand-600 animate-pulse" />
                  Your Live Detected Emergency Location
                </span>
                <button
                  type="button"
                  onClick={handleRefreshGPS}
                  disabled={isLocating}
                  className="text-[11px] font-bold text-brand-700 hover:text-brand-900 flex items-center gap-1 underline"
                >
                  <RefreshCw className={`w-3 h-3 ${isLocating ? 'animate-spin' : ''}`} />
                  {isLocating ? 'Acquiring GPS...' : 'Refine Live GPS'}
                </button>
              </div>

              <input
                type="text"
                required
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                className="w-full text-xs p-2.5 rounded-lg border border-brand-200 text-slate-900 bg-white font-medium"
                placeholder="Incident street address, landmark or flyover"
              />

              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>Lat: {coords.lat.toFixed(5)}, Lng: {coords.lng.toFixed(5)}</span>
                <button
                  type="button"
                  onClick={() => setShowMapPicker(!showMapPicker)}
                  className="font-bold text-brand-600 hover:underline"
                >
                  {showMapPicker ? 'Close Map' : 'Adjust Pin on Map'}
                </button>
              </div>

              {showMapPicker && (
                <div className="mt-2 h-44 rounded-xl overflow-hidden border border-slate-300">
                  <LeafletMap
                    center={[coords.lat, coords.lng]}
                    zoom={15}
                    markers={[
                      {
                        id: 'picker',
                        lat: coords.lat,
                        lng: coords.lng,
                        type: 'incident',
                        title: 'Selected Accident Site',
                      },
                    ]}
                    onLocationSelect={(lat, lng) => {
                      setCoords({ lat, lng });
                      setLocationName(`Manual Map Pin: ${lat.toFixed(4)}, ${lng.toFixed(4)}`);
                    }}
                    className="h-full w-full"
                  />
                </div>
              )}
            </div>

            {/* Category Select */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Select Emergency Category</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {ACCIDENT_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setAccidentType(cat)}
                    className={`py-2 px-2.5 text-xs font-semibold rounded-xl border text-left transition-all ${
                      accidentType === cat
                        ? 'bg-emergency-50 border-emergency-500 text-emergency-700 shadow-sm font-bold'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Severity & Injured count */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Severity Level</label>
                <div className="flex gap-1.5">
                  {(['CRITICAL', 'HIGH', 'MEDIUM'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSeverity(s)}
                      className={`flex-1 py-1.5 text-xs font-bold rounded-lg border transition-all ${
                        severity === s
                          ? s === 'CRITICAL'
                            ? 'bg-emergency-600 text-white border-emergency-600'
                            : 'bg-amber-500 text-white border-amber-500'
                          : 'bg-slate-50 text-slate-600 border-slate-200'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Number of Injured</label>
                <div className="flex items-center border border-slate-300 rounded-lg overflow-hidden h-[34px]">
                  <button
                    type="button"
                    onClick={() => setInjuredCount(Math.max(1, injuredCount - 1))}
                    className="px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                  >
                    -
                  </button>
                  <span className="flex-1 text-center font-bold text-sm text-slate-900">{injuredCount}</span>
                  <button
                    type="button"
                    onClick={() => setInjuredCount(injuredCount + 1)}
                    className="px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            {/* Contact Phone & Name */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Your Contact Phone *</label>
                <input
                  type="tel"
                  required
                  value={callerPhone}
                  onChange={(e) => setCallerPhone(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 text-slate-800"
                  placeholder="+91-XXXXXXXXXX"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Your Name / Witness</label>
                <input
                  type="text"
                  value={callerName}
                  onChange={(e) => setCallerName(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 text-slate-800"
                  placeholder="Anonymous Citizen"
                />
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Incident Details / Condition of Victims</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                className="w-full text-xs p-2.5 rounded-lg border border-slate-300 text-slate-800 resize-none"
                placeholder="Mention trapped victims, fire, heavy bleeding, or vehicle details..."
              />
            </div>

            {/* Submit Action */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 bg-emergency-600 hover:bg-emergency-700 text-white rounded-xl font-bold text-base flex items-center justify-center gap-2 shadow-emergency transition-all active:scale-[0.99] disabled:opacity-50"
            >
              <ShieldAlert className="w-5 h-5" />
              {isSubmitting ? 'DISPATCHING EMERGENCY AMBULANCES...' : 'SEND EMERGENCY SOS NOW'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
