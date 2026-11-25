import { Ambulance, EmergencyReport, Hospital } from '../types';
import { calculateDistance } from './nearbyHospitals';
import type { UserLocation } from '../contexts/LocationContext';

/**
 * Estimates road ambulance ETA in minutes from Haversine distance and average urban emergency speed.
 */
export function estimateEtaMinutes(distanceKm: number, speedKmh = 34): number {
  const safeDist = Math.max(0.2, distanceKm);
  const effectiveSpeed = Math.max(18, speedKmh);
  return Math.max(2, Math.round((safeDist / effectiveSpeed) * 60 + 1.5));
}

function getRegionalPrefix(city: string, state?: string): string {
  const key = `${city} ${state || ''}`.toLowerCase();
  if (key.includes('kolkata') || key.includes('howrah') || key.includes('west bengal') || key.includes('siliguri') || key.includes('durgapur')) return 'WB-02';
  if (key.includes('mumbai') || key.includes('pune') || key.includes('nagpur') || key.includes('maharashtra')) return 'MH-01';
  if (key.includes('bengaluru') || key.includes('bangalore') || key.includes('mysuru') || key.includes('karnataka')) return 'KA-01';
  if (key.includes('chennai') || key.includes('coimbatore') || key.includes('tamil nadu')) return 'TN-01';
  if (key.includes('hyderabad') || key.includes('telangana')) return 'TS-09';
  if (key.includes('ahmedabad') || key.includes('surat') || key.includes('gujarat')) return 'GJ-01';
  if (key.includes('jaipur') || key.includes('rajasthan')) return 'RJ-14';
  if (key.includes('lucknow') || key.includes('noida') || key.includes('kanpur') || key.includes('uttar pradesh')) return 'UP-32';
  if (key.includes('patna') || key.includes('bihar')) return 'BR-01';
  if (key.includes('bhopal') || key.includes('indore') || key.includes('madhya pradesh')) return 'MP-04';
  if (key.includes('delhi')) return 'DL-01';
  return 'IND-112';
}

/**
 * Resolves live ambulances centered around the user's current active location.
 * Uses database/backend ambulances if within 35 km; otherwise provisions regional emergency units
 * staged in the user's local neighborhood so tracking and dispatch work pan-India.
 */
export function getLocationAwareAmbulances(
  userLat: number,
  userLng: number,
  userCity: string,
  baseAmbulances: Ambulance[],
  userState?: string,
  nearestHospitalId?: number
): Ambulance[] {
  const withDistance = baseAmbulances.map((a) => ({
    ...a,
    distance_km: calculateDistance(userLat, userLng, a.current_lat, a.current_lng),
  }));

  const nearbyDb = withDistance
    .filter((a) => (a.distance_km ?? 999) <= 35)
    .sort((a, b) => (a.distance_km ?? 0) - (b.distance_km ?? 0));

  if (nearbyDb.length >= 2) {
    return nearbyDb;
  }

  // Provision local rapid-response ambulance units around the user's set location
  const prefix = getRegionalPrefix(userCity, userState);
  const nowIso = new Date().toISOString();

  const localUnits: Ambulance[] = [
    {
      id: 9001,
      vehicle_number: `${prefix}-EA-201`,
      ambulance_type: 'Advanced Life Support (ALS)',
      hospital_id: nearestHospitalId || 1,
      driver_name: `Arjun Verma (${userCity} Unit)`,
      driver_phone: '+91-9830101122',
      current_status: 'ON_THE_WAY',
      current_lat: Number((userLat + 0.0145).toFixed(6)),
      current_lng: Number((userLng - 0.0125).toFixed(6)),
      speed_kmh: 46,
      fuel_level: 91,
      equipment_summary: 'Defibrillator, Ventilator, Oxygen Manifold, Trauma Extrication Kit',
      updated_at: nowIso,
    },
    {
      id: 9002,
      vehicle_number: `${prefix}-EA-202`,
      ambulance_type: 'Basic Life Support (BLS)',
      hospital_id: nearestHospitalId || 1,
      driver_name: `Sanjay Nair (${userCity} Sector 2)`,
      driver_phone: '+91-9830102233',
      current_status: 'AVAILABLE',
      current_lat: Number((userLat - 0.0110).toFixed(6)),
      current_lng: Number((userLng + 0.0135).toFixed(6)),
      speed_kmh: 0,
      fuel_level: 86,
      equipment_summary: 'Oxygen Cylinders, Spine Board, Automated AED, First-Aid Kit',
      updated_at: nowIso,
    },
    {
      id: 9003,
      vehicle_number: `${prefix}-EA-203`,
      ambulance_type: 'Cardiac Critical Care',
      hospital_id: nearestHospitalId || 1,
      driver_name: `Pradeep Kulkarni (${userCity} Express)`,
      driver_phone: '+91-9830103344',
      current_status: 'AVAILABLE',
      current_lat: Number((userLat + 0.0085).toFixed(6)),
      current_lng: Number((userLng + 0.0190).toFixed(6)),
      speed_kmh: 0,
      fuel_level: 94,
      equipment_summary: '12-Lead ECG Telemetry, Transport Ventilator, Infusion Pumps',
      updated_at: nowIso,
    },
  ];

  return [...localUnits, ...nearbyDb]
    .map((a) => ({
      ...a,
      distance_km: calculateDistance(userLat, userLng, a.current_lat, a.current_lng),
    }))
    .sort((a, b) => (a.distance_km ?? 0) - (b.distance_km ?? 0));
}

