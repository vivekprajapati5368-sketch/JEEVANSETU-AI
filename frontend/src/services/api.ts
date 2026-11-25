// Hybrid API Client with Stateful Standalone Fallback for GitHub Pages / Static Hosting
import { calculateDistance } from './nearbyHospitals';

const getApiBaseUrl = () => {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  if (typeof window === 'undefined') {
    return '';
  }
  const hostname = window.location.hostname;
  const protocol = window.location.protocol;
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return 'http://localhost:8000/api';
  }
  if (hostname.startsWith('192.168.') || hostname.startsWith('10.') || hostname.startsWith('172.')) {
    return `${protocol}//${hostname}:8000/api`;
  }
  // Static cloud hosting (e.g. GitHub Pages) without external backend URL configured
  return '';
};

const API_BASE_URL = getApiBaseUrl();

// ---------------- Seed Store for Standalone / GitHub Pages Deployments ----------------
const FALLBACK_HOSPITALS: any[] = [
  {
    id: 1,
    name: 'AIIMS (All India Institute of Medical Sciences)',
    hospital_type: 'Government',
    address: 'Sri Aurobindo Marg, Ansari Nagar, New Delhi',
    city: 'New Delhi',
    state: 'Delhi',
    pincode: '110029',
    latitude: 28.5672,
    longitude: 77.2100,
    phone: '+91-11-26588500',
    emergency_helpline: '102 / 011-26593677',
    is_trauma_center: true,
    has_icu: true,
    has_blood_bank: true,
    rating: 4.9,
    created_at: new Date().toISOString(),
  },
  {
    id: 2,
    name: 'Safdarjung Hospital & VMMC',
    hospital_type: 'Government',
    address: 'Ring Road, Opposite AIIMS, New Delhi',
    city: 'New Delhi',
    state: 'Delhi',
    pincode: '110029',
    latitude: 28.5705,
    longitude: 77.2078,
    phone: '+91-11-26165060',
    emergency_helpline: '011-26165032',
    is_trauma_center: true,
    has_icu: true,
    has_blood_bank: true,
    rating: 4.7,
    created_at: new Date().toISOString(),
  },
  {
    id: 3,
    name: 'Dr. Ram Manohar Lohia (RML) Hospital',
    hospital_type: 'Government',
    address: 'Baba Kharak Singh Marg, Connaught Place, New Delhi',
    city: 'New Delhi',
    state: 'Delhi',
    pincode: '110001',
    latitude: 28.6258,
    longitude: 77.2010,
    phone: '+91-11-23365525',
    emergency_helpline: '011-23404444',
    is_trauma_center: true,
    has_icu: true,
    has_blood_bank: true,
    rating: 4.6,
    created_at: new Date().toISOString(),
  },
  {
    id: 4,
    name: 'Max Super Speciality Hospital, Saket',
    hospital_type: 'Private',
    address: '1, 2, Press Enclave Marg, Saket, New Delhi',
    city: 'New Delhi',
    state: 'Delhi',
    pincode: '110017',
    latitude: 28.5276,
    longitude: 77.2144,
    phone: '+91-11-26515050',
    emergency_helpline: '011-40554055',
    is_trauma_center: true,
    has_icu: true,
    has_blood_bank: true,
    rating: 4.8,
    created_at: new Date().toISOString(),
  },
  {
    id: 5,
    name: 'Indraprastha Apollo Hospitals',
    hospital_type: 'Private',
    address: 'Delhi-Mathura Road, Sarita Vihar, New Delhi',
    city: 'New Delhi',
    state: 'Delhi',
    pincode: '110076',
    latitude: 28.5414,
    longitude: 77.2831,
    phone: '+91-11-71791090',
    emergency_helpline: '1066',
    is_trauma_center: true,
    has_icu: true,
    has_blood_bank: true,
    rating: 4.8,
    created_at: new Date().toISOString(),
  },
  {
    id: 6,
    name: 'Fortis Escorts Heart Institute',
    hospital_type: 'Private',
    address: 'Okhla Road, Sukhdev Vihar, New Friends Colony, New Delhi',
    city: 'New Delhi',
    state: 'Delhi',
    pincode: '110025',
    latitude: 28.5603,
    longitude: 77.2755,
    phone: '+91-11-47135000',
    emergency_helpline: '105010',
    is_trauma_center: false,
    has_icu: true,
    has_blood_bank: true,
    rating: 4.7,
    created_at: new Date().toISOString(),
  },
  {
    id: 7,
    name: 'Nil Ratan Sircar (NRS) Medical College and Hospital',
    hospital_type: 'Government',
    address: '138, Acharya Jagadish Chandra Bose Road, Sealdah, Kolkata',
    city: 'Kolkata',
    state: 'West Bengal',
    pincode: '700014',
    latitude: 22.5638,
    longitude: 88.3704,
    phone: '+91-33-22860033',
    emergency_helpline: '102 / 033-22860033',
    is_trauma_center: true,
    has_icu: true,
    has_blood_bank: true,
    rating: 4.8,
    created_at: new Date().toISOString(),
  },
  {
    id: 8,
    name: 'IPGMER and SSKM Hospital',
    hospital_type: 'Government',
    address: '244, Acharya Jagadish Chandra Bose Road, Bhowanipore, Kolkata',
    city: 'Kolkata',
    state: 'West Bengal',
    pincode: '700020',
    latitude: 22.5394,
    longitude: 88.3427,
    phone: '+91-33-22231589',
    emergency_helpline: '102 / 033-22041100',
    is_trauma_center: true,
    has_icu: true,
    has_blood_bank: true,
    rating: 4.9,
    created_at: new Date().toISOString(),
  },
  {
    id: 9,
    name: 'Apollo Gleneagles Hospitals, Kolkata',
    hospital_type: 'Private',
    address: '58, Canal Circular Road, Kadapara, Phool Bagan, Kolkata',
    city: 'Kolkata',
    state: 'West Bengal',
    pincode: '700054',
    latitude: 22.5726,
    longitude: 88.4038,
    phone: '+91-33-23203040',
    emergency_helpline: '1066 / 033-23202122',
    is_trauma_center: true,
    has_icu: true,
    has_blood_bank: true,
    rating: 4.8,
    created_at: new Date().toISOString(),
  },
  {
    id: 10,
    name: 'AMRI Hospitals, Dhakuria',
    hospital_type: 'Private',
    address: 'P-4 & 5, CIT Scheme LXXII, Block A, Gariahat, Kolkata',
    city: 'Kolkata',
    state: 'West Bengal',
    pincode: '700029',
    latitude: 22.5085,
    longitude: 88.3662,
    phone: '+91-33-66800000',
    emergency_helpline: '033-66800001',
    is_trauma_center: true,
    has_icu: true,
    has_blood_bank: true,
    rating: 4.7,
    created_at: new Date().toISOString(),
  },
  {
    id: 11,
    name: 'King Edward Memorial (KEM) Hospital & GSMC',
    hospital_type: 'Government',
    address: 'Acharya Donde Marg, Parel, Mumbai',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400012',
    latitude: 19.0024,
    longitude: 72.8427,
    phone: '+91-22-24107000',
    emergency_helpline: '102 / 022-24107400',
    is_trauma_center: true,
    has_icu: true,
    has_blood_bank: true,
    rating: 4.8,
    created_at: new Date().toISOString(),
  },
  {
    id: 12,
    name: 'Lilavati Hospital & Research Centre',
    hospital_type: 'Private',
    address: 'A-791, Bandra Reclamation, Bandra West, Mumbai',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400050',
    latitude: 19.0515,
    longitude: 72.8295,
    phone: '+91-22-26751000',
    emergency_helpline: '022-26568000',
    is_trauma_center: true,
    has_icu: true,
    has_blood_bank: true,
    rating: 4.8,
    created_at: new Date().toISOString(),
  },
  {
    id: 13,
    name: 'Victoria Hospital (BMCRI)',
    hospital_type: 'Government',
    address: 'Fort Road, near City Market, Kalasipalya, Bengaluru',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560002',
    latitude: 12.9634,
    longitude: 77.5746,
    phone: '+91-80-26701150',
    emergency_helpline: '102 / 080-26701155',
    is_trauma_center: true,
    has_icu: true,
    has_blood_bank: true,
    rating: 4.7,
    created_at: new Date().toISOString(),
  },
  {
    id: 14,
    name: 'Manipal Hospital, Old Airport Road',
    hospital_type: 'Private',
    address: '98, HAL Old Airport Road, Kodihalli, Bengaluru',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560017',
    latitude: 12.9592,
    longitude: 77.6534,
    phone: '+91-80-25024444',
    emergency_helpline: '080-25023333',
    is_trauma_center: true,
    has_icu: true,
    has_blood_bank: true,
    rating: 4.9,
    created_at: new Date().toISOString(),
  },
];

