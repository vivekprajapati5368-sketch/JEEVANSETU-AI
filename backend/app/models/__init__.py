import datetime
from sqlalchemy import (
    Column, Integer, String, Float, Boolean, DateTime, Text, ForeignKey, Enum as SQLEnum
)
from sqlalchemy.orm import relationship
import enum
from backend.app.database import Base

class UserRole(str, enum.Enum):
    PUBLIC = "PUBLIC"
    AMBULANCE_OPERATOR = "AMBULANCE_OPERATOR"
    HOSPITAL_ADMIN = "HOSPITAL_ADMIN"
    DOCTOR = "DOCTOR"
    NURSE = "NURSE"
    BLOOD_BANK_ADMIN = "BLOOD_BANK_ADMIN"
    TRAFFIC_POLICE = "TRAFFIC_POLICE"
    SUPER_ADMIN = "SUPER_ADMIN"

class AmbulanceStatus(str, enum.Enum):
    AVAILABLE = "AVAILABLE"
    ASSIGNED = "ASSIGNED"
    ON_THE_WAY = "ON_THE_WAY"
    REACHED_PATIENT = "REACHED_PATIENT"
    PATIENT_PICKED_UP = "PATIENT_PICKED_UP"
    ON_THE_WAY_TO_HOSPITAL = "ON_THE_WAY_TO_HOSPITAL"
    REACHED_HOSPITAL = "REACHED_HOSPITAL"
    COMPLETED = "COMPLETED"

class EmergencyStatus(str, enum.Enum):
    PENDING = "PENDING"
    DISPATCHED = "DISPATCHED"
    EN_ROUTE = "EN_ROUTE"
    AT_SCENE = "AT_SCENE"
    TRANSPORTING = "TRANSPORTING"
    AT_HOSPITAL = "AT_HOSPITAL"
    RESOLVED = "RESOLVED"
    CANCELLED = "CANCELLED"

class BedCategory(str, enum.Enum):
    GENERAL = "GENERAL"
    EMERGENCY = "EMERGENCY"
    ICU = "ICU"
    NICU = "NICU"
    PICU = "PICU"
    TRAUMA = "TRAUMA"
    SPECIAL = "SPECIAL"

class HospitalPrepStatus(str, enum.Enum):
    NOTIFICATION_RECEIVED = "NOTIFICATION_RECEIVED"
    STAFF_ALERTED = "STAFF_ALERTED"
    DOCTOR_ACKNOWLEDGED = "DOCTOR_ACKNOWLEDGED"
    BED_PREPARATION = "BED_PREPARATION"
    EMERGENCY_TEAM_READY = "EMERGENCY_TEAM_READY"
    PATIENT_ARRIVED = "PATIENT_ARRIVED"
    TREATMENT_STARTED = "TREATMENT_STARTED"

# ----------------- Models -----------------

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    full_name = Column(String(255), nullable=False)
    hashed_password = Column(String(255), nullable=False)
    role = Column(SQLEnum(UserRole), default=UserRole.PUBLIC, nullable=False)
    phone_number = Column(String(20), nullable=True)
    hospital_id = Column(Integer, ForeignKey("hospitals.id"), nullable=True)
    ambulance_id = Column(Integer, ForeignKey("ambulances.id"), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    hospital = relationship("Hospital", back_populates="users", foreign_keys=[hospital_id])
    ambulance = relationship("Ambulance", back_populates="operators", foreign_keys=[ambulance_id])

class Hospital(Base):
    __tablename__ = "hospitals"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, index=True)
    hospital_type = Column(String(50), default="Government") # Government, Private, Trust
    address = Column(String(500), nullable=False)
    city = Column(String(100), default="New Delhi", index=True)
    state = Column(String(100), default="Delhi")
    pincode = Column(String(10), default="110001")
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    phone = Column(String(30), nullable=False)
    emergency_helpline = Column(String(30), default="102")
    is_trauma_center = Column(Boolean, default=True)
    has_icu = Column(Boolean, default=True)
    has_blood_bank = Column(Boolean, default=True)
    rating = Column(Float, default=4.8)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    users = relationship("User", back_populates="hospital")
    departments = relationship("HospitalDepartment", back_populates="hospital")
    doctors = relationship("Doctor", back_populates="hospital")
    beds = relationship("HospitalBed", back_populates="hospital")
    blood_banks = relationship("BloodBank", back_populates="hospital")
    notifications = relationship("HospitalNotification", back_populates="hospital")
    ambulances = relationship("Ambulance", back_populates="hospital")