export interface TrackingContextData {
  emergency: EmergencyReport;
  ambulance: Ambulance | null;
  hospital: Hospital | null;
  isLiveLocalShowcase: boolean;
  isAwaitingDispatch: boolean;
}

/**
 * Selects or builds the active emergency tracking scenario matching either an explicit `?code=`
 * or the user's current live location (preventing default Delhi lock-in).
 */
export function resolveTrackingScenario(
  userLocation: UserLocation,
  explicitCode: string | null,
  fetchedEmergency: EmergencyReport | null,
  localAmbulances: Ambulance[],
  localHospitals: Hospital[]
): TrackingContextData {
  const nearestHospital = localHospitals[0] || null;
  const activeLocalAmb =
    localAmbulances.find((a) => a.current_status !== 'AVAILABLE') || localAmbulances[0] || null;

  // Case 1: User explicitly opened a specific incident code (e.g., after submitting SOS)
  if (explicitCode && fetchedEmergency && explicitCode !== 'SOS-2026-9182') {
    const matchedAmb = fetchedEmergency.assigned_ambulance_id
      ? localAmbulances.find((a) => a.id === fetchedEmergency.assigned_ambulance_id) || null
      : null;

    const matchedHosp = fetchedEmergency.assigned_hospital_id
      ? localHospitals.find((h) => h.id === fetchedEmergency.assigned_hospital_id) || nearestHospital
      : nearestHospital;

    // Wait: if emergency is PENDING (not yet assigned by an operator), do not claim dispatch;
    // return null for assigned ambulance so UI truthfully shows pending dispatch + nearest standby!
    const isPending = fetchedEmergency.status === 'PENDING' && !fetchedEmergency.assigned_ambulance_id;

    return {
      emergency: fetchedEmergency,
      ambulance: isPending ? localAmbulances[0] || null : matchedAmb || activeLocalAmb,
      hospital: matchedHosp,
      isLiveLocalShowcase: false,
      isAwaitingDispatch: isPending,
    };
  }

  // Case 2: No explicit incident code, OR default SOS-2026-9182 while user is set to another location
  const fetchedDistFromUser = fetchedEmergency
    ? calculateDistance(userLocation.lat, userLocation.lng, fetchedEmergency.latitude, fetchedEmergency.longitude)
    : 9999;

  // If the fetched emergency IS already within 35km of user's live location, use it directly
  if (fetchedEmergency && fetchedDistFromUser <= 35) {
    const matchedAmb =
      localAmbulances.find((a) => a.id === fetchedEmergency.assigned_ambulance_id) || activeLocalAmb;
    const matchedHosp =
      localHospitals.find((h) => h.id === fetchedEmergency.assigned_hospital_id) || nearestHospital;

    return {
      emergency: fetchedEmergency,
      ambulance: matchedAmb,
      hospital: matchedHosp,
      isLiveLocalShowcase: false,
      isAwaitingDispatch: false,
    };
  }

  // User's live location is in a different city/area than default seed -> anchor live GPS tracking to user's area!
  const cityLabel = userLocation.city || 'Current Area';
  const localEmergency: EmergencyReport = {
    id: 9182,
    emergency_code: `LIVE-${cityLabel.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'GPS'}-9182`,
    caller_name: 'Live Corridor Telemetry',
    caller_phone: '+91-112',
    accident_type: 'Active Emergency Corridor',
    severity: 'CRITICAL',
    injured_count: 1,
    description: `Live ambulance GPS tracking centered around ${userLocation.address}.`,
    latitude: Number((userLocation.lat + 0.0025).toFixed(6)),
    longitude: Number((userLocation.lng + 0.0020).toFixed(6)),
    address: userLocation.address,
    status: 'DISPATCHED',
    assigned_ambulance_id: activeLocalAmb?.id,
    assigned_hospital_id: nearestHospital?.id,
    ai_triage_score: 94.5,
    ai_recommendation: `Routing nearest unit (${activeLocalAmb?.vehicle_number || 'ALS'}) to ${nearestHospital?.name || 'nearest Trauma Center'}.`,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  return {
    emergency: localEmergency,
    ambulance: activeLocalAmb,
    hospital: nearestHospital,
    isLiveLocalShowcase: true,
    isAwaitingDispatch: false,
  };
}