const FALLBACK_AMBULANCES: any[] = [
  {
    id: 1,
    vehicle_number: 'DL-01-EA-1001',
    ambulance_type: 'Advanced Life Support (ALS)',
    hospital_id: 1,
    driver_name: 'Sunil Kumar',
    driver_phone: '+91-9811029384',
    current_status: 'AVAILABLE',
    current_lat: 28.6315,
    current_lng: 77.2167,
    speed_kmh: 0,
    fuel_level: 85,
    equipment_summary: 'Defibrillator, Ventilator, Oxygen Cylinders, Monitor, Suction Machine, Splints',
    updated_at: new Date().toISOString(),
  },
  {
    id: 2,
    vehicle_number: 'DL-01-EA-1002',
    ambulance_type: 'Advanced Life Support (ALS)',
    hospital_id: 1,
    driver_name: 'Ramesh Yadav',
    driver_phone: '+91-9871145290',
    current_status: 'ON_THE_WAY',
    current_lat: 28.5750,
    current_lng: 77.1850,
    speed_kmh: 52,
    fuel_level: 90,
    equipment_summary: 'Defibrillator, Ventilator, Trauma Extrication Kit',
    updated_at: new Date().toISOString(),
  },
  {
    id: 3,
    vehicle_number: 'DL-01-EA-1003',
    ambulance_type: 'Basic Life Support (BLS)',
    hospital_id: 2,
    driver_name: 'Vikram Negi',
    driver_phone: '+91-9910238491',
    current_status: 'AVAILABLE',
    current_lat: 28.5720,
    current_lng: 77.2250,
    speed_kmh: 0,
    fuel_level: 78,
    equipment_summary: 'Oxygen, Spine Board, Emergency First Aid Bag',
    updated_at: new Date().toISOString(),
  },
  {
    id: 4,
    vehicle_number: 'WB-02-EA-2001',
    ambulance_type: 'Advanced Life Support (ALS)',
    hospital_id: 7,
    driver_name: 'Sourav Chatterjee',
    driver_phone: '+91-9830112233',
    current_status: 'ON_THE_WAY',
    current_lat: 22.5675,
    current_lng: 88.3680,
    speed_kmh: 44,
    fuel_level: 91,
    equipment_summary: 'Defibrillator, Transport Ventilator, Trauma Splint Kit',
    updated_at: new Date().toISOString(),
  },
  {
    id: 5,
    vehicle_number: 'WB-02-EA-2002',
    ambulance_type: 'Advanced Life Support (ALS)',
    hospital_id: 8,
    driver_name: 'Subrata Sen',
    driver_phone: '+91-9830445566',
    current_status: 'AVAILABLE',
    current_lat: 22.5440,
    current_lng: 88.3510,
    speed_kmh: 0,
    fuel_level: 86,
    equipment_summary: 'Cardiac Monitor, Oxygen Manifold, Resuscitation Kit',
    updated_at: new Date().toISOString(),
  },
  {
    id: 6,
    vehicle_number: 'WB-02-EA-2003',
    ambulance_type: 'Basic Life Support (BLS)',
    hospital_id: 9,
    driver_name: 'Anirban Das',
    driver_phone: '+91-9831778899',
    current_status: 'AVAILABLE',
    current_lat: 22.5760,
    current_lng: 88.3960,
    speed_kmh: 0,
    fuel_level: 89,
    equipment_summary: 'Stretcher, Oxygen, AED, First Aid',
    updated_at: new Date().toISOString(),
  },
  {
    id: 7,
    vehicle_number: 'MH-01-EA-3001',
    ambulance_type: 'Advanced Life Support (ALS)',
    hospital_id: 11,
    driver_name: 'Ganesh Patil',
    driver_phone: '+91-9820112233',
    current_status: 'ON_THE_WAY',
    current_lat: 19.0120,
    current_lng: 72.8480,
    speed_kmh: 48,
    fuel_level: 88,
    equipment_summary: 'Defibrillator, Ventilator, Emergency Trauma Bag',
    updated_at: new Date().toISOString(),
  },
  {
    id: 8,
    vehicle_number: 'MH-01-EA-3002',
    ambulance_type: 'Basic Life Support (BLS)',
    hospital_id: 12,
    driver_name: 'Rohan Sawant',
    driver_phone: '+91-9820445566',
    current_status: 'AVAILABLE',
    current_lat: 19.0480,
    current_lng: 72.8310,
    speed_kmh: 0,
    fuel_level: 84,
    equipment_summary: 'Oxygen, Spine Board, BLS Trauma Bag',
    updated_at: new Date().toISOString(),
  },
  {
    id: 9,
    vehicle_number: 'KA-01-EA-4001',
    ambulance_type: 'Advanced Life Support (ALS)',
    hospital_id: 13,
    driver_name: 'Manjunath Gowda',
    driver_phone: '+91-9845112233',
    current_status: 'ON_THE_WAY',
    current_lat: 12.9680,
    current_lng: 77.5840,
    speed_kmh: 45,
    fuel_level: 90,
    equipment_summary: 'Defibrillator, Ventilator, Cardiac Monitoring Kit',
    updated_at: new Date().toISOString(),
  },
  {
    id: 10,
    vehicle_number: 'KA-01-EA-4002',
    ambulance_type: 'Basic Life Support (BLS)',
    hospital_id: 14,
    driver_name: 'Prakash Shetty',
    driver_phone: '+91-9845445566',
    current_status: 'AVAILABLE',
    current_lat: 12.9560,
    current_lng: 77.6420,
    speed_kmh: 0,
    fuel_level: 87,
    equipment_summary: 'Oxygen Cylinders, Stretcher, AED',
    updated_at: new Date().toISOString(),
  },
];

