export type UserRole =
  | 'PUBLIC'
  | 'AMBULANCE_OPERATOR'
  | 'HOSPITAL_ADMIN'
  | 'DOCTOR'
  | 'NURSE'
  | 'BLOOD_BANK_ADMIN'
  | 'TRAFFIC_POLICE'
  | 'SUPER_ADMIN';

export type AmbulanceStatus =
  | 'AVAILABLE'
  | 'ASSIGNED'
  | 'ON_THE_WAY'
  | 'REACHED_PATIENT'
  | 'PATIENT_PICKED_UP'
  | 'ON_THE_WAY_TO_HOSPITAL'
  | 'REACHED_HOSPITAL'
  | 'COMPLETED';

export type EmergencyStatus =
  | 'PENDING'
  | 'DISPATCHED'
  | 'EN_ROUTE'
  | 'AT_SCENE'
  | 'TRANSPORTING'
  | 'AT_HOSPITAL'
  | 'RESOLVED'
  | 'CANCELLED';

export type BedCategory =
  | 'GENERAL'
  | 'EMERGENCY'
  | 'ICU'
  | 'NICU'
  | 'PICU'
  | 'TRAUMA'
  | 'SPECIAL';

export type HospitalPrepStatus =
  | 'NOTIFICATION_RECEIVED'
  | 'STAFF_ALERTED'
  | 'DOCTOR_ACKNOWLEDGED'
  | 'BED_PREPARATION'
  | 'EMERGENCY_TEAM_READY'
  | 'PATIENT_ARRIVED'
  | 'TREATMENT_STARTED';

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: UserRole;
  phone_number?: string;
  hospital_id?: number;
  ambulance_id?: number;
  is_active: boolean;
  created_at: string;
}

export interface HospitalBed {
  id: number;
  hospital_id: number;
  bed_category: BedCategory;
  total_beds: number;
  occupied_beds: number;
  reserved_beds: number;
  available_beds: number;
  last_updated: string;
}

export interface Hospital {
  id: number;
  name: string;
  hospital_type: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  latitude: number;
  longitude: number;
  phone: string;
  emergency_helpline: string;
  is_trauma_center: boolean;
  has_icu: boolean;
  has_blood_bank: boolean;
  rating: number;
  created_at: string;
  beds?: HospitalBed[];
  distance_km?: number;
}

export interface Ambulance {
  id: number;
  vehicle_number: string;
  ambulance_type: string;
  hospital_id?: number;
  driver_name: string;
  driver_phone: string;
  current_status: AmbulanceStatus;
  current_lat: number;
  current_lng: number;
  speed_kmh: number;
  fuel_level: number;
  equipment_summary: string;
  distance_km?: number;
  updated_at: string;
}

export interface EmergencyReport {
  id: number;
  emergency_code: string;
  caller_name: string;
  caller_phone: string;
  accident_type: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  injured_count: number;
  description?: string;
  latitude: number;
  longitude: number;
  address?: string;
  photo_url?: string;
  status: EmergencyStatus;
  assigned_ambulance_id?: number;
  assigned_hospital_id?: number;
  ai_triage_score: number;
  ai_recommendation?: string;
  created_at: string;
  updated_at: string;
  assigned_ambulance?: Ambulance;
  assigned_hospital?: Hospital;
}

export interface BloodInventoryItem {
  id: number;
  blood_group: string;
  units_available: number;
  last_updated: string;
}

export interface BloodBank {
  id: number;
  hospital_id?: number;
  name: string;
  address: string;
  contact_phone: string;
  latitude: number;
  longitude: number;
  is_active: boolean;
  government_license_no: string;
  inventory?: BloodInventoryItem[];
}

export interface Doctor {
  id: number;
  hospital_id: number;
  department_id?: number;
  name: string;
  registration_number: string;
  specialization: string;
  experience_years: number;
  phone: string;
  is_on_duty: boolean;
  current_status: 'AVAILABLE' | 'IN_EMERGENCY' | 'IN_SURGERY' | 'OFF_DUTY';
}

export interface HospitalNotification {
  id: number;
  hospital_id: number;
  emergency_id: number;
  ambulance_id?: number;
  notification_type: string;
  title: string;
  message: string;
  eta_minutes: number;
  patient_condition: string;
  required_departments: string;
  acknowledged_by_doctor?: string;
  preparation_status: HospitalPrepStatus;
  created_at: string;
}

export interface TrafficAlert {
  id: number;
  emergency_id: number;
  ambulance_id: number;
  destination_hospital_id: number;
  origin_address?: string;
  destination_address?: string;
  current_lat: number;
  current_lng: number;
  suggested_corridor_route?: string;
  signal_clearance_status: string;
  traffic_officer_notes?: string;
  acknowledged_at?: string;
  created_at: string;
}

export interface TriageResult {
  accident_type: string;
  severity: string;
  injured_count: number;
  recommended_departments: string[];
  criticality_score: number;
  immediate_first_aid: string[];
  parsed_entities: Record<string, any>;
  gemini_summary?: string;
}

export interface PatientEmergencyRecord {
  id: number;
  emergency_id: number;
  hospital_id: number;
  patient_name: string;
  age?: number;
  gender?: string;
  blood_group?: string;
  reported_injuries: string;
  vitals_summary: string;
  initial_treatment_notes?: string;
  attending_doctor_name?: string;
  status: string;
  created_at: string;
}
