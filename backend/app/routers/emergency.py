from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
import datetime
import random
import uuid

from backend.app.database import get_db
from backend.app.models import (
    EmergencyReport, EmergencyStatus, Ambulance, AmbulanceStatus, Hospital,
    HospitalNotification, HospitalPrepStatus, TrafficAlert, EmergencyStatusHistory,
    AuditLog, User
)
from backend.app.schemas import (
    EmergencyCreate, EmergencyResponse, EmergencyDispatch, EmergencyStatusUpdate, HospitalResponse
)
from backend.app.routers.hospitals import haversine_km
from backend.app.services.websocket_manager import ws_manager
from backend.app.services.ml_predictor import ml_predictor
from backend.app.security import get_current_user

router = APIRouter(prefix="/emergencies", tags=["Emergency Reports & SOS"])

@router.post("", response_model=EmergencyResponse)
async def create_emergency_sos(report_in: EmergencyCreate, db: Session = Depends(get_db)):
    """
    Public Emergency SOS endpoint - No login required.
    Allows instant incident reporting with GPS coords, accident type, and photos.
    """
    # Generate unique emergency code
    year = datetime.datetime.now().year
    rand_suffix = random.randint(1000, 9999)
    code = f"SOS-{year}-{rand_suffix}"

    # ML severity triage & score
    ml_eval = ml_predictor.predict_severity(report_in.injured_count, report_in.description or "")
    triage_score = 95.0 if report_in.severity == "CRITICAL" else 75.0

    emergency = EmergencyReport(
        emergency_code=code,
        caller_name=report_in.caller_name or "Anonymous Citizen",
        caller_phone=report_in.caller_phone,
        accident_type=report_in.accident_type,
        severity=report_in.severity,
        injured_count=max(1, report_in.injured_count),
        description=report_in.description,
        latitude=report_in.latitude,
        longitude=report_in.longitude,
        address=report_in.address or "Identified via GPS Geolocation",
        photo_url=report_in.photo_url,
        status=EmergencyStatus.PENDING,
        ai_triage_score=triage_score,
        ai_recommendation=f"Recommended ALS Unit. ML Severity: {ml_eval['predicted_severity']} (Confidence: {ml_eval['confidence']}%)"
    )
    db.add(emergency)
    db.commit()
    db.refresh(emergency)

    # Add history log
    history = EmergencyStatusHistory(
        emergency_id=emergency.id,
        status="PENDING",
        notes=f"Emergency SOS initiated from coordinates ({report_in.latitude}, {report_in.longitude})",
        updated_by="Public SOS Gateway"
    )
    db.add(history)
    db.commit()

    # Real-time WebSocket Broadcast to all dispatchers and emergency screens
    await ws_manager.broadcast_all({
        "event": "NEW_EMERGENCY_REPORT",
        "data": {
            "id": emergency.id,
            "emergency_code": emergency.emergency_code,
            "accident_type": emergency.accident_type,
            "severity": emergency.severity,
            "injured_count": emergency.injured_count,
            "latitude": emergency.latitude,
            "longitude": emergency.longitude,
            "address": emergency.address,
            "created_at": emergency.created_at.isoformat()
        }
    })

    return emergency

@router.get("/recommend-nearby-hospital")
def recommend_nearby_hospital(lat: float, lng: float, db: Session = Depends(get_db)):
    hospitals = db.query(Hospital).all()
    if not hospitals:
        raise HTTPException(status_code=404, detail="No registered emergency hospitals available")
    closest = min(hospitals, key=lambda h: haversine_km(lat, lng, h.latitude, h.longitude))
    dist = haversine_km(lat, lng, closest.latitude, closest.longitude)
    h_resp = HospitalResponse.model_validate(closest)
    h_resp.distance_km = dist
    return {"hospital": h_resp, "distance_km": dist}

@router.get("", response_model=List[EmergencyResponse])
def list_emergencies(
    status: Optional[EmergencyStatus] = None,
    limit: int = 50,
    db: Session = Depends(get_db)
):
    query = db.query(EmergencyReport)
    if status:
        query = query.filter(EmergencyReport.status == status)
    return query.order_by(EmergencyReport.created_at.desc()).limit(limit).all()

@router.get("/{emergency_id}", response_model=EmergencyResponse)
def get_emergency_detail(emergency_id: int, db: Session = Depends(get_db)):
    emergency = db.query(EmergencyReport).filter(EmergencyReport.id == emergency_id).first()
    if not emergency:
        raise HTTPException(status_code=404, detail="Emergency report not found")
    return emergency

@router.get("/code/{emergency_code}", response_model=EmergencyResponse)
def get_emergency_by_code(emergency_code: str, db: Session = Depends(get_db)):
    emergency = db.query(EmergencyReport).filter(EmergencyReport.emergency_code == emergency_code).first()
    if not emergency:
        raise HTTPException(status_code=404, detail="Emergency report not found")
    return emergency