const FALLBACK_BEDS: any[] = [
  { id: 1, hospital_id: 1, bed_category: 'GENERAL', total_beds: 50, occupied_beds: 42, reserved_beds: 3, available_beds: 5, last_updated: new Date().toISOString() },
  { id: 2, hospital_id: 1, bed_category: 'EMERGENCY', total_beds: 25, occupied_beds: 18, reserved_beds: 3, available_beds: 4, last_updated: new Date().toISOString() },
  { id: 3, hospital_id: 1, bed_category: 'ICU', total_beds: 20, occupied_beds: 15, reserved_beds: 2, available_beds: 3, last_updated: new Date().toISOString() },
  { id: 4, hospital_id: 1, bed_category: 'TRAUMA', total_beds: 15, occupied_beds: 11, reserved_beds: 2, available_beds: 2, last_updated: new Date().toISOString() },
  { id: 5, hospital_id: 2, bed_category: 'EMERGENCY', total_beds: 30, occupied_beds: 24, reserved_beds: 2, available_beds: 4, last_updated: new Date().toISOString() },
  { id: 6, hospital_id: 2, bed_category: 'ICU', total_beds: 20, occupied_beds: 16, reserved_beds: 1, available_beds: 3, last_updated: new Date().toISOString() },
  { id: 7, hospital_id: 7, bed_category: 'EMERGENCY', total_beds: 28, occupied_beds: 20, reserved_beds: 2, available_beds: 6, last_updated: new Date().toISOString() },
  { id: 8, hospital_id: 7, bed_category: 'ICU', total_beds: 22, occupied_beds: 16, reserved_beds: 2, available_beds: 4, last_updated: new Date().toISOString() },
  { id: 9, hospital_id: 8, bed_category: 'TRAUMA', total_beds: 18, occupied_beds: 12, reserved_beds: 2, available_beds: 4, last_updated: new Date().toISOString() },
  { id: 10, hospital_id: 11, bed_category: 'EMERGENCY', total_beds: 30, occupied_beds: 22, reserved_beds: 3, available_beds: 5, last_updated: new Date().toISOString() },
  { id: 11, hospital_id: 13, bed_category: 'ICU', total_beds: 20, occupied_beds: 14, reserved_beds: 2, available_beds: 4, last_updated: new Date().toISOString() },
];

const FALLBACK_DOCTORS: any[] = [
  { id: 1, hospital_id: 1, name: 'Dr. Rajiv Sharma', registration_number: 'MCI-48921', specialization: 'Emergency Physician', experience_years: 12, phone: '+91-9811200001', is_on_duty: true, current_status: 'AVAILABLE' },
  { id: 2, hospital_id: 1, name: 'Dr. Priya Nair', registration_number: 'MCI-52109', specialization: 'Trauma Specialist & Orthopedic Surgeon', experience_years: 10, phone: '+91-9811200002', is_on_duty: true, current_status: 'AVAILABLE' },
  { id: 3, hospital_id: 6, name: 'Dr. Vikramaditya Sen', registration_number: 'MCI-39102', specialization: 'Interventional Cardiologist', experience_years: 16, phone: '+91-9811200003', is_on_duty: true, current_status: 'AVAILABLE' },
  { id: 4, hospital_id: 7, name: 'Dr. Ananya Mukherjee', registration_number: 'MCI-61029', specialization: 'Neurosurgeon', experience_years: 9, phone: '+91-9811200004', is_on_duty: true, current_status: 'AVAILABLE' },
  { id: 5, hospital_id: 7, name: 'Dr. Subhashis Chatterjee', registration_number: 'MCI-71001', specialization: 'Trauma Specialist & Emergency Chief', experience_years: 15, phone: '+91-9830100001', is_on_duty: true, current_status: 'AVAILABLE' },
  { id: 6, hospital_id: 11, name: 'Dr. Snehal Deshmukh', registration_number: 'MCI-72001', specialization: 'Emergency Physician', experience_years: 11, phone: '+91-9820100001', is_on_duty: true, current_status: 'AVAILABLE' },
  { id: 7, hospital_id: 13, name: 'Dr. Karthik Gowda', registration_number: 'MCI-73001', specialization: 'Critical Care Anesthesiologist', experience_years: 13, phone: '+91-9845100001', is_on_duty: true, current_status: 'AVAILABLE' },
];

