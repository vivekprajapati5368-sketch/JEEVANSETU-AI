import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { UserPlus, AlertCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { UserRole } from '../types';
import { Logo } from '../components/Logo';

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<UserRole>('PUBLIC');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register({
        full_name: fullName,
        email,
        password,
        phone_number: phone,
        role,
      });
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Registration failed.');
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
            Create an Emergency Account
          </h2>
          <p className="text-xs text-slate-500">
            Join the JEEVANSETU AI Public Emergency Response Network
          </p>
        </div>

        <div className="medical-card p-6 shadow-card">
          {error && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="register-full-name" className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
              <input
                id="register-full-name"
                type="text"
                autoComplete="name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Dr. / Officer / Citizen Name"
                className="w-full text-xs p-3 rounded-xl border border-slate-300 text-slate-800"
              />
            </div>

            <div>
              <label htmlFor="register-email" className="block text-xs font-bold text-slate-700 mb-1">Email Address</label>
              <input
                id="register-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@jeevansetu.gov.in"
                className="w-full text-xs p-3 rounded-xl border border-slate-300 text-slate-800"
              />
            </div>

            <div>
              <label htmlFor="register-phone" className="block text-xs font-bold text-slate-700 mb-1">Phone Number</label>
              <input
                id="register-phone"
                type="tel"
                autoComplete="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91-9876543210"
                className="w-full text-xs p-3 rounded-xl border border-slate-300 text-slate-800"
              />
            </div>

            <div>
              <label htmlFor="register-role" className="block text-xs font-bold text-slate-700 mb-1">Role in Emergency System</label>
              <select
                id="register-role"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full text-xs p-3 rounded-xl border border-slate-300 text-slate-800 bg-white font-semibold"
              >
                <option value="PUBLIC">Public User / Citizen</option>
                <option value="DOCTOR">Emergency Doctor</option>
                <option value="NURSE">Triage Nurse</option>
                <option value="AMBULANCE_OPERATOR">Ambulance Paramedic</option>
                <option value="HOSPITAL_ADMIN">Hospital Administrator</option>
                <option value="TRAFFIC_POLICE">Traffic Police Command</option>
              </select>
            </div>

            <div>
              <label htmlFor="register-password" className="block text-xs font-bold text-slate-700 mb-1">Password</label>
              <input
                id="register-password"
                type="password"
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full text-xs p-3 rounded-xl border border-slate-300 text-slate-800"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-subtle transition-all active:scale-[0.99] disabled:opacity-50"
            >
              <UserPlus className="w-4 h-4" />
              {loading ? 'Creating Account...' : 'Register'}
            </button>
          </form>

          <div className="mt-4 pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
            Already registered?{' '}
            <Link to="/login" className="font-bold text-brand-600 hover:underline">
              Sign In here
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
