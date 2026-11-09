from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
import datetime

from backend.app.database import get_db
from backend.app.models import HospitalBed, Hospital, BedCategory
from backend.app.schemas import HospitalBedResponse, BedUpdate
from backend.app.services.websocket_manager import ws_manager

router = APIRouter(prefix="/beds", tags=["Hospital Bed Availability"])

@router.get("", response_model=List[HospitalBedResponse])
def get_all_beds(
    category: Optional[BedCategory] = None,
    hospital_id: Optional[int] = None,
    db: Session = Depends(get_db)
):
    query = db.query(HospitalBed)
    if category:
        query = query.filter(HospitalBed.bed_category == category)
    if hospital_id:
        query = query.filter(HospitalBed.hospital_id == hospital_id)
    return query.all()

@router.get("/summary")
def get_bed_summary(db: Session = Depends(get_db)):
    beds = db.query(HospitalBed).all()
    total = sum(b.total_beds for b in beds)
    occupied = sum(b.occupied_beds for b in beds)
    reserved = sum(b.reserved_beds for b in beds)
    available = sum(b.available_beds for b in beds)

    # Breakdown by category
    by_category = {}
    for cat in BedCategory:
        cat_beds = [b for b in beds if b.bed_category == cat]
        by_category[cat.value] = {
            "total": sum(b.total_beds for b in cat_beds),
            "available": sum(b.available_beds for b in cat_beds),
            "occupied": sum(b.occupied_beds for b in cat_beds)
        }

    return {
        "total_beds": total,
        "available_beds": available,
        "occupied_beds": occupied,
        "reserved_beds": reserved,
        "occupancy_rate_pct": round((occupied / max(1, total)) * 100, 1),
        "by_category": by_category
    }

@router.patch("/{bed_id}", response_model=HospitalBedResponse)
async def update_bed_inventory(
    bed_id: int,
    bed_in: BedUpdate,
    db: Session = Depends(get_db)
):
    bed = db.query(HospitalBed).filter(HospitalBed.id == bed_id).first()
    if not bed:
        raise HTTPException(status_code=404, detail="Bed record not found")

    if bed_in.occupied_beds is not None:
        bed.occupied_beds = max(0, bed_in.occupied_beds)
    if bed_in.reserved_beds is not None:
        bed.reserved_beds = max(0, bed_in.reserved_beds)
    
    # Calculate available
    bed.available_beds = max(0, bed.total_beds - bed.occupied_beds - bed.reserved_beds)
    bed.last_updated = datetime.datetime.utcnow()
    db.commit()
    db.refresh(bed)

    # Real-time WebSocket broadcast
    await ws_manager.broadcast_all({
        "event": "BED_INVENTORY_UPDATED",
        "data": {
            "bed_id": bed.id,
            "hospital_id": bed.hospital_id,
            "category": bed.bed_category.value,
            "available_beds": bed.available_beds,
            "occupied_beds": bed.occupied_beds
        }
    })

    return bed
