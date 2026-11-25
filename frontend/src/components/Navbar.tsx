import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ShieldAlert, Activity, Navigation, HeartPulse, Droplet, UserCheck,
  BarChart2, Menu, X, LogIn, LogOut, ChevronDown, PhoneCall, Mic
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { wsClient } from '../services/websocket';
import { Logo } from './Logo';
import { LiveLocationBar } from './LiveLocationBar';

interface NavbarProps {
  onOpenSOSModal: () => void;
  onOpenVoiceModal: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenSOSModal, onOpenVoiceModal }) => {
  const { user, logout, quickDemoLogin } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dashboardDropdownOpen, setDashboardDropdownOpen] = useState(false);
  const [demoDropdownOpen, setDemoDropdownOpen] = useState(false);
  const [isWsConnected, setIsWsConnected] = useState(true);

  useEffect(() => {
    wsClient.connect();
    const unsub = wsClient.on('connection_change', (data) => {
      setIsWsConnected(data.status === 'CONNECTED');
    });
    return () => {
      unsub();
    };
  }, []);

  const navLinks = [
    { label: 'Find Hospital', path: '/hospitals', icon: HeartPulse },
    { label: 'Track Ambulance', path: '/track', icon: Navigation },
    { label: 'Beds', path: '/beds', icon: Activity },
    { label: 'Blood Bank', path: '/blood', icon: Droplet },
    { label: 'Doctors', path: '/doctors', icon: UserCheck },
    { label: 'Analytics', path: '/analytics', icon: BarChart2 },
  ];

  const dashboardLinks = [
    { label: 'Hospital ER & Pre-Alert', path: '/dashboards/hospital' },
    { label: 'Ambulance Operator', path: '/dashboards/ambulance' },
    { label: 'Traffic Police & Corridors', path: '/dashboards/traffic' },
    { label: 'Master Admin Control', path: '/dashboards/admin' },
    { label: 'Digital Patient Records', path: '/patient-records' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-subtle">
      {/* Top emergency strip */}
      <div className="bg-brand-900 text-white text-[11px] px-4 py-1.5 flex justify-between items-center font-medium">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 font-bold tracking-wider text-brand-200">
            <span className={`w-2 h-2 rounded-full ${isWsConnected ? 'bg-vital-500 animate-pulse' : 'bg-rose-500'}`} />
            {isWsConnected ? 'EMERGENCY GATEWAY ONLINE' : 'CONNECTING...'}
          </span>
          <span className="hidden md:inline text-slate-300">|</span>
          <span className="hidden md:inline text-slate-200">
            EVERY SECOND MATTERS. EVERY LIFE COUNTS.
          </span>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={onOpenVoiceModal}
            className="flex items-center gap-1 text-brand-300 hover:text-white transition-colors"
          >
            <Mic className="w-3.5 h-3.5 text-brand-400" />
            <span className="hidden sm:inline">Voice SOS (हिन्दी/বাংলা/Eng)</span>
          </button>
          <a
            href="tel:112"
            className="flex items-center gap-1 bg-emergency-600 hover:bg-emergency-700 text-white px-2 py-0.5 rounded font-bold"
          >
            <PhoneCall className="w-3 h-3" /> 112
          </a>
        </div>
      </div>

      {/* Main navigation */}
      <div className="max-w-[1440px] mx-auto px-3 sm:px-5">
        <div className="flex items-center justify-between gap-2 h-16">
          {/* Medical Brand Logo */}
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <Logo size="md" />
          </Link>

          {/* User's Live Location Area Indicator */}
          <div className="hidden md:flex items-center shrink-0">
            <LiveLocationBar compact={true} />
          </div>

          {/* Desktop Nav Links */}
          <nav className="hidden xl:flex items-center gap-0.5 min-w-0">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = location.pathname === link.path;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] 2xl:text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
                    isActive
                      ? 'bg-brand-50 text-brand-700'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="hidden 2xl:block w-3.5 h-3.5 text-slate-500" />
                  {link.label}
                </Link>
              );
            })}

            {/* Dashboards Dropdown */}
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setDashboardDropdownOpen(!dashboardDropdownOpen)}
                className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] 2xl:text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-50 whitespace-nowrap"
              >
                Dashboards <ChevronDown className="w-3.5 h-3.5" />
              </button>
              {dashboardDropdownOpen && (
                <div
                  onMouseLeave={() => setDashboardDropdownOpen(false)}
                  className="absolute right-0 mt-1 w-56 bg-white rounded-xl shadow-elevated border border-slate-200 py-2 z-50 animate-fade-in"
                >
                  {dashboardLinks.map((d) => (
                    <Link
                      key={d.path}
                      to={d.path}
                      onClick={() => setDashboardDropdownOpen(false)}
                      className="block px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-brand-50 hover:text-brand-700"
                    >
                      {d.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </nav>

          {/* Action CTAs: SOS button + Auth */}
          <div className="hidden sm:flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenSOSModal}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-emergency-600 hover:bg-emergency-700 text-white rounded-xl font-extrabold text-[11px] 2xl:text-xs tracking-wide shadow-emergency transition-all active:scale-95 animate-pulse-fast whitespace-nowrap shrink-0"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              EMERGENCY SOS
            </button>

            {user ? (
              <div className="flex items-center gap-2 border-l border-slate-200 pl-2.5">
                <Link
                  to="/dashboards/user"
                  className="text-xs font-bold text-slate-800 hover:text-brand-600 truncate max-w-[110px]"
                >
                  {user.full_name}
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  aria-label="Logout"
                  className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 shrink-0">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setDemoDropdownOpen(!demoDropdownOpen)}
                    className="px-2.5 py-1.5 text-[11px] 2xl:text-xs font-bold text-brand-700 bg-brand-50 hover:bg-brand-100 rounded-lg border border-brand-200 flex items-center gap-1 whitespace-nowrap"
                  >
                    Demo Login <ChevronDown className="w-3 h-3" />
                  </button>
                  {demoDropdownOpen && (
                    <div
                      onMouseLeave={() => setDemoDropdownOpen(false)}
                      className="absolute right-0 mt-1 w-60 bg-white rounded-xl shadow-elevated border border-slate-200 p-2 z-50 text-xs"
                    >
                      <div className="font-bold text-slate-500 text-[10px] uppercase px-2 py-1">
                        Instant Demo Role Login
                      </div>
                      <button
                        onClick={() => { quickDemoLogin('SUPER_ADMIN'); setDemoDropdownOpen(false); }}
                        className="w-full text-left px-2 py-1.5 rounded hover:bg-slate-100 font-semibold"
                      >
                        Super Admin
                      </button>
                      <button
                        onClick={() => { quickDemoLogin('HOSPITAL_ADMIN'); setDemoDropdownOpen(false); }}
                        className="w-full text-left px-2 py-1.5 rounded hover:bg-slate-100 font-semibold"
                      >
                        AIIMS Hospital Admin
                      </button>
                      <button
                        onClick={() => { quickDemoLogin('DOCTOR'); setDemoDropdownOpen(false); }}
                        className="w-full text-left px-2 py-1.5 rounded hover:bg-slate-100 font-semibold"
                      >
                        ER Doctor (Dr. Sharma)
                      </button>
                      <button
                        onClick={() => { quickDemoLogin('AMBULANCE_OPERATOR'); setDemoDropdownOpen(false); }}
                        className="w-full text-left px-2 py-1.5 rounded hover:bg-slate-100 font-semibold"
                      >
                        Ambulance Operator
                      </button>
                      <button
                        onClick={() => { quickDemoLogin('TRAFFIC_POLICE'); setDemoDropdownOpen(false); }}
                        className="w-full text-left px-2 py-1.5 rounded hover:bg-slate-100 font-semibold"
                      >
                        Traffic Police Command
                      </button>
                    </div>
                  )}
                </div>

                <Link
                  to="/login"
                  className="flex items-center gap-1 px-2.5 py-1.5 text-[11px] 2xl:text-xs font-bold text-slate-700 hover:text-slate-900 whitespace-nowrap"
                >
                  <LogIn className="w-3.5 h-3.5 text-slate-500" /> Sign In
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu hamburger */}
          <div className="flex items-center gap-2 xl:hidden shrink-0">
            <button
              onClick={onOpenSOSModal}
              className="px-3 py-1.5 bg-emergency-600 text-white rounded-lg font-bold text-xs shadow-emergency"
            >
              SOS
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 pt-2 pb-6 space-y-3">
          <div className="py-2 border-b border-slate-100">
            <LiveLocationBar compact={false} />
          </div>

          {navLinks.map((l) => (
            <Link
              key={l.path}
              to={l.path}
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-bold text-slate-700 border-b border-slate-100"
            >
              {l.label}
            </Link>
          ))}
          <div className="pt-2">
            <div className="text-xs font-black uppercase tracking-wider text-slate-400 mb-2">Dashboards</div>
            {dashboardLinks.map((d) => (
              <Link
                key={d.path}
                to={d.path}
                onClick={() => setMobileMenuOpen(false)}
                className="block py-1.5 text-sm font-semibold text-brand-700"
              >
                {d.label}
              </Link>
            ))}
          </div>
          <div className="pt-4 border-t border-slate-200 flex flex-col gap-2">
            {user ? (
              <button
                onClick={() => { logout(); setMobileMenuOpen(false); }}
                className="w-full py-2 bg-slate-100 text-slate-700 rounded-lg text-sm font-bold"
              >
                Log Out ({user.full_name})
              </button>
            ) : (
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full py-2 bg-brand-600 text-white rounded-lg text-sm font-bold text-center"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
