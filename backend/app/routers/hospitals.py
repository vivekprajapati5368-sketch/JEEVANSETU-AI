from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
import math

from backend.app.database import get_db
from backend.app.models import (
    Hospital, HospitalBed, BloodBank, BloodInventory, Doctor,
    HospitalNotification, HospitalPrepStatus, User, UserRole
)
from backend.app.schemas import (
    HospitalResponse, HospitalCreate, HospitalNotificationResponse, HospitalPrepUpdate
)
from backend.app.services.websocket_manager import ws_manager
from backend.app.security import get_current_user

router = APIRouter(prefix="/hospitals", tags=["Hospitals & Emergency Facilities"])

def haversine_km(lat1, lon1, lat2, lon2):
    R = 6371.0 # Earth radius in km
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = math.sin(dlat / 2)**2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2)**2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return round(R * c, 2)

@router.get("", response_model=List[HospitalResponse])
def get_hospitals(
    lat: Optional[float] = None,
    lng: Optional[float] = None,
    trauma_only: Optional[bool] = None,
    has_icu: Optional[bool] = None,
    city: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(Hospital)
    if trauma_only:
        query = query.filter(Hospital.is_trauma_center == True)
    if has_icu:
        query = query.filter(Hospital.has_icu == True)
    if city:
        query = query.filter(Hospital.city.ilike(f"%{city}%"))
    if search:
        query = query.filter(Hospital.name.ilike(f"%{search}%") | Hospital.address.ilike(f"%{search}%"))

    hospitals = query.all()
    
    # If coordinates provided, compute exact distance and sort
    results = []
    for h in hospitals:
        dist = haversine_km(lat, lng, h.latitude, h.longitude) if (lat is not None and lng is not None) else None
        h_resp = HospitalResponse.model_validate(h)
        h_resp.distance_km = dist
        results.append(h_resp)
        
    if lat is not None and lng is not None:
        results.sort(key=lambda x: x.distance_km if x.distance_km is not None else 999999)
        
    return results

@router.get("/{hospital_id}", response_model=HospitalResponse)
def get_hospital_detail(hospital_id: int, db: Session = Depends(get_db)):
    hospital = db.query(Hospital).filter(Hospital.id == hospital_id).first()
    if not hospital:
        raise HTTPException(status_code=404, detail="Hospital not found")
    return hospital

@router.get("/{hospital_id}/notifications", response_model=List[HospitalNotificationResponse])
def get_hospital_notifications(hospital_id: int, db: Session = Depends(get_db)):
    """
    Hospital staff alert feed: Live notifications of incoming emergency cases,
    triage status, and team readiness.
    """
    notifs = db.query(HospitalNotification).filter(
        HospitalNotification.hospital_id == hospital_id
    ).order_by(HospitalNotification.created_at.desc()).limit(20).all()
    return notifs

@router.patch("/notifications/{notification_id}/prep", response_model=HospitalNotificationResponse)
async def update_hospital_prep_status(
    notification_id: int,
    prep_in: HospitalPrepUpdate,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user)
):
    """
    Allows ER doctors/nurses to advance patient pre-arrival preparation state:
    STAFF_ALERTED -> DOCTOR_ACKNOWLEDGED -> BED_PREPARATION -> EMERGENCY_TEAM_READY -> PATIENT_ARRIVED -> TREATMENT_STARTED
    """
    notif = db.query(HospitalNotification).filter(HospitalNotification.id == notification_id).first()
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")

    notif.preparation_status = prep_in.preparation_status
    if prep_in.acknowledged_by_doctor:
        notif.acknowledged_by_doctor = prep_in.acknowledged_by_doctor
    elif current_user:
        notif.acknowledged_by_doctor = current_user.full_name

    db.commit()
    db.refresh(notif)

    # Real-time WebSocket broadcast
    await ws_manager.broadcast_all({
        "event": "HOSPITAL_PREP_UPDATED",
        "data": {
            "notification_id": notif.id,
            "hospital_id": notif.hospital_id,
            "emergency_id": notif.emergency_id,
            "preparation_status": notif.preparation_status.value,
            "acknowledged_by": notif.acknowledged_by_doctor
        }
    })

    return notif
