import { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { LocationProvider } from './contexts/LocationContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { EmergencySOSModal } from './components/EmergencySOSModal';
import { VoiceAssistantModal } from './components/VoiceAssistantModal';

import { HomePage } from './pages/HomePage';
import { NearbyHospitalsPage } from './pages/NearbyHospitalsPage';
import { LiveAmbulanceTrackingPage } from './pages/LiveAmbulanceTrackingPage';
import { BedAvailabilityPage } from './pages/BedAvailabilityPage';
import { BloodAvailabilityPage } from './pages/BloodAvailabilityPage';
import { DoctorAvailabilityPage } from './pages/DoctorAvailabilityPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { DigitalPatientRecordsPage } from './pages/DigitalPatientRecordsPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { AboutPage } from './pages/AboutPage';

import { HospitalDashboard } from './pages/dashboards/HospitalDashboard';
import { AmbulanceDashboard } from './pages/dashboards/AmbulanceDashboard';
import { TrafficDashboard } from './pages/dashboards/TrafficDashboard';
import { AdminDashboard } from './pages/dashboards/AdminDashboard';
import { UserDashboard } from './pages/dashboards/UserDashboard';

export function App() {
  const [sosModalOpen, setSosModalOpen] = useState(false);
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);

  return (
    <AuthProvider>
      <LocationProvider>
        <Router basename={import.meta.env.BASE_URL}>
          <div className="flex flex-col min-h-screen bg-slate-50 text-slate-900 font-sans">
            <Navbar
              onOpenSOSModal={() => setSosModalOpen(true)}
              onOpenVoiceModal={() => setVoiceModalOpen(true)}
            />

            <main id="main-content" className="flex-1">
              <Routes>
                <Route
                  path="/"
                  element={
                    <HomePage
                      onOpenSOSModal={() => setSosModalOpen(true)}
                      onOpenVoiceModal={() => setVoiceModalOpen(true)}
                    />
                  }
                />
                <Route path="/hospitals" element={<NearbyHospitalsPage />} />
                <Route path="/track" element={<LiveAmbulanceTrackingPage />} />
                <Route path="/beds" element={<BedAvailabilityPage />} />
                <Route path="/blood" element={<BloodAvailabilityPage />} />
                <Route path="/doctors" element={<DoctorAvailabilityPage />} />
                <Route path="/analytics" element={<AnalyticsPage />} />
                <Route path="/patient-records" element={<DigitalPatientRecordsPage />} />

                {/* Operational Dashboards */}
                <Route path="/dashboards/hospital" element={<HospitalDashboard />} />
                <Route path="/dashboards/ambulance" element={<AmbulanceDashboard />} />
                <Route path="/dashboards/traffic" element={<TrafficDashboard />} />
                <Route path="/dashboards/admin" element={<AdminDashboard />} />
                <Route path="/dashboards/user" element={<UserDashboard />} />

                {/* General Pages */}
                <Route path="/about" element={<AboutPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>

            <Footer />

            {/* Global Floating Modals */}
            {sosModalOpen && (
              <EmergencySOSModal
                isOpen={sosModalOpen}
                onClose={() => setSosModalOpen(false)}
              />
            )}
            {voiceModalOpen && (
              <VoiceAssistantModal
                isOpen={voiceModalOpen}
                onClose={() => setVoiceModalOpen(false)}
              />
            )}
          </div>
        </Router>
      </LocationProvider>
    </AuthProvider>
  );
}

export default App;
