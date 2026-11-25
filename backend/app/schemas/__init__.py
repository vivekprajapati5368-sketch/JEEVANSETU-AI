from pydantic import BaseModel, EmailStr, ConfigDict
from typing import Optional, List, Dict, Any
from datetime import datetime
from backend.app.models import UserRole, AmbulanceStatus, EmergencyStatus, BedCategory, HospitalPrepStatus

# ----------------- Auth & User -----------------
class UserBase(BaseModel):
    email: EmailStr
    full_name: str
    phone_number: Optional[str] = None
    role: UserRole = UserRole.PUBLIC

class UserCreate(UserBase):
    password: str
    hospital_id: Optional[int] = None
    ambulance_id: Optional[int] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: "UserResponse"

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    is_active: bool
    hospital_id: Optional[int] = None
    ambulance_id: Optional[int] = None
    created_at: datetime

# ----------------- Hospital -----------------
class HospitalBase(BaseModel):
    name: str
    hospital_type: str = "Government"
    address: str
    city: str
    state: str
    pincode: str
    latitude: float
    longitude: float
    phone: str
    emergency_helpline: str
    is_trauma_center: bool = True
    has_icu: bool = True
    has_blood_bank: bool = True
    rating: float = 4.8

class HospitalCreate(HospitalBase):
    pass

class HospitalBedResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    hospital_id: int
    bed_category: BedCategory
    total_beds: int
    occupied_beds: int
    reserved_beds: int
    available_beds: int
    last_updated: datetime

class BedUpdate(BaseModel):
    occupied_beds: Optional[int] = None
    reserved_beds: Optional[int] = None
    available_beds: Optional[int] = None

class HospitalResponse(HospitalBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    distance_km: Optional[float] = None
    created_at: datetime
    beds: Optional[List[HospitalBedResponse]] = []

# ----------------- Blood Bank -----------------
class BloodInventoryItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    blood_group: str
    units_available: int
    last_updated: datetime

class BloodInventoryUpdate(BaseModel):
    units_available: int

class BloodBankResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    hospital_id: Optional[int] = None
    name: str
    address: str
    contact_phone: str
    latitude: float
    longitude: float
    is_active: bool
    government_license_no: str
    inventory: Optional[List[BloodInventoryItem]] = []

# ----------------- Doctor -----------------
class DoctorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    hospital_id: int
    department_id: Optional[int] = None
    name: str
    registration_number: str
    specialization: str
    experience_years: int
    phone: str
    is_on_duty: bool
    current_status: str

class DoctorStatusUpdate(BaseModel):
    is_on_duty: Optional[bool] = None
    current_status: Optional[str] = None

# ----------------- Ambulance -----------------
class AmbulanceBase(BaseModel):
    vehicle_number: str
    ambulance_type: str = "Advanced Life Support (ALS)"
    driver_name: str
    driver_phone: str
    current_lat: float
    current_lng: float
    speed_kmh: float = 0.0
    fuel_level: int = 85
    equipment_summary: str

class AmbulanceCreate(AmbulanceBase):
    hospital_id: Optional[int] = None

class AmbulanceLocationUpdate(BaseModel):
    latitude: float
    longitude: float
    speed: float = 0.0
    heading: float = 0.0

class AmbulanceStatusUpdate(BaseModel):
    current_status: AmbulanceStatus
    notes: Optional[str] = None

class AmbulanceResponse(AmbulanceBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    hospital_id: Optional[int] = None
    current_status: AmbulanceStatus
    distance_km: Optional[float] = None
    updated_at: datetime

# ----------------- Emergency Report -----------------
class EmergencyCreate(BaseModel):
    caller_name: Optional[str] = "Anonymous Citizen"
    caller_phone: str
    accident_type: str
    severity: str = "CRITICAL"
    injured_count: int = 1
    description: Optional[str] = None
    latitude: float
    longitude: float
    address: Optional[str] = None
    photo_url: Optional[str] = None

class EmergencyDispatch(BaseModel):
    ambulance_id: int
    hospital_id: int
    notes: Optional[str] = None

class EmergencyStatusUpdate(BaseModel):
    status: EmergencyStatus
    notes: Optional[str] = None

class EmergencyResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    emergency_code: str
    caller_name: str
    caller_phone: str
    accident_type: str
    severity: str
    injured_count: int
    description: Optional[str]
    latitude: float
    longitude: float
    address: Optional[str]
    photo_url: Optional[str]
    status: EmergencyStatus
    assigned_ambulance_id: Optional[int]
    assigned_hospital_id: Optional[int]
    ai_triage_score: float
    ai_recommendation: Optional[str]
    created_at: datetime
    updated_at: datetime
    assigned_ambulance: Optional[AmbulanceResponse] = None
    assigned_hospital: Optional[HospitalResponse] = None

# ----------------- Hospital Notifications -----------------
class HospitalNotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    hospital_id: int
    emergency_id: int
    ambulance_id: Optional[int]
    notification_type: str
    title: str
    message: str
    eta_minutes: int
    patient_condition: str
    required_departments: str
    acknowledged_by_doctor: Optional[str]
    preparation_status: HospitalPrepStatus
    created_at: datetime

class HospitalPrepUpdate(BaseModel):
    preparation_status: HospitalPrepStatus
    acknowledged_by_doctor: Optional[str] = None

# ----------------- Traffic Alerts -----------------
class TrafficAlertResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    emergency_id: int
    ambulance_id: int
    destination_hospital_id: int
    origin_address: Optional[str]
    destination_address: Optional[str]
    current_lat: float
    current_lng: float
    suggested_corridor_route: Optional[str]
    signal_clearance_status: str
    traffic_officer_notes: Optional[str]
    acknowledged_at: Optional[datetime]
    created_at: datetime

class TrafficClearanceUpdate(BaseModel):
    signal_clearance_status: str
    traffic_officer_notes: Optional[str] = None

# ----------------- AI Voice & Triage -----------------
class VoiceIntakeRequest(BaseModel):
    transcript: str
    language: str = "hi"
    caller_phone: Optional[str] = "9999999999"
    latitude: Optional[float] = 28.6139
    longitude: Optional[float] = 77.2090
    address: Optional[str] = None

class TriageResult(BaseModel):
    accident_type: str
    severity: str
    injured_count: int
    recommended_departments: List[str]
    criticality_score: float
    immediate_first_aid: List[str]
    parsed_entities: Dict[str, Any]
    gemini_summary: Optional[str] = None

# ----------------- Patient Emergency Record -----------------
class PatientRecordCreate(BaseModel):
    emergency_id: int
    hospital_id: int
    patient_name: Optional[str] = "Unidentified Trauma Patient"
    age: Optional[int] = None
    gender: Optional[str] = None
    blood_group: Optional[str] = None
    reported_injuries: str
    vitals_summary: str
    initial_treatment_notes: Optional[str] = None
    attending_doctor_name: Optional[str] = None
    status: str = "UNDER_TREATMENT"

class PatientRecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    emergency_id: int
    hospital_id: int
    patient_name: str
    age: Optional[int]
    gender: Optional[str]
    blood_group: Optional[str]
    reported_injuries: str
    vitals_summary: str
    initial_treatment_notes: Optional[str]
    attending_doctor_name: Optional[str]
    status: str
    created_at: datetime