class HospitalDepartment(Base):
    __tablename__ = "hospital_departments"
    id = Column(Integer, primary_key=True, index=True)
    hospital_id = Column(Integer, ForeignKey("hospitals.id"), nullable=False)
    department_name = Column(String(100), nullable=False)
    head_doctor_name = Column(String(255), nullable=True)
    is_operational = Column(Boolean, default=True)
    extension_number = Column(String(20), nullable=True)

    hospital = relationship("Hospital", back_populates="departments")
    doctors = relationship("Doctor", back_populates="department")

class Doctor(Base):
    __tablename__ = "doctors"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    hospital_id = Column(Integer, ForeignKey("hospitals.id"), nullable=False)
    department_id = Column(Integer, ForeignKey("hospital_departments.id"), nullable=True)
    name = Column(String(255), nullable=False)
    registration_number = Column(String(100), nullable=False)
    specialization = Column(String(150), nullable=False)
    experience_years = Column(Integer, default=5)
    phone = Column(String(30), nullable=False)
    is_on_duty = Column(Boolean, default=True)
    current_status = Column(String(50), default="AVAILABLE") # AVAILABLE, IN_EMERGENCY, IN_SURGERY, OFF_DUTY

    hospital = relationship("Hospital", back_populates="doctors")
    department = relationship("HospitalDepartment", back_populates="doctors")
    rosters = relationship("DoctorDutyRoster", back_populates="doctor")

class DoctorDutyRoster(Base):
    __tablename__ = "doctor_duty_rosters"
    id = Column(Integer, primary_key=True, index=True)
    doctor_id = Column(Integer, ForeignKey("doctors.id"), nullable=False)
    hospital_id = Column(Integer, ForeignKey("hospitals.id"), nullable=False)
    shift_start = Column(DateTime, nullable=False)
    shift_end = Column(DateTime, nullable=False)
    shift_type = Column(String(50), default="Emergency On-Call")
    is_active = Column(Boolean, default=True)

    doctor = relationship("Doctor", back_populates="rosters")

class Ambulance(Base):
    __tablename__ = "ambulances"
    id = Column(Integer, primary_key=True, index=True)
    vehicle_number = Column(String(50), unique=True, index=True, nullable=False)
    ambulance_type = Column(String(50), default="Advanced Life Support (ALS)") # BLS, ALS, Patient Transport, Neonatal
    hospital_id = Column(Integer, ForeignKey("hospitals.id"), nullable=True)
    driver_name = Column(String(255), nullable=False)
    driver_phone = Column(String(30), nullable=False)
    current_status = Column(SQLEnum(AmbulanceStatus), default=AmbulanceStatus.AVAILABLE)
    current_lat = Column(Float, nullable=False)
    current_lng = Column(Float, nullable=False)
    speed_kmh = Column(Float, default=0.0)
    fuel_level = Column(Integer, default=85)
    equipment_summary = Column(Text, default="Defibrillator, Ventilator, Oxygen Cylinders, Monitor, Suction Machine, Splints")
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    hospital = relationship("Hospital", back_populates="ambulances")
    operators = relationship("User", back_populates="ambulance")
    locations = relationship("AmbulanceLocation", back_populates="ambulance")
    assignments = relationship("AmbulanceAssignment", back_populates="ambulance")

class AmbulanceLocation(Base):
    __tablename__ = "ambulance_locations"
    id = Column(Integer, primary_key=True, index=True)
    ambulance_id = Column(Integer, ForeignKey("ambulances.id"), nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    speed = Column(Float, default=0.0)
    heading = Column(Float, default=0.0)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)

    ambulance = relationship("Ambulance", back_populates="locations")