const FALLBACK_BLOOD_BANKS: any[] = [
  {
    id: 1,
    hospital_id: 1,
    name: 'AIIMS Central Blood Transfusion Center',
    address: 'Ansari Nagar, New Delhi',
    contact_phone: '+91-11-26588500',
    latitude: 28.5672,
    longitude: 77.2100,
    is_active: true,
    government_license_no: 'DL-BB-2024-1042',
    inventory: [
      { id: 1, blood_group: 'A+', units_available: 24, last_updated: new Date().toISOString() },
      { id: 2, blood_group: 'A-', units_available: 8, last_updated: new Date().toISOString() },
      { id: 3, blood_group: 'B+', units_available: 32, last_updated: new Date().toISOString() },
      { id: 4, blood_group: 'B-', units_available: 6, last_updated: new Date().toISOString() },
      { id: 5, blood_group: 'AB+', units_available: 14, last_updated: new Date().toISOString() },
      { id: 6, blood_group: 'AB-', units_available: 4, last_updated: new Date().toISOString() },
      { id: 7, blood_group: 'O+', units_available: 40, last_updated: new Date().toISOString() },
      { id: 8, blood_group: 'O-', units_available: 11, last_updated: new Date().toISOString() },
    ],
  },
  {
    id: 2,
    hospital_id: 7,
    name: 'NRS Medical College Regional Blood Bank',
    address: '138, AJC Bose Road, Sealdah, Kolkata',
    contact_phone: '+91-33-22860033',
    latitude: 22.5638,
    longitude: 88.3704,
    is_active: true,
    government_license_no: 'WB-BB-2024-7042',
    inventory: [
      { id: 9, blood_group: 'A+', units_available: 22, last_updated: new Date().toISOString() },
      { id: 10, blood_group: 'B+', units_available: 29, last_updated: new Date().toISOString() },
      { id: 11, blood_group: 'O+', units_available: 36, last_updated: new Date().toISOString() },
      { id: 12, blood_group: 'O-', units_available: 9, last_updated: new Date().toISOString() },
    ],
  },
  {
    id: 3,
    hospital_id: 11,
    name: 'KEM Hospital Blood Bank, Parel',
    address: 'Acharya Donde Marg, Parel, Mumbai',
    contact_phone: '+91-22-24107000',
    latitude: 19.0024,
    longitude: 72.8427,
    is_active: true,
    government_license_no: 'MH-BB-2024-1142',
    inventory: [
      { id: 13, blood_group: 'A+', units_available: 19, last_updated: new Date().toISOString() },
      { id: 14, blood_group: 'O+', units_available: 31, last_updated: new Date().toISOString() },
      { id: 15, blood_group: 'B+', units_available: 26, last_updated: new Date().toISOString() },
      { id: 16, blood_group: 'AB-', units_available: 5, last_updated: new Date().toISOString() },
    ],
  },
];

const FALLBACK_TRAFFIC_ALERTS: any[] = [
  {
    id: 1,
    emergency_id: 1,
    ambulance_id: 2,
    destination_hospital_id: 1,
    origin_address: 'Ring Road Moti Bagh Flyover',
    destination_address: 'AIIMS Apex Trauma Center',
    current_lat: 28.5750,
    current_lng: 77.1850,
    suggested_corridor_route: 'Ring Road Arterial -> Africa Avenue Crossing -> AIIMS Trauma Center Bay',
    signal_clearance_status: 'GREEN_CORRIDOR_ACTIVE',
    traffic_officer_notes: 'Green corridor active. Traffic signals set to green along arterial stretch.',
    acknowledged_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
  },
];

const FALLBACK_NOTIFICATIONS: any[] = [
  {
    id: 1,
    hospital_id: 1,
    emergency_id: 1,
    ambulance_id: 2,
    notification_type: 'INCOMING_CRITICAL_PATIENT',
    title: 'CRITICAL PRE-ALERT: Multiple Vehicle Collision (SOS-2026-9182)',
    message: 'Ambulance inbound with 3 trauma victims. ETA ~8 mins. Prepare Resuscitation Bays 1-3.',
    eta_minutes: 8,
    patient_condition: 'Polytrauma with thoracic blunt trauma and suspected pelvic fractures',
    required_departments: 'Emergency, Level-1 Trauma Team, Blood Bank (O- / A+), General Surgery',
    acknowledged_by_doctor: 'Dr. Rajiv Sharma',
    preparation_status: 'BED_PREPARATION',
    created_at: new Date().toISOString(),
  },
  {
    id: 2,
    hospital_id: 7,
    emergency_id: 2,
    ambulance_id: 4,
    notification_type: 'INCOMING_CRITICAL_PATIENT',
    title: 'CRITICAL PRE-ALERT: Road Emergency Corridor (Sealdah Flyover)',
    message: 'Ambulance WB-02-EA-2001 inbound with critical trauma victim. ETA ~6 mins.',
    eta_minutes: 6,
    patient_condition: 'Head injury and acute respiratory distress, cervical stabilization active',
    required_departments: 'Emergency Bay, Neurosurgery, Trauma Team',
    acknowledged_by_doctor: 'Dr. Subhashis Chatterjee',
    preparation_status: 'DOCTOR_ACKNOWLEDGED',
    created_at: new Date().toISOString(),
  },
];

