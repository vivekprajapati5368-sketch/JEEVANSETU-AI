from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional

from backend.app.database import get_db
from backend.app.models import Doctor, Hospital
from backend.app.schemas import DoctorResponse, DoctorStatusUpdate
from backend.app.services.websocket_manager import ws_manager

router = APIRouter(prefix="/doctors", tags=["Doctors & Emergency Specialists"])

@router.get("", response_model=List[DoctorResponse])
def get_doctors(
    hospital_id: Optional[int] = None,
    specialization: Optional[str] = None,
    available_only: Optional[bool] = None,
    db: Session = Depends(get_db)
):
    query = db.query(Doctor)
    if hospital_id:
        query = query.filter(Doctor.hospital_id == hospital_id)
    if specialization:
        query = query.filter(Doctor.specialization.ilike(f"%{specialization}%"))
    if available_only:
        query = query.filter(Doctor.is_on_duty == True, Doctor.current_status == "AVAILABLE")
    return query.all()

@router.patch("/{doctor_id}/status", response_model=DoctorResponse)
async def update_doctor_status(
    doctor_id: int,
    status_in: DoctorStatusUpdate,
    db: Session = Depends(get_db)
):
    doctor = db.query(Doctor).filter(Doctor.id == doctor_id).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")

    if status_in.is_on_duty is not None:
        doctor.is_on_duty = status_in.is_on_duty
    if status_in.current_status is not None:
        doctor.current_status = status_in.current_status

    db.commit()
    db.refresh(doctor)

    # Real-time WebSocket broadcast
    await ws_manager.broadcast_all({
        "event": "DOCTOR_STATUS_UPDATED",
        "data": {
            "doctor_id": doctor.id,
            "hospital_id": doctor.hospital_id,
            "name": doctor.name,
            "specialization": doctor.specialization,
            "is_on_duty": doctor.is_on_duty,
            "current_status": doctor.current_status
        }
    })

    return doctor
