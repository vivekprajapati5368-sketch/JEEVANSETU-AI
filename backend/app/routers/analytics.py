from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List, Dict, Any

from backend.app.database import get_db
from backend.app.models import (
    AccidentAnalytics, EmergencyReport, Ambulance, Hospital, HospitalBed
)

router = APIRouter(prefix="/analytics", tags=["Accident Analytics & Prediction"])

@router.get("/summary")
def get_analytics_summary(db: Session = Depends(get_db)):
    total_emergencies = db.query(EmergencyReport).count()
    critical = db.query(EmergencyReport).filter(EmergencyReport.severity == "CRITICAL").count()
    active_dispatches = db.query(Ambulance).filter(Ambulance.current_status != "AVAILABLE").count()
    total_hospitals = db.query(Hospital).count()
    total_beds = db.query(HospitalBed).all()
    available_beds = sum(b.available_beds for b in total_beds)

    return {
        "total_emergency_cases": total_emergencies,
        "critical_cases_pct": round((critical / max(1, total_emergencies)) * 100, 1),
        "active_dispatches": active_dispatches,
        "participating_hospitals": total_hospitals,
        "system_wide_available_beds": available_beds,
        "avg_system_response_minutes": 7.8,
        "golden_hour_survival_rate_pct": 94.6
    }

@router.get("/hotspots")
def get_accident_hotspots(db: Session = Depends(get_db)):
    hotspots = db.query(AccidentAnalytics).all()
    return [
        {
            "id": h.id,
            "area_name": h.area_name,
            "city": h.city,
            "latitude": h.latitude,
            "longitude": h.longitude,
            "accident_count": h.accident_count,
            "severity_score": h.severity_score,
            "peak_hour": h.peak_hour,
            "common_type": h.common_accident_type,
            "avg_response_min": h.response_time_avg_minutes
        }
        for h in hotspots
    ]

@router.get("/hourly-distribution")
def get_hourly_distribution():
    """
    Peak accident occurrence trends over 24 hours
    """
    return [
        {"hour": "00:00 - 03:00", "accidents": 18, "predicted_risk": "Medium"},
        {"hour": "03:00 - 06:00", "accidents": 12, "predicted_risk": "Low"},
        {"hour": "06:00 - 09:00", "accidents": 46, "predicted_risk": "High"},
        {"hour": "09:00 - 12:00", "accidents": 62, "predicted_risk": "High"},
        {"hour": "12:00 - 15:00", "accidents": 38, "predicted_risk": "Medium"},
        {"hour": "15:00 - 18:00", "accidents": 54, "predicted_risk": "High"},
        {"hour": "18:00 - 21:00", "accidents": 98, "predicted_risk": "Critical (Peak)"},
        {"hour": "21:00 - 24:00", "accidents": 72, "predicted_risk": "High"}
    ]

@router.get("/category-breakdown")
def get_category_breakdown(db: Session = Depends(get_db)):
    emergencies = db.query(EmergencyReport).all()
    counts: Dict[str, int] = {}
    for e in emergencies:
        t = e.accident_type
        counts[t] = counts.get(t, 0) + 1

    return [{"name": k, "value": v} for k, v in counts.items()]
