import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { LogIn, Key, AlertCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { UserRole } from '../types';
import { Logo } from '../components/Logo';

export const LoginPage: React.FC = () => {
  const { login, quickDemoLogin } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('Password@123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async (role: UserRole) => {
    setError('');
    setLoading(true);
    try {
      await quickDemoLogin(role);
      navigate('/');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full space-y-6">
        <div className="flex flex-col items-center text-center space-y-3">
          <Logo size="xl" showText={false} />
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">
            Sign In to JEEVANSETU AI
          </h2>
          <p className="text-xs text-slate-500">
            Emergency Health Services & Real-Time Operational Access
          </p>
        </div>

        {/* Demo Fast Login Pills */}
        <div className="medical-card p-4 bg-slate-50 border-slate-200 text-xs space-y-2">
          <div className="font-bold text-slate-500 uppercase tracking-wider text-[10px] flex items-center gap-1.5">
            <Key className="w-3.5 h-3.5 text-amber-500" /> 1-Click Instant Demo Credentials
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => handleDemo('SUPER_ADMIN')}
              className="py-1.5 px-2 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg font-semibold text-slate-700 text-left truncate"
            >
              Super Admin
            </button>
            <button
              type="button"
              onClick={() => handleDemo('HOSPITAL_ADMIN')}
              className="py-1.5 px-2 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg font-semibold text-slate-700 text-left truncate"
            >
              Hospital Admin
            </button>
            <button
              type="button"
              onClick={() => handleDemo('DOCTOR')}
              className="py-1.5 px-2 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg font-semibold text-slate-700 text-left truncate"
            >
              ER Doctor (Dr. Sharma)
            </button>
            <button
              type="button"
              onClick={() => handleDemo('AMBULANCE_OPERATOR')}
              className="py-1.5 px-2 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg font-semibold text-slate-700 text-left truncate"
            >
              Ambulance Operator
            </button>
            <button
              type="button"
              onClick={() => handleDemo('TRAFFIC_POLICE')}
              className="py-1.5 px-2 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg font-semibold text-slate-700 text-left truncate"
            >
              Traffic Police
            </button>
            <button
              type="button"
              onClick={() => handleDemo('PUBLIC')}
              className="py-1.5 px-2 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg font-semibold text-slate-700 text-left truncate"
            >
              Registered Citizen
            </button>
          </div>
        </div>

        {/* Login Form */}
        <div className="medical-card p-6 shadow-card">
          {error && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-bold text-slate-700 mb-1">Email Address</label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="doctor.sharma@aiims.gov.in"
                className="w-full text-xs p-3 rounded-xl border border-slate-300 text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-bold text-slate-700 mb-1">Password</label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full text-xs p-3 rounded-xl border border-slate-300 text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-subtle transition-all active:scale-[0.99] disabled:opacity-50"
            >
              <LogIn className="w-4 h-4" />
              {loading ? 'Authenticating...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-4 pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
            Don't have an emergency account yet?{' '}
            <Link to="/register" className="font-bold text-brand-600 hover:underline">
              Register here
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
