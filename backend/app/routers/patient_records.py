from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from backend.app.database import get_db
from backend.app.models import PatientEmergencyRecord, EmergencyReport, User
from backend.app.schemas import PatientRecordCreate, PatientRecordResponse
from backend.app.security import get_current_user

router = APIRouter(prefix="/patient-records", tags=["Digital Emergency Patient Records"])

@router.get("", response_model=List[PatientRecordResponse])
def list_records(db: Session = Depends(get_db)):
    return db.query(PatientEmergencyRecord).order_by(PatientEmergencyRecord.created_at.desc()).all()

@router.get("/{emergency_id}", response_model=List[PatientRecordResponse])
def get_records_by_emergency(emergency_id: int, db: Session = Depends(get_db)):
    return db.query(PatientEmergencyRecord).filter(
        PatientEmergencyRecord.emergency_id == emergency_id
    ).all()

@router.post("", response_model=PatientRecordResponse)
def create_patient_record(
    record_in: PatientRecordCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    emergency = db.query(EmergencyReport).filter(EmergencyReport.id == record_in.emergency_id).first()
    if not emergency:
        raise HTTPException(status_code=404, detail="Associated emergency not found")

    record = PatientEmergencyRecord(
        emergency_id=record_in.emergency_id,
        hospital_id=record_in.hospital_id,
        patient_name=record_in.patient_name or "Unidentified Trauma Patient",
        age=record_in.age,
        gender=record_in.gender,
        blood_group=record_in.blood_group,
        reported_injuries=record_in.reported_injuries,
        vitals_summary=record_in.vitals_summary,
        initial_treatment_notes=record_in.initial_treatment_notes,
        attending_doctor_name=record_in.attending_doctor_name or (current_user.full_name if current_user else "ER Physician"),
        status=record_in.status
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record
