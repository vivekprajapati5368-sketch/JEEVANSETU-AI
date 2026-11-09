const getApiBaseUrl = () => {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  const hostname = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
  const protocol = typeof window !== 'undefined' ? window.location.protocol : 'http:';
  // If running in development or LAN network (e.g. 192.168.x.x, phone, or laptop)
  return `${protocol}//${hostname}:8000/api`;
};

const API_BASE_URL = getApiBaseUrl();

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('jeevansetu_token');
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let errorDetail = `Request failed with status ${response.status}`;
    try {
      const err = await response.json();
      if (err.detail) errorDetail = typeof err.detail === 'string' ? err.detail : JSON.stringify(err.detail);
    } catch (_) {}
    throw new Error(errorDetail);
  }

  return response.json();
}

export const api = {
  // Auth
  login: (data: any) => request<any>('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  register: (data: any) => request<any>('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  getMe: () => request<any>('/auth/me'),

  // Emergency SOS
  createEmergency: (data: any) => request<any>('/emergencies', { method: 'POST', body: JSON.stringify(data) }),
  getEmergencies: (status?: string) => request<any[]>(`/emergencies${status ? `?status=${status}` : ''}`),
  getEmergency: (id: number) => request<any>(`/emergencies/${id}`),
  getEmergencyByCode: (code: string) => request<any>(`/emergencies/code/${code}`),
  dispatchAmbulance: (id: number, data: { ambulance_id: number; hospital_id: number; notes?: string }) =>
    request<any>(`/emergencies/${id}/dispatch`, { method: 'POST', body: JSON.stringify(data) }),
  updateEmergencyStatus: (id: number, data: { status: string; notes?: string }) =>
    request<any>(`/emergencies/${id}/status`, { method: 'PATCH', body: JSON.stringify(data) }),

  // Hospitals
  getHospitals: (params?: { lat?: number; lng?: number; trauma_only?: boolean; has_icu?: boolean; search?: string }) => {
    const q = new URLSearchParams();
    if (params?.lat !== undefined) q.append('lat', params.lat.toString());
    if (params?.lng !== undefined) q.append('lng', params.lng.toString());
    if (params?.trauma_only) q.append('trauma_only', 'true');
    if (params?.has_icu) q.append('has_icu', 'true');
    if (params?.search) q.append('search', params.search);
    const qs = q.toString();
    return request<any[]>(`/hospitals${qs ? `?${qs}` : ''}`);
  },
  getHospital: (id: number) => request<any>(`/hospitals/${id}`),
  getHospitalNotifications: (hospitalId: number) => request<any[]>(`/hospitals/${hospitalId}/notifications`),
  updateHospitalPrepStatus: (notificationId: number, data: { preparation_status: string; acknowledged_by_doctor?: string }) =>
    request<any>(`/hospitals/notifications/${notificationId}/prep`, { method: 'PATCH', body: JSON.stringify(data) }),

  // Ambulances
  getAmbulances: (params?: { status?: string; hospital_id?: number }) => {
    const q = new URLSearchParams();
    if (params?.status) q.append('status', params.status);
    if (params?.hospital_id) q.append('hospital_id', params.hospital_id.toString());
    const qs = q.toString();
    return request<any[]>(`/ambulances${qs ? `?${qs}` : ''}`);
  },
  getAmbulance: (id: number) => request<any>(`/ambulances/${id}`),
  getFleetSummary: () => request<any>('/ambulances/fleet-summary'),
  updateAmbulanceLocation: (id: number, data: { latitude: number; longitude: number; speed?: number; heading?: number }) =>
    request<any>(`/ambulances/${id}/location`, { method: 'PATCH', body: JSON.stringify(data) }),
  updateAmbulanceStatus: (id: number, data: { current_status: string; notes?: string }) =>
    request<any>(`/ambulances/${id}/status`, { method: 'PATCH', body: JSON.stringify(data) }),
  simulateAmbulanceRoute: (id: number, target_lat: number, target_lng: number) =>
    request<any>(`/ambulances/${id}/simulate-route?target_lat=${target_lat}&target_lng=${target_lng}`, { method: 'POST' }),

  // Beds
  getBeds: (params?: { hospital_id?: number; category?: string }) => {
    const q = new URLSearchParams();
    if (params?.hospital_id) q.append('hospital_id', params.hospital_id.toString());
    if (params?.category) q.append('category', params.category);
    const qs = q.toString();
    return request<any[]>(`/beds${qs ? `?${qs}` : ''}`);
  },
  getBedSummary: () => request<any>('/beds/summary'),
  updateBed: (bedId: number, data: { occupied_beds?: number; reserved_beds?: number }) =>
    request<any>(`/beds/${bedId}`, { method: 'PATCH', body: JSON.stringify(data) }),

  // Blood
  getBloodBanks: (bloodGroup?: string) =>
    request<any[]>(`/blood/banks${bloodGroup ? `?blood_group=${encodeURIComponent(bloodGroup)}` : ''}`),
  getBloodSummary: () => request<any>('/blood/inventory-summary'),
  updateBloodInventory: (id: number, units: number) =>
    request<any>(`/blood/inventory/${id}`, { method: 'PATCH', body: JSON.stringify({ units_available: units }) }),

  // Doctors
  getDoctors: (params?: { hospital_id?: number; specialization?: string; available_only?: boolean }) => {
    const q = new URLSearchParams();
    if (params?.hospital_id) q.append('hospital_id', params.hospital_id.toString());
    if (params?.specialization) q.append('specialization', params.specialization);
    if (params?.available_only) q.append('available_only', 'true');
    const qs = q.toString();
    return request<any[]>(`/doctors${qs ? `?${qs}` : ''}`);
  },
  updateDoctorStatus: (id: number, data: { is_on_duty?: boolean; current_status?: string }) =>
    request<any>(`/doctors/${id}/status`, { method: 'PATCH', body: JSON.stringify(data) }),

  // Traffic
  getTrafficAlerts: (status?: string) =>
    request<any[]>(`/traffic/alerts${status ? `?status=${status}` : ''}`),
  updateTrafficClearance: (alertId: number, data: { signal_clearance_status: string; traffic_officer_notes?: string }) =>
    request<any>(`/traffic/alerts/${alertId}/clearance`, { method: 'PATCH', body: JSON.stringify(data) }),

  // AI & Analytics
  voiceTriage: (data: { transcript: string; language: string; caller_phone?: string; latitude?: number; longitude?: number }) =>
    request<any>('/ai/voice-triage', { method: 'POST', body: JSON.stringify(data) }),
  recommendHospital: (data: { latitude: number; longitude: number; emergency_type?: string; severity?: string }) =>
    request<any[]>(`/ai/recommend-hospital?latitude=${data.latitude}&longitude=${data.longitude}&emergency_type=${encodeURIComponent(data.emergency_type || 'Road Accident')}&severity=${data.severity || 'CRITICAL'}`, { method: 'POST' }),
  getAnalyticsSummary: () => request<any>('/analytics/summary'),
  getAccidentHotspots: () => request<any[]>('/analytics/hotspots'),
  getHourlyDistribution: () => request<any[]>('/analytics/hourly-distribution'),
  getCategoryBreakdown: () => request<any[]>('/analytics/category-breakdown'),

  // Patient Records
  getPatientRecords: () => request<any[]>('/patient-records'),
  createPatientRecord: (data: any) => request<any>('/patient-records', { method: 'POST', body: JSON.stringify(data) }),
  getPatientRecordsByEmergency: (emergencyId: number) => request<any[]>(`/patient-records/${emergencyId}`),
};