const FALLBACK_EMERGENCIES: any[] = [
  {
    id: 1,
    emergency_code: 'SOS-2026-9182',
    caller_name: 'Rajesh Mehra (Eyewitness)',
    caller_phone: '+91-9811882233',
    accident_type: 'Multiple Vehicle Collision',
    severity: 'CRITICAL',
    injured_count: 3,
    description: 'Two cars collided head-on at Ring Road Moti Bagh Flyover.',
    latitude: 28.5830,
    longitude: 77.1720,
    address: 'Ring Road Moti Bagh Flyover, New Delhi',
    status: 'DISPATCHED',
    assigned_ambulance_id: 2,
    assigned_hospital_id: 1,
    ai_triage_score: 97.5,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

const FALLBACK_PATIENT_RECORDS: any[] = [
  {
    id: 1,
    emergency_id: 1,
    hospital_id: 1,
    patient_name: 'Unknown Male (Approx 35 yrs)',
    age: 35,
    gender: 'Male',
    blood_group: 'O+',
    reported_injuries: 'Flail chest, open femoral fracture left leg, scalp laceration 8cm',
    vitals_summary: 'BP: 90/60, HR: 128 bpm, SpO2: 89% (on room air)',
    initial_treatment_notes: 'High-flow oxygen via mask, IV 18G secured, cervical collar placed.',
    attending_doctor_name: 'Dr. Rajiv Sharma',
    status: 'UNDER_TREATMENT',
    created_at: new Date().toISOString(),
  },
];

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  if (!API_BASE_URL) {
    return handleStandaloneFallback<T>(endpoint, options);
  }

  const token = localStorage.getItem('jeevansetu_token');
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const isJson = response.headers.get('content-type')?.includes('application/json');
    if (response.ok) {
      return await response.json();
    }

    // Propagate explicit API errors returned by the live FastAPI server (400, 401, 403, 404, 422)
    if (isJson && response.status >= 400 && response.status < 500) {
      const errBody = await response.json().catch(() => ({}));
      const msg = typeof errBody.detail === 'string' ? errBody.detail : `Request failed with status ${response.status}`;
      throw new Error(msg);
    }
  } catch (err: any) {
    // Re-throw explicit API validation/auth errors rather than falling back to demo data
    if (err instanceof Error && err.name !== 'AbortError' && err.name !== 'TypeError' && !err.message.includes('Failed to fetch')) {
      throw err;
    }
    console.info(`[JEEVANSETU AI] Offline/standalone mode active for: ${endpoint}`);
  }

  return handleStandaloneFallback<T>(endpoint, options);
}

function getQueryParam(endpoint: string, key: string): string | null {
  const idx = endpoint.indexOf('?');
  if (idx === -1) return null;
  const params = new URLSearchParams(endpoint.slice(idx + 1));
  return params.get(key);
}

function resolveDemoUserFromEmail(email: string) {
  const lower = (email || '').toLowerCase();
  if (lower.includes('operator') || lower.includes('driver')) {
    return { id: 2, email, full_name: 'Sunil Kumar (Ambulance Lead Dispatcher)', role: 'AMBULANCE_OPERATOR', ambulance_id: 1 };
  }
  if (lower.includes('hospital')) {
    return { id: 3, email, full_name: 'Emergency Control Administration', role: 'HOSPITAL_ADMIN', hospital_id: 1 };
  }
  if (lower.includes('doctor') || lower.includes('dr.')) {
    return { id: 4, email, full_name: 'Dr. Rajiv Sharma (Senior ER Physician)', role: 'DOCTOR', hospital_id: 1 };
  }
  if (lower.includes('nurse')) {
    return { id: 5, email, full_name: 'Sister Anita Mary (Triage Head Nurse)', role: 'NURSE', hospital_id: 1 };
  }
  if (lower.includes('blood')) {
    return { id: 6, email, full_name: 'Blood Directorate Command', role: 'BLOOD_BANK_ADMIN', hospital_id: 1 };
  }
  if (lower.includes('traffic')) {
    return { id: 7, email, full_name: 'Inspector R.K. Meena (Traffic Control Command)', role: 'TRAFFIC_POLICE' };
  }
  if (lower.includes('citizen') || lower.includes('public')) {
    return { id: 8, email, full_name: 'Vivek Sharma (Registered Citizen)', role: 'PUBLIC' };
  }
  return { id: 1, email: email || 'admin@jeevansetu.gov.in', full_name: 'Super Administrator (National Emergency Directorate)', role: 'SUPER_ADMIN' };
}

