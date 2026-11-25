import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Volume2, ShieldAlert, AlertTriangle, ArrowRight, X } from 'lucide-react';
import { api } from '../services/api';
import { TriageResult } from '../types';
import { useUserLocation } from '../contexts/LocationContext';

interface VoiceAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccessSOS?: (emergencyData: any) => void;
}

export const VoiceAssistantModal: React.FC<VoiceAssistantModalProps> = ({
  isOpen,
  onClose,
  onSuccessSOS,
}) => {
  const { location } = useUserLocation();
  const [language, setLanguage] = useState<'hi' | 'en' | 'bn'>('hi');
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [triage, setTriage] = useState<TriageResult | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('keydown', handleEsc);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, [isOpen, onClose]);

  const languageMap = {
    hi: { code: 'hi-IN', label: 'हिन्दी (Hindi)', placeholder: 'बोलिए... जैसे: "मेरा एक्सीडेंट हो गया है मुख्य सड़क पर, तुरंत एंबुलेंस भेजो"' },
    en: { code: 'en-IN', label: 'English', placeholder: `Speak now... e.g. "Severe bike accident in ${location.city || 'my area'}, two people injured"` },
    bn: { code: 'bn-IN', label: 'বাংলা (Bengali)', placeholder: 'বলুন... যেমন: "আমার দুর্ঘটনা ঘটেছে, অবিলম্বে একটি অ্যাম্বুলেন্স পাঠান"' }
  };

  const startListening = () => {
    setErrorMsg('');
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setErrorMsg('Browser speech recognition is unavailable here. Type your emergency description below.');
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = languageMap[language].code;
      recognition.continuous = true;
      recognition.interimResults = true;

      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      recognition.onerror = () => setIsListening(false);

      recognition.onresult = (event: any) => {
        let currentText = '';
        for (let i = 0; i < event.results.length; i++) {
          currentText += event.results[i][0].transcript + ' ';
        }
        setTranscript(currentText.trim());
      };

      recognition.start();
      recognitionRef.current = recognition;
    } catch (e) {
      console.warn('Speech error:', e);
      setIsListening(false);
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  };

  const handleAnalyze = async () => {
    if (!transcript.trim()) return;
    setErrorMsg('');
    setIsAnalyzing(true);
    try {
      const res = await api.voiceTriage({
        transcript,
        language,
        latitude: location.lat,
        longitude: location.lng,
      });
      setTriage(res);
    } catch (err: any) {
      setErrorMsg('Triage analysis error: ' + err.message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleConfirmEmergency = async () => {
    if (!triage) return;
    setErrorMsg('');
    setIsSubmitting(true);
    try {
      const emergency = await api.createEmergency({
        caller_name: 'AI Voice SOS Citizen',
        caller_phone: '+91-9999988888',
        accident_type: triage.accident_type,
        severity: triage.severity,
        injured_count: triage.injured_count,
        description: `[Voice SOS ${language.toUpperCase()}] ${transcript}`,
        latitude: location.lat,
        longitude: location.lng,
        address: location.address || 'Voice SOS Identified Live Location',
      });

      if (onSuccessSOS) {
        onSuccessSOS(emergency);
      }
      onClose();
    } catch (err: any) {
      setErrorMsg('Error creating SOS report: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="voice-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in"
    >
      <div className="bg-white rounded-2xl shadow-elevated border border-slate-200 max-w-xl w-full p-6 relative max-h-[90vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close voice assistant modal"
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-xl bg-brand-50 border border-brand-200 flex items-center justify-center text-brand-600">
            <Volume2 className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h2 id="voice-modal-title" className="text-xl font-bold text-slate-900">
              AI Emergency Voice Assistant
            </h2>
            <p className="text-xs text-slate-500">
              Triaging in Hindi, English & Bengali • Location: <strong>{location.city}</strong>
            </p>
          </div>
        </div>

        {errorMsg && (
          <div role="alert" className="mb-3 p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs font-semibold">
            {errorMsg}
          </div>
        )}

        {/* Language Selector */}
        <div className="flex gap-2 mb-4 bg-slate-100 p-1 rounded-lg">
          {(['hi', 'en', 'bn'] as const).map((l) => (
            <button
              key={l}
              type="button"
              aria-pressed={language === l}
              onClick={() => setLanguage(l)}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${
                language === l ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {languageMap[l].label}
            </button>
          ))}
        </div>

        {/* Voice Input Box */}
        <div className="relative mb-4">
          <label htmlFor="voice-transcript-input" className="sr-only">Emergency description transcript</label>
          <textarea
            id="voice-transcript-input"
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            rows={3}
            placeholder={languageMap[language].placeholder}
            className="w-full text-sm p-3.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500 text-slate-800 bg-slate-50/50 resize-none"
          />

          <div className="flex justify-between items-center mt-2">
            <button
              type="button"
              onClick={isListening ? stopListening : startListening}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-xs transition-all shadow-sm ${
                isListening
                  ? 'bg-emergency-600 text-white animate-pulse'
                  : 'bg-brand-600 hover:bg-brand-700 text-white'
              }`}
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              {isListening ? 'Listening (Tap to Stop)' : 'Tap to Speak'}
            </button>

            <button
              type="button"
              onClick={handleAnalyze}
              disabled={isAnalyzing || !transcript.trim()}
              className="flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold disabled:opacity-40"
            >
              {isAnalyzing ? 'Analyzing AI Triage...' : 'Analyze Emergency'}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Triage Results Display */}
        {triage && (
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-3 mb-4 animate-fade-in">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">AI Clinical Triage</span>
              <span
                className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                  triage.severity === 'CRITICAL'
                    ? 'bg-emergency-100 text-emergency-700'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {triage.severity} ({Math.round(triage.criticality_score)}/100)
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-slate-500">Incident Category:</span>
                <p className="font-bold text-slate-800">{triage.accident_type}</p>
              </div>
              <div>
                <span className="text-slate-500">Estimated Injured:</span>
                <p className="font-bold text-slate-800">{triage.injured_count} person(s)</p>
              </div>
            </div>

            <div>
              <span className="text-xs text-slate-500">Required Emergency Teams:</span>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {triage.recommended_departments.map((d, i) => (
                  <span key={i} className="px-2 py-0.5 bg-brand-100 text-brand-800 rounded text-[11px] font-semibold">
                    {d}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <span className="text-xs font-bold text-slate-700 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500" /> Immediate Bystander First-Aid:
              </span>
              <ul className="mt-1 space-y-1 text-xs text-slate-600 list-disc list-inside">
                {triage.immediate_first_aid.map((aid, idx) => (
                  <li key={idx}>{aid}</li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={handleConfirmEmergency}
              disabled={isSubmitting}
              className="w-full mt-3 py-3 bg-emergency-600 hover:bg-emergency-700 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-emergency transition-all"
            >
              <ShieldAlert className="w-5 h-5" />
              {isSubmitting ? 'Sending Emergency SOS...' : 'Confirm & Send Emergency SOS'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
