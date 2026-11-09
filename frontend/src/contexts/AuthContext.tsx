import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import { api } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password?: string) => Promise<void>;
  register: (data: any) => Promise<void>;
  logout: () => void;
  quickDemoLogin: (role: UserRole) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('jeevansetu_token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    async function loadUser() {
      if (token) {
        try {
          const me = await api.getMe();
          setUser(me);
        } catch (err) {
          console.warn('Session expired or invalid token');
          localStorage.removeItem('jeevansetu_token');
          setToken(null);
          setUser(null);
        }
      }
      setIsLoading(false);
    }
    loadUser();
  }, [token]);

  const login = async (email: string, password = 'Password@123') => {
    setIsLoading(true);
    try {
      const res = await api.login({ email, password });
      localStorage.setItem('jeevansetu_token', res.access_token);
      setToken(res.access_token);
      setUser(res.user);
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (data: any) => {
    setIsLoading(true);
    try {
      await api.register(data);
      await login(data.email, data.password);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('jeevansetu_token');
    setToken(null);
    setUser(null);
  };

  const quickDemoLogin = async (role: UserRole) => {
    const demoAccounts: Record<UserRole, string> = {
      SUPER_ADMIN: 'admin@jeevansetu.gov.in',
      AMBULANCE_OPERATOR: 'operator@jeevansetu.gov.in',
      HOSPITAL_ADMIN: 'hospital@aiims.gov.in',
      DOCTOR: 'doctor.sharma@aiims.gov.in',
      NURSE: 'nurse.anita@aiims.gov.in',
      BLOOD_BANK_ADMIN: 'bloodbank@delhiredcross.org',
      TRAFFIC_POLICE: 'traffic@delhipolice.gov.in',
      PUBLIC: 'citizen@gmail.com',
    };
    const email = demoAccounts[role] || 'admin@jeevansetu.gov.in';
    await login(email, 'Password@123');
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, register, logout, quickDemoLogin }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