@router.post("/{emergency_id}/dispatch", response_model=EmergencyResponse)
async def dispatch_ambulance_to_emergency(
    emergency_id: int,
    dispatch_in: EmergencyDispatch,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user)
):
    """
    Dispatches an authorized ambulance, links destination hospital,
    and automatically triggers:
    1. Hospital Staff Alert & Notification
    2. Traffic Police Green Corridor alert
    """
    emergency = db.query(EmergencyReport).filter(EmergencyReport.id == emergency_id).first()
    if not emergency:
        raise HTTPException(status_code=404, detail="Emergency record not found")

    ambulance = db.query(Ambulance).filter(Ambulance.id == dispatch_in.ambulance_id).first()
    if not ambulance:
        raise HTTPException(status_code=404, detail="Ambulance not found")

    hospital = db.query(Hospital).filter(Hospital.id == dispatch_in.hospital_id).first()
    if not hospital:
        raise HTTPException(status_code=404, detail="Destination hospital not found")

    # Update emergency record
    emergency.assigned_ambulance_id = ambulance.id
    emergency.assigned_hospital_id = hospital.id
    emergency.status = EmergencyStatus.DISPATCHED
    emergency.updated_at = datetime.datetime.utcnow()

    # Update ambulance status
    ambulance.current_status = AmbulanceStatus.ASSIGNED

    # Estimate ETA using ML & Haversine distance
    approx_dist = max(1.0, haversine_km(ambulance.current_lat, ambulance.current_lng, emergency.latitude, emergency.longitude))
    est_eta = int(ml_predictor.predict_eta(approx_dist, emergency.injured_count, emergency.severity))

    # 1. Create Hospital Staff Pre-Alert Notification
    notif = HospitalNotification(
        hospital_id=hospital.id,
        emergency_id=emergency.id,
        ambulance_id=ambulance.id,
        notification_type="INCOMING_CRITICAL_PATIENT",
        title=f"CRITICAL PRE-ALERT: {emergency.accident_type} ({emergency.emergency_code})",
        message=f"Ambulance {ambulance.vehicle_number} dispatched to pick up {emergency.injured_count} patient(s). Estimated arrival at {hospital.name} in ~{est_eta + 8} mins.",
        eta_minutes=est_eta + 8,
        patient_condition=f"Reported {emergency.accident_type} with {emergency.injured_count} injured. Description: {emergency.description or 'N/A'}",
        required_departments="Emergency Department, Trauma Team, Resuscitation Bay, ICU",
        preparation_status=HospitalPrepStatus.STAFF_ALERTED
    )
    db.add(notif)

    # 2. Create Traffic Police Alert & Green Corridor Route
    traffic_alert = TrafficAlert(
        emergency_id=emergency.id,
        ambulance_id=ambulance.id,
        destination_hospital_id=hospital.id,
        origin_address=emergency.address or "Incident Coordinates",
        destination_address=hospital.address,
        current_lat=ambulance.current_lat,
        current_lng=ambulance.current_lng,
        suggested_corridor_route=f"Priority Corridor from {ambulance.vehicle_number} location via Main Arterial Way to {hospital.name}",
        signal_clearance_status="GREEN_CORRIDOR_ACTIVE",
        traffic_officer_notes="Priority emergency green corridor activated. Clear junction signals."
    )
    db.add(traffic_alert)

    # Add History
    hist = EmergencyStatusHistory(
        emergency_id=emergency.id,
        status="DISPATCHED",
        notes=f"Ambulance {ambulance.vehicle_number} assigned. Destination: {hospital.name}. ETA: ~{est_eta} min.",
        updated_by=current_user.full_name if current_user else "Emergency Control Room"
    )
    db.add(hist)
    db.commit()
    db.refresh(emergency)

    # Broadcast real-time alerts
    await ws_manager.broadcast_all({
        "event": "AMBULANCE_DISPATCHED",
        "data": {
            "emergency_id": emergency.id,
            "emergency_code": emergency.emergency_code,
            "ambulance_id": ambulance.id,
            "ambulance_vehicle": ambulance.vehicle_number,
            "hospital_id": hospital.id,
            "hospital_name": hospital.name,
            "eta_minutes": est_eta,
            "status": "DISPATCHED"
        }
    })

    return emergency

@router.patch("/{emergency_id}/status", response_model=EmergencyResponse)
async def update_emergency_status(
    emergency_id: int,
    status_in: EmergencyStatusUpdate,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user)
):
    emergency = db.query(EmergencyReport).filter(EmergencyReport.id == emergency_id).first()
    if not emergency:
        raise HTTPException(status_code=404, detail="Emergency record not found")

    old_status = emergency.status
    emergency.status = status_in.status
    emergency.updated_at = datetime.datetime.utcnow()

    # If resolved or cancelled, release ambulance if assigned
    if status_in.status in [EmergencyStatus.RESOLVED, EmergencyStatus.CANCELLED]:
        if emergency.assigned_ambulance_id:
            amb = db.query(Ambulance).filter(Ambulance.id == emergency.assigned_ambulance_id).first()
            if amb:
                amb.current_status = AmbulanceStatus.AVAILABLE

    hist = EmergencyStatusHistory(
        emergency_id=emergency.id,
        status=status_in.status.value,
        notes=status_in.notes or f"Status transitioned from {old_status.value} to {status_in.status.value}",
        updated_by=current_user.full_name if current_user else "Authorized Operator"
    )
    db.add(hist)
    db.commit()
    db.refresh(emergency)

    # WebSocket broadcast
    await ws_manager.broadcast_all({
        "event": "EMERGENCY_STATUS_UPDATED",
        "data": {
            "emergency_id": emergency.id,
            "emergency_code": emergency.emergency_code,
            "new_status": emergency.status.value,
            "notes": status_in.notes
        }
    })

    return emergency