function handleStandaloneFallback<T>(endpoint: string, options: RequestInit): T {
  const method = (options.method || 'GET').toUpperCase();
  const path = endpoint.split('?')[0];

  // 1. Auth endpoints
  if (path === '/auth/login') {
    const body = options.body ? JSON.parse(options.body as string) : {};
    const user = {
      ...resolveDemoUserFromEmail(body.email),
      phone_number: '+91-9876543210',
      is_active: true,
      created_at: new Date().toISOString(),
    };
    localStorage.setItem('jeevansetu_demo_email', user.email);
    return {
      access_token: 'demo-jwt-token-jeevansetu-2026',
      token_type: 'bearer',
      user,
    } as unknown as T;
  }

  if (path === '/auth/register') {
    const body = options.body ? JSON.parse(options.body as string) : {};
    return {
      id: Math.floor(Math.random() * 1000) + 10,
      email: body.email,
      full_name: body.full_name,
      role: body.role || 'PUBLIC',
      phone_number: body.phone_number || '+91-9876543210',
      is_active: true,
      created_at: new Date().toISOString(),
    } as unknown as T;
  }

  if (path === '/auth/me') {
    const savedEmail = localStorage.getItem('jeevansetu_demo_email') || 'admin@jeevansetu.gov.in';
    return {
      ...resolveDemoUserFromEmail(savedEmail),
      phone_number: '+91-9876543210',
      is_active: true,
      created_at: new Date().toISOString(),
    } as unknown as T;
  }

  // 2. Hospitals
  if (path.startsWith('/hospitals')) {
    if (path.includes('/notifications/') && path.endsWith('/prep') && method === 'PATCH') {
      const match = path.match(/\/notifications\/(\d+)\/prep/);
      const notifId = match ? Number(match[1]) : 1;
      const body = options.body ? JSON.parse(options.body as string) : {};
      const target = FALLBACK_NOTIFICATIONS.find((n) => n.id === notifId);
      if (target) {
        if (body.preparation_status) target.preparation_status = body.preparation_status;
        if (body.acknowledged_by_doctor) target.acknowledged_by_doctor = body.acknowledged_by_doctor;
        return target as unknown as T;
      }
      return FALLBACK_NOTIFICATIONS[0] as unknown as T;
    }

    if (path.includes('/notifications')) {
      const matchH = path.match(/\/hospitals\/(\d+)\/notifications/);
      const hId = matchH ? Number(matchH[1]) : 1;
      const filtered = FALLBACK_NOTIFICATIONS.filter((n) => n.hospital_id === hId);
      return (filtered.length > 0 ? filtered : [FALLBACK_NOTIFICATIONS[0]]) as unknown as T;
    }

    const matchId = path.match(/\/hospitals\/(\d+)/);
    if (matchId) {
      const h = FALLBACK_HOSPITALS.find((x) => x.id === Number(matchId[1])) || FALLBACK_HOSPITALS[0];
      return h as unknown as T;
    }

    const latStr = getQueryParam(endpoint, 'lat');
    const lngStr = getQueryParam(endpoint, 'lng');
    const traumaOnly = getQueryParam(endpoint, 'trauma_only') === 'true';
    const hasIcu = getQueryParam(endpoint, 'has_icu') === 'true';
    const search = getQueryParam(endpoint, 'search')?.toLowerCase();

    let list = [...FALLBACK_HOSPITALS];
    if (traumaOnly) list = list.filter((h) => h.is_trauma_center);
    if (hasIcu) list = list.filter((h) => h.has_icu);
    if (search) {
      list = list.filter((h) => h.name.toLowerCase().includes(search) || h.address.toLowerCase().includes(search) || h.city.toLowerCase().includes(search));
    }
    if (latStr && lngStr) {
      const lat = parseFloat(latStr);
      const lng = parseFloat(lngStr);
      list = list
        .map((h) => ({ ...h, distance_km: calculateDistance(lat, lng, h.latitude, h.longitude) }))
        .sort((a, b) => a.distance_km - b.distance_km);
    }
    return list as unknown as T;
  }

  // 3. Ambulances
  if (path.startsWith('/ambulances')) {
    if (path === '/ambulances/fleet-summary') {
      const avail = FALLBACK_AMBULANCES.filter((a) => a.current_status === 'AVAILABLE').length;
      const total = FALLBACK_AMBULANCES.length;
      return {
        total_ambulances: total,
        available_ambulances: avail,
        active_dispatched: total - avail,
        transporting_to_hospital: FALLBACK_AMBULANCES.filter((a) => a.current_status === 'ON_THE_WAY_TO_HOSPITAL').length,
        fleet_utilization_pct: Math.round(((total - avail) / Math.max(1, total)) * 1000) / 10,
      } as unknown as T;
    }

    const simMatch = path.match(/\/ambulances\/(\d+)\/simulate-route/);
    if (simMatch && method === 'POST') {
      const ambId = Number(simMatch[1]);
      const amb = FALLBACK_AMBULANCES.find((x) => x.id === ambId);
      if (amb) {
        amb.current_status = 'ON_THE_WAY';
        amb.speed_kmh = 48;
      }
      return { status: 'Client-side GPS simulation active' } as unknown as T;
    }

    const statusMatch = path.match(/\/ambulances\/(\d+)\/status/);
    if (statusMatch && method === 'PATCH') {
      const ambId = Number(statusMatch[1]);
      const body = options.body ? JSON.parse(options.body as string) : {};
      const amb = FALLBACK_AMBULANCES.find((x) => x.id === ambId);
      if (amb && body.current_status) {
        amb.current_status = body.current_status;
        amb.updated_at = new Date().toISOString();
      }
      return (amb || FALLBACK_AMBULANCES[0]) as unknown as T;
    }

    const locMatch = path.match(/\/ambulances\/(\d+)\/location/);
    if (locMatch && method === 'PATCH') {
      const ambId = Number(locMatch[1]);
      const body = options.body ? JSON.parse(options.body as string) : {};
      const amb = FALLBACK_AMBULANCES.find((x) => x.id === ambId);
      if (amb) {
        amb.current_lat = body.latitude;
        amb.current_lng = body.longitude;
        amb.speed_kmh = body.speed ?? amb.speed_kmh;
        amb.updated_at = new Date().toISOString();
      }
      return (amb || FALLBACK_AMBULANCES[0]) as unknown as T;
    }

    const matchId = path.match(/\/ambulances\/(\d+)/);
    if (matchId) {
      return (FALLBACK_AMBULANCES.find((x) => x.id === Number(matchId[1])) || FALLBACK_AMBULANCES[0]) as unknown as T;
    }

    const latStr = getQueryParam(endpoint, 'lat');
    const lngStr = getQueryParam(endpoint, 'lng');
    const statusFilter = getQueryParam(endpoint, 'status');
    let list = [...FALLBACK_AMBULANCES];
    if (statusFilter) list = list.filter((a) => a.current_status === statusFilter);
    if (latStr && lngStr) {
      const lat = parseFloat(latStr);
      const lng = parseFloat(lngStr);
      list = list
        .map((a) => ({ ...a, distance_km: calculateDistance(lat, lng, a.current_lat, a.current_lng) }))
        .sort((a, b) => a.distance_km - b.distance_km);
    }
    return list as unknown as T;
  }

  // 4. Beds
  if (path.startsWith('/beds')) {
    if (path === '/beds/summary') {
      const total = FALLBACK_BEDS.reduce((s, b) => s + b.total_beds, 0);
      const available = FALLBACK_BEDS.reduce((s, b) => s + b.available_beds, 0);
      const occupied = FALLBACK_BEDS.reduce((s, b) => s + b.occupied_beds, 0);
      const reserved = FALLBACK_BEDS.reduce((s, b) => s + b.reserved_beds, 0);
      return {
        total_beds: total,
        available_beds: available,
        occupied_beds: occupied,
        reserved_beds: reserved,
        occupancy_rate_pct: Math.round((occupied / Math.max(1, total)) * 1000) / 10,
      } as unknown as T;
    }
    const bedPatch = path.match(/\/beds\/(\d+)/);
    if (bedPatch && method === 'PATCH') {
      const bed = FALLBACK_BEDS.find((b) => b.id === Number(bedPatch[1]));
      const body = options.body ? JSON.parse(options.body as string) : {};
      if (bed) {
        if (body.occupied_beds !== undefined) bed.occupied_beds = Math.max(0, body.occupied_beds);
        if (body.reserved_beds !== undefined) bed.reserved_beds = Math.max(0, body.reserved_beds);
        bed.available_beds = Math.max(0, bed.total_beds - bed.occupied_beds - bed.reserved_beds);
        bed.last_updated = new Date().toISOString();
      }
      return (bed || FALLBACK_BEDS[0]) as unknown as T;
    }
    const hFilter = getQueryParam(endpoint, 'hospital_id');
    const cFilter = getQueryParam(endpoint, 'category');
    let list = [...FALLBACK_BEDS];
    if (hFilter) list = list.filter((b) => b.hospital_id === Number(hFilter));
    if (cFilter) list = list.filter((b) => b.bed_category === cFilter);
    return list as unknown as T;
  }

  // 5. Blood
  if (path.startsWith('/blood')) {
    if (path.includes('/inventory-summary')) {
      return {
        total_units_available: 249,
        critical_rare_units: 35,
        blood_groups: {
          'A+': 65, 'A-': 16, 'B+': 87, 'B-': 14,
          'AB+': 28, 'AB-': 9, 'O+': 107, 'O-': 27
        },
      } as unknown as T;
    }
    const grp = getQueryParam(endpoint, 'blood_group');
    if (grp) {
      return FALLBACK_BLOOD_BANKS.filter((b) =>
        b.inventory?.some((i: any) => i.blood_group.toUpperCase() === grp.toUpperCase() && i.units_available > 0)
      ) as unknown as T;
    }
    return FALLBACK_BLOOD_BANKS as unknown as T;
  }

  // 6. Doctors
  if (path.startsWith('/doctors')) {
    const docPatch = path.match(/\/doctors\/(\d+)\/status/);
    if (docPatch && method === 'PATCH') {
      const doc = FALLBACK_DOCTORS.find((d) => d.id === Number(docPatch[1]));
      const body = options.body ? JSON.parse(options.body as string) : {};
      if (doc) {
        if (body.is_on_duty !== undefined) doc.is_on_duty = body.is_on_duty;
        if (body.current_status) doc.current_status = body.current_status;
      }
      return (doc || FALLBACK_DOCTORS[0]) as unknown as T;
    }
    const hFilter = getQueryParam(endpoint, 'hospital_id');
    const specFilter = getQueryParam(endpoint, 'specialization')?.toLowerCase();
    const availOnly = getQueryParam(endpoint, 'available_only') === 'true';
    let list = [...FALLBACK_DOCTORS];
    if (hFilter) list = list.filter((d) => d.hospital_id === Number(hFilter));
    if (specFilter) list = list.filter((d) => d.specialization.toLowerCase().includes(specFilter));
    if (availOnly) list = list.filter((d) => d.is_on_duty && d.current_status === 'AVAILABLE');
    return list as unknown as T;
  }

  // 7. Traffic
  if (path.startsWith('/traffic')) {
    const clearPatch = path.match(/\/traffic\/alerts\/(\d+)\/clearance/);
    if (clearPatch && method === 'PATCH') {
      const al = FALLBACK_TRAFFIC_ALERTS.find((a) => a.id === Number(clearPatch[1]));
      const body = options.body ? JSON.parse(options.body as string) : {};
      if (al) {
        al.signal_clearance_status = body.signal_clearance_status || al.signal_clearance_status;
        if (body.traffic_officer_notes) al.traffic_officer_notes = body.traffic_officer_notes;
        al.acknowledged_at = new Date().toISOString();
      }
      return (al || FALLBACK_TRAFFIC_ALERTS[0]) as unknown as T;
    }
    return FALLBACK_TRAFFIC_ALERTS as unknown as T;
  }

  // 8. Analytics
  if (path.startsWith('/analytics')) {
    if (path.includes('/summary')) {
      return {
        total_emergency_cases: FALLBACK_EMERGENCIES.length + 141,
        critical_cases_pct: 42.5,
        active_dispatches: FALLBACK_AMBULANCES.filter((a) => a.current_status !== 'AVAILABLE').length,
        participating_hospitals: FALLBACK_HOSPITALS.length,
        system_wide_available_beds: FALLBACK_BEDS.reduce((s, b) => s + b.available_beds, 0),
        avg_system_response_minutes: 7.4,
        golden_hour_survival_rate_pct: 94.6,
      } as unknown as T;
    }
    if (path.includes('/hourly-distribution')) {
      return [
        { hour: '00:00 - 03:00', accidents: 18, predicted_risk: 'Medium' },
        { hour: '03:00 - 06:00', accidents: 12, predicted_risk: 'Low' },
        { hour: '06:00 - 09:00', accidents: 46, predicted_risk: 'High' },
        { hour: '09:00 - 12:00', accidents: 62, predicted_risk: 'High' },
        { hour: '12:00 - 15:00', accidents: 38, predicted_risk: 'Medium' },
        { hour: '15:00 - 18:00', accidents: 54, predicted_risk: 'High' },
        { hour: '18:00 - 21:00', accidents: 98, predicted_risk: 'Critical (Peak)' },
        { hour: '21:00 - 24:00', accidents: 72, predicted_risk: 'High' },
      ] as unknown as T;
    }
    if (path.includes('/category-breakdown')) {
      return [
        { name: 'Road Accident', value: 58 },
        { name: 'Bike Accident', value: 34 },
        { name: 'Multi-Vehicle Collision', value: 22 },
        { name: 'Cardiac Emergency', value: 16 },
        { name: 'Fire & Industrial', value: 12 },
      ] as unknown as T;
    }
    if (path.includes('/hotspots')) {
      return [
        { id: 1, area_name: 'Ring Road - Moti Bagh to AIIMS Stretch', city: 'New Delhi', latitude: 28.5780, longitude: 77.1950, accident_count: 142, severity_score: 8.8, peak_hour: '18:00 - 21:00', avg_response_min: 6.8 },
        { id: 2, area_name: 'EM Bypass - Science City Corridor', city: 'Kolkata', latitude: 22.5400, longitude: 88.3960, accident_count: 128, severity_score: 8.5, peak_hour: '18:30 - 21:30', avg_response_min: 7.1 },
        { id: 3, area_name: 'Western Express Highway - Bandra Kurla', city: 'Mumbai', latitude: 19.0600, longitude: 72.8520, accident_count: 164, severity_score: 9.0, peak_hour: '19:00 - 22:00', avg_response_min: 7.5 },
        { id: 4, area_name: 'Outer Ring Road - Silk Board Junction', city: 'Bengaluru', latitude: 12.9177, longitude: 77.6238, accident_count: 152, severity_score: 8.7, peak_hour: '17:30 - 21:00', avg_response_min: 8.2 },
      ] as unknown as T;
    }
  }

  // 9. Emergency Creation & Lookup
  if (path.startsWith('/emergencies')) {
    if (path === '/emergencies/recommend-nearby-hospital') {
      const lat = parseFloat(getQueryParam(endpoint, 'lat') || '22.5638');
      const lng = parseFloat(getQueryParam(endpoint, 'lng') || '88.3704');
      const sorted = [...FALLBACK_HOSPITALS]
        .map((h) => ({ ...h, distance_km: calculateDistance(lat, lng, h.latitude, h.longitude) }))
        .sort((a, b) => a.distance_km - b.distance_km);
      return { hospital: sorted[0], distance_km: sorted[0].distance_km } as unknown as T;
    }

    const dispMatch = path.match(/\/emergencies\/(\d+)\/dispatch/);
    if (dispMatch && method === 'POST') {
      const emId = Number(dispMatch[1]);
      const body = options.body ? JSON.parse(options.body as string) : {};
      const em = FALLBACK_EMERGENCIES.find((x) => x.id === emId);
      if (em) {
        em.assigned_ambulance_id = body.ambulance_id;
        em.assigned_hospital_id = body.hospital_id;
        em.status = 'DISPATCHED';
        em.updated_at = new Date().toISOString();
      }
      return (em || FALLBACK_EMERGENCIES[0]) as unknown as T;
    }

    if (method === 'POST') {
      const body = options.body ? JSON.parse(options.body as string) : {};
      const newEm = {
        id: Math.floor(Math.random() * 9000) + 1000,
        emergency_code: `SOS-2026-${Math.floor(Math.random() * 9000) + 1000}`,
        caller_name: body.caller_name || 'Anonymous Citizen',
        caller_phone: body.caller_phone || '+91-9876543210',
        accident_type: body.accident_type || 'Road Accident',
        severity: body.severity || 'CRITICAL',
        injured_count: body.injured_count || 1,
        description: body.description || 'Emergency incident logged via JEEVANSETU Gateway',
        latitude: body.latitude,
        longitude: body.longitude,
        address: body.address || 'Reported Incident Area',
        status: 'PENDING',
        assigned_ambulance_id: null,
        assigned_hospital_id: null,
        ai_triage_score: 95.0,
        ai_recommendation: 'Awaiting authorized ambulance dispatch. Nearest trauma center identified.',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      FALLBACK_EMERGENCIES.unshift(newEm);
      return newEm as unknown as T;
    }

    if (path.includes('/code/')) {
      const code = path.split('/code/')[1];
      const match = FALLBACK_EMERGENCIES.find((x) => x.emergency_code === code);
      if (match) return match as unknown as T;
      return FALLBACK_EMERGENCIES[0] as unknown as T;
    }

    return FALLBACK_EMERGENCIES as unknown as T;
  }

  // 10. AI Voice Triage
  if (path.includes('/ai/voice-triage')) {
    const body = options.body ? JSON.parse(options.body as string) : {};
    return {
      accident_type: 'Road Accident',
      severity: 'CRITICAL',
      injured_count: 2,
      recommended_departments: ['Emergency', 'Trauma Bay', 'ICU', 'Blood Bank'],
      criticality_score: 92.5,
      immediate_first_aid: [
        'Secure the accident scene from approaching traffic.',
        'Do not remove victim helmet if suspecting spinal or neck injury.',
        'Apply firm direct pressure with clean cloth on bleeding wounds.',
      ],
      parsed_entities: { detected_language: body.language || 'hi', confidence: 0.94 },
      gemini_summary: 'Reported high-urgency trauma incident. Standby ALS unit alerted.',
    } as unknown as T;
  }

  // 11. Patient Records
  if (path.startsWith('/patient-records')) {
    if (method === 'POST') {
      const body = options.body ? JSON.parse(options.body as string) : {};
      const created = {
        id: FALLBACK_PATIENT_RECORDS.length + 1,
        emergency_id: body.emergency_id || 1,
        hospital_id: body.hospital_id || 1,
        patient_name: body.patient_name || 'Unidentified Trauma Patient',
        age: body.age || null,
        gender: body.gender || null,
        blood_group: body.blood_group || null,
        reported_injuries: body.reported_injuries || 'Emergency trauma report',
        vitals_summary: body.vitals_summary || 'BP: 120/80, HR: 90 bpm',
        initial_treatment_notes: body.initial_treatment_notes || '',
        attending_doctor_name: body.attending_doctor_name || 'ER Physician',
        status: body.status || 'UNDER_TREATMENT',
        created_at: new Date().toISOString(),
      };
      FALLBACK_PATIENT_RECORDS.unshift(created);
      return created as unknown as T;
    }
    return FALLBACK_PATIENT_RECORDS as unknown as T;
  }

  return {} as unknown as T;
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
  recommendNearbyHospital: (lat: number, lng: number) =>
    request<any>(`/emergencies/recommend-nearby-hospital?lat=${lat}&lng=${lng}`),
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
  getAmbulances: (params?: { lat?: number; lng?: number; status?: string; hospital_id?: number }) => {
    const q = new URLSearchParams();
    if (params?.lat !== undefined) q.append('lat', params.lat.toString());
    if (params?.lng !== undefined) q.append('lng', params.lng.toString());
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
  simulateAmbulanceRoute: (
    id: number,
    target_lat: number,
    target_lng: number,
    start_lat?: number,
    start_lng?: number
  ) => {
    const q = new URLSearchParams({
      target_lat: target_lat.toString(),
      target_lng: target_lng.toString(),
    });
    if (start_lat !== undefined && start_lng !== undefined) {
      q.append('start_lat', start_lat.toString());
      q.append('start_lng', start_lng.toString());
    }
    return request<any>(`/ambulances/${id}/simulate-route?${q.toString()}`, { method: 'POST' });
  },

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