class EmergencyReport(Base):
    __tablename__ = "emergency_reports"
    id = Column(Integer, primary_key=True, index=True)
    emergency_code = Column(String(50), unique=True, index=True, nullable=False)
    caller_name = Column(String(255), default="Anonymous Citizen")
    caller_phone = Column(String(30), nullable=False)
    accident_type = Column(String(100), default="Road Accident")
    severity = Column(String(20), default="CRITICAL") # CRITICAL, HIGH, MEDIUM, LOW
    injured_count = Column(Integer, default=1)
    description = Column(Text, nullable=True)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    address = Column(String(500), nullable=True)
    photo_url = Column(String(500), nullable=True)
    status = Column(SQLEnum(EmergencyStatus), default=EmergencyStatus.PENDING)
    assigned_ambulance_id = Column(Integer, ForeignKey("ambulances.id"), nullable=True)
    assigned_hospital_id = Column(Integer, ForeignKey("hospitals.id"), nullable=True)
    ai_triage_score = Column(Float, default=90.0)
    ai_recommendation = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    assigned_ambulance = relationship("Ambulance", foreign_keys=[assigned_ambulance_id])
    assigned_hospital = relationship("Hospital", foreign_keys=[assigned_hospital_id])
    history = relationship("EmergencyStatusHistory", back_populates="emergency")
    notifications = relationship("HospitalNotification", back_populates="emergency")
    patient_records = relationship("PatientEmergencyRecord", back_populates="emergency")

class EmergencyStatusHistory(Base):
    __tablename__ = "emergency_status_history"
    id = Column(Integer, primary_key=True, index=True)
    emergency_id = Column(Integer, ForeignKey("emergency_reports.id"), nullable=False)
    status = Column(String(50), nullable=False)
    notes = Column(Text, nullable=True)
    updated_by = Column(String(100), default="System")
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)

    emergency = relationship("EmergencyReport", back_populates="history")

class AmbulanceAssignment(Base):
    __tablename__ = "ambulance_assignments"
    id = Column(Integer, primary_key=True, index=True)
    ambulance_id = Column(Integer, ForeignKey("ambulances.id"), nullable=False)
    emergency_id = Column(Integer, ForeignKey("emergency_reports.id"), nullable=False)
    assigned_at = Column(DateTime, default=datetime.datetime.utcnow)
    accepted_at = Column(DateTime, nullable=True)
    reached_scene_at = Column(DateTime, nullable=True)
    patient_boarded_at = Column(DateTime, nullable=True)
    reached_hospital_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    status = Column(String(50), default="ASSIGNED")

    ambulance = relationship("Ambulance", back_populates="assignments")
    emergency = relationship("EmergencyReport")

class HospitalBed(Base):
    __tablename__ = "hospital_beds"
    id = Column(Integer, primary_key=True, index=True)
    hospital_id = Column(Integer, ForeignKey("hospitals.id"), nullable=False)
    bed_category = Column(SQLEnum(BedCategory), nullable=False)
    total_beds = Column(Integer, default=20)
    occupied_beds = Column(Integer, default=15)
    reserved_beds = Column(Integer, default=2)
    available_beds = Column(Integer, default=3)
    last_updated = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    hospital = relationship("Hospital", back_populates="beds")

