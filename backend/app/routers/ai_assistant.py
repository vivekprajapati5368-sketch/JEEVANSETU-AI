from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import Dict, Any, List
import math

from backend.app.database import get_db
from backend.app.models import Hospital, HospitalBed, Doctor, BedCategory
from backend.app.schemas import VoiceIntakeRequest, TriageResult
from backend.app.services.nlp_emergency import emergency_nlp
from backend.app.services.ml_predictor import ml_predictor

router = APIRouter(prefix="/ai", tags=["AI Emergency Assistant & Triage"])

def haversine_km(lat1, lon1, lat2, lon2):
    R = 6371.0
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = math.sin(dlat / 2)**2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2)**2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return round(R * c, 2)

@router.post("/voice-triage", response_model=TriageResult)
def voice_triage_intake(intake: VoiceIntakeRequest):
    """
    Intelligently analyzes spoken or typed emergency transcripts in Hindi, English, or Bengali.
    Extracts urgency, injury count, triage score, required specialists, and bystander first-aid.
    """
    if not intake.transcript or len(intake.transcript.strip()) < 3:
        raise HTTPException(status_code=400, detail="Transcript is too short or empty")

    analysis = emergency_nlp.analyze_emergency_voice(intake.transcript, intake.language)
    return analysis

@router.post("/recommend-hospital")
def recommend_hospital(
    latitude: float,
    longitude: float,
    emergency_type: str = "Road Accident",
    severity: str = "CRITICAL",
    db: Session = Depends(get_db)
):
    """
    AI-driven multi-criteria decision algorithm:
    Evaluates:
    1. Distance & Travel Time (Haversine + ML ETA)
    2. ICU & Trauma Center verification
    3. Emergency & ICU Bed Availability
    4. Relevant on-duty specialists
    Returns sorted hospitals with clear clinical justifications.
    """
    hospitals = db.query(Hospital).all()
    recommendations = []

    for h in hospitals:
        dist = haversine_km(latitude, longitude, h.latitude, h.longitude)
        eta = ml_predictor.predict_eta(dist, 1, severity)

        # Beds
        icu_beds = db.query(HospitalBed).filter(
            HospitalBed.hospital_id == h.id,
            HospitalBed.bed_category == BedCategory.ICU
        ).first()
        icu_avail = icu_beds.available_beds if icu_beds else 0

        er_beds = db.query(HospitalBed).filter(
            HospitalBed.hospital_id == h.id,
            HospitalBed.bed_category == BedCategory.EMERGENCY
        ).first()
        er_avail = er_beds.available_beds if er_beds else 0

        # Doctors
        on_duty_docs = db.query(Doctor).filter(
            Doctor.hospital_id == h.id,
            Doctor.is_on_duty == True,
            Doctor.current_status == "AVAILABLE"
        ).count()

        # Scoring algorithm (higher is better, max 100)
        # Distance weight: closer gets up to 40 pts
        dist_score = max(0.0, 40.0 - (dist * 2.0))
        # ICU availability: up to 25 pts
        icu_score = min(25.0, icu_avail * 5.0)
        # ER capacity: up to 20 pts
        er_score = min(20.0, er_avail * 3.0)
        # On-duty specialist presence: up to 15 pts
        doc_score = min(15.0, on_duty_docs * 3.0)

        total_match_score = round(dist_score + icu_score + er_score + doc_score, 1)

        reasons = []
        if dist < 6.0:
            reasons.append(f"Fastest response window: {dist} km (~{int(eta)} min)")
        if icu_avail > 0:
            reasons.append(f"{icu_avail} ICU critical care beds ready")
        if h.is_trauma_center:
            reasons.append("Designated Level-1 Trauma Emergency Center")
        if on_duty_docs >= 2:
            reasons.append(f"{on_duty_docs} emergency physicians currently on duty")

        recommendations.append({
            "hospital_id": h.id,
            "hospital_name": h.name,
            "hospital_type": h.hospital_type,
            "address": h.address,
            "distance_km": dist,
            "estimated_eta_minutes": int(eta),
            "match_score": total_match_score,
            "is_trauma_center": h.is_trauma_center,
            "available_icu_beds": icu_avail,
            "available_er_beds": er_avail,
            "on_duty_specialists": on_duty_docs,
            "recommendation_reasons": reasons
        })

    recommendations.sort(key=lambda x: x["match_score"], reverse=True)
    return recommendations