class BloodBank(Base):
    __tablename__ = "blood_banks"
    id = Column(Integer, primary_key=True, index=True)
    hospital_id = Column(Integer, ForeignKey("hospitals.id"), nullable=True)
    name = Column(String(255), nullable=False)
    address = Column(String(500), nullable=False)
    contact_phone = Column(String(30), nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    is_active = Column(Boolean, default=True)
    government_license_no = Column(String(100), default="DL-BB-2024-9842")

    hospital = relationship("Hospital", back_populates="blood_banks")
    inventory = relationship("BloodInventory", back_populates="blood_bank")

class BloodInventory(Base):
    __tablename__ = "blood_inventory"
    id = Column(Integer, primary_key=True, index=True)
    blood_bank_id = Column(Integer, ForeignKey("blood_banks.id"), nullable=False)
    blood_group = Column(String(10), nullable=False) # A+, A-, B+, B-, AB+, AB-, O+, O-
    units_available = Column(Integer, default=10)
    last_updated = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    blood_bank = relationship("BloodBank", back_populates="inventory")

class HospitalNotification(Base):
    __tablename__ = "hospital_notifications"
    id = Column(Integer, primary_key=True, index=True)
    hospital_id = Column(Integer, ForeignKey("hospitals.id"), nullable=False)
    emergency_id = Column(Integer, ForeignKey("emergency_reports.id"), nullable=False)
    ambulance_id = Column(Integer, ForeignKey("ambulances.id"), nullable=True)
    notification_type = Column(String(50), default="INCOMING_CRITICAL_PATIENT")
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    eta_minutes = Column(Integer, default=12)
    patient_condition = Column(String(255), default="Polytrauma with severe respiratory distress")
    required_departments = Column(String(255), default="Emergency, Trauma, ICU, Blood Bank")
    acknowledged_by_doctor = Column(String(255), nullable=True)
    preparation_status = Column(SQLEnum(HospitalPrepStatus), default=HospitalPrepStatus.NOTIFICATION_RECEIVED)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    hospital = relationship("Hospital", back_populates="notifications")
    emergency = relationship("EmergencyReport", back_populates="notifications")
    ambulance = relationship("Ambulance")

class TrafficAlert(Base):
    __tablename__ = "traffic_alerts"
    id = Column(Integer, primary_key=True, index=True)
    emergency_id = Column(Integer, ForeignKey("emergency_reports.id"), nullable=False)
    ambulance_id = Column(Integer, ForeignKey("ambulances.id"), nullable=False)
    destination_hospital_id = Column(Integer, ForeignKey("hospitals.id"), nullable=False)
    origin_address = Column(String(255), nullable=True)
    destination_address = Column(String(255), nullable=True)
    current_lat = Column(Float, nullable=False)
    current_lng = Column(Float, nullable=False)
    suggested_corridor_route = Column(Text, nullable=True)
    signal_clearance_status = Column(String(50), default="GREEN_CORRIDOR_ACTIVE") # PENDING, GREEN_CORRIDOR_ACTIVE, CLEARED, CONGESTED
    traffic_officer_notes = Column(Text, nullable=True)
    acknowledged_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    emergency = relationship("EmergencyReport")
    ambulance = relationship("Ambulance")
    hospital = relationship("Hospital")

class PatientEmergencyRecord(Base):
    __tablename__ = "patient_emergency_records"
    id = Column(Integer, primary_key=True, index=True)
    emergency_id = Column(Integer, ForeignKey("emergency_reports.id"), nullable=False)
    hospital_id = Column(Integer, ForeignKey("hospitals.id"), nullable=False)
    patient_name = Column(String(255), default="Unidentified Trauma Patient")
    age = Column(Integer, nullable=True)
    gender = Column(String(20), nullable=True)
    blood_group = Column(String(10), nullable=True)
    reported_injuries = Column(Text, nullable=False)
    vitals_summary = Column(String(255), default="BP: 110/70, HR: 112 bpm, SpO2: 94%, Resp: 24/min")
    initial_treatment_notes = Column(Text, nullable=True)
    attending_doctor_name = Column(String(255), nullable=True)
    status = Column(String(50), default="UNDER_TREATMENT")
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    emergency = relationship("EmergencyReport", back_populates="patient_records")
    hospital = relationship("Hospital")

class AccidentAnalytics(Base):
    __tablename__ = "accident_analytics"
    id = Column(Integer, primary_key=True, index=True)
    city = Column(String(100), default="New Delhi", index=True)
    area_name = Column(String(150), nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    accident_count = Column(Integer, default=1)
    severity_score = Column(Float, default=7.5) # 1 - 10
    peak_hour = Column(String(20), default="19:00 - 21:00")
    common_accident_type = Column(String(100), default="Two-Wheeler Collision")
    response_time_avg_minutes = Column(Float, default=8.2)

class AuditLog(Base):
    __tablename__ = "audit_logs"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=True)
    user_email = Column(String(255), nullable=True)
    action = Column(String(100), nullable=False)
    resource_type = Column(String(100), nullable=False)
    resource_id = Column(String(100), nullable=True)
    details = Column(Text, nullable=True)
    ip_address = Column(String(50), default="127.0.0.1")
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
