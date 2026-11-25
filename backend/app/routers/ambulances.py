from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from typing import List, Optional
import datetime
import asyncio

from backend.app.database import get_db
from backend.app.models import Ambulance, AmbulanceStatus, AmbulanceLocation, EmergencyReport
from backend.app.schemas import (
    AmbulanceResponse, AmbulanceLocationUpdate, AmbulanceStatusUpdate
)
from backend.app.routers.hospitals import haversine_km
from backend.app.services.websocket_manager import ws_manager

router = APIRouter(prefix="/ambulances", tags=["Ambulances & Fleet Dispatch"])

@router.get("", response_model=List[AmbulanceResponse])
def list_ambulances(
    lat: Optional[float] = None,
    lng: Optional[float] = None,
    status: Optional[AmbulanceStatus] = None,
    hospital_id: Optional[int] = None,
    ambulance_type: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(Ambulance)
    if status:
        query = query.filter(Ambulance.current_status == status)
    if hospital_id:
        query = query.filter(Ambulance.hospital_id == hospital_id)
    if ambulance_type:
        query = query.filter(Ambulance.ambulance_type.ilike(f"%{ambulance_type}%"))

    ambulances = query.all()
    results = []
    for amb in ambulances:
        dist = haversine_km(lat, lng, amb.current_lat, amb.current_lng) if (lat is not None and lng is not None) else None
        resp = AmbulanceResponse.model_validate(amb)
        resp.distance_km = dist
        results.append(resp)

    if lat is not None and lng is not None:
        results.sort(key=lambda x: x.distance_km if x.distance_km is not None else 999999)
    return results

@router.get("/fleet-summary")
def get_fleet_summary(db: Session = Depends(get_db)):
    ambulances = db.query(Ambulance).all()
    total = len(ambulances)
    available = len([a for a in ambulances if a.current_status == AmbulanceStatus.AVAILABLE])
    assigned = len([a for a in ambulances if a.current_status in [
        AmbulanceStatus.ASSIGNED, AmbulanceStatus.ON_THE_WAY, AmbulanceStatus.REACHED_PATIENT
    ]])
    transporting = len([a for a in ambulances if a.current_status in [
        AmbulanceStatus.PATIENT_PICKED_UP, AmbulanceStatus.ON_THE_WAY_TO_HOSPITAL, AmbulanceStatus.REACHED_HOSPITAL
    ]])

    return {
        "total_ambulances": total,
        "available_ambulances": available,
        "active_dispatched": assigned + transporting,
        "transporting_to_hospital": transporting,
        "fleet_utilization_pct": round(((total - available) / max(1, total)) * 100, 1)
    }

@router.get("/{ambulance_id}", response_model=AmbulanceResponse)
def get_ambulance(ambulance_id: int, db: Session = Depends(get_db)):
    ambulance = db.query(Ambulance).filter(Ambulance.id == ambulance_id).first()
    if not ambulance:
        raise HTTPException(status_code=404, detail="Ambulance not found")
    return ambulance

@router.patch("/{ambulance_id}/location", response_model=AmbulanceResponse)
async def update_ambulance_location(
    ambulance_id: int,
    loc_in: AmbulanceLocationUpdate,
    db: Session = Depends(get_db)
):
    ambulance = db.query(Ambulance).filter(Ambulance.id == ambulance_id).first()
    if not ambulance:
        raise HTTPException(status_code=404, detail="Ambulance not found")

    ambulance.current_lat = loc_in.latitude
    ambulance.current_lng = loc_in.longitude
    ambulance.speed_kmh = loc_in.speed
    ambulance.updated_at = datetime.datetime.utcnow()

    # Save to history breadcrumbs
    loc = AmbulanceLocation(
        ambulance_id=ambulance.id,
        latitude=loc_in.latitude,
        longitude=loc_in.longitude,
        speed=loc_in.speed,
        heading=loc_in.heading
    )
    db.add(loc)
    db.commit()
    db.refresh(ambulance)

    # Broadcast location to live map subscribers
    await ws_manager.broadcast_all({
        "event": "AMBULANCE_GPS_UPDATE",
        "data": {
            "ambulance_id": ambulance.id,
            "vehicle_number": ambulance.vehicle_number,
            "latitude": ambulance.current_lat,
            "longitude": ambulance.current_lng,
            "speed_kmh": ambulance.speed_kmh,
            "status": ambulance.current_status.value
        }
    })

    return ambulance

@router.patch("/{ambulance_id}/status", response_model=AmbulanceResponse)
async def update_ambulance_status(
    ambulance_id: int,
    status_in: AmbulanceStatusUpdate,
    db: Session = Depends(get_db)
):
    ambulance = db.query(Ambulance).filter(Ambulance.id == ambulance_id).first()
    if not ambulance:
        raise HTTPException(status_code=404, detail="Ambulance not found")

    ambulance.current_status = status_in.current_status
    ambulance.updated_at = datetime.datetime.utcnow()
    db.commit()
    db.refresh(ambulance)

    # Broadcast status change
    await ws_manager.broadcast_all({
        "event": "AMBULANCE_STATUS_UPDATE",
        "data": {
            "ambulance_id": ambulance.id,
            "vehicle_number": ambulance.vehicle_number,
            "status": ambulance.current_status.value,
            "notes": status_in.notes
        }
    })

    return ambulance

async def run_gps_simulation(
    ambulance_id: int,
    target_lat: float,
    target_lng: float,
    start_lat: Optional[float] = None,
    start_lng: Optional[float] = None
):
    """
    Asynchronous GPS progression: smoothly shifts coordinates towards destination
    and broadcasts every 1.5 seconds via WebSockets.
    """
    from backend.app.database import SessionLocal
    db = SessionLocal()
    try:
        amb = db.query(Ambulance).filter(Ambulance.id == ambulance_id).first()
        if not amb:
            return

        orig_lat = start_lat if start_lat is not None else amb.current_lat
        orig_lng = start_lng if start_lng is not None else amb.current_lng
        steps = 10
        for i in range(1, steps + 1):
            await asyncio.sleep(1.5)
            fraction = i / steps
            curr_lat = orig_lat + (target_lat - orig_lat) * fraction
            curr_lng = orig_lng + (target_lng - orig_lng) * fraction
            speed = 52.0 if i < steps else 0.0

            amb.current_lat = round(curr_lat, 6)
            amb.current_lng = round(curr_lng, 6)
            amb.speed_kmh = speed
            amb.updated_at = datetime.datetime.utcnow()
            db.commit()

            await ws_manager.broadcast_all({
                "event": "AMBULANCE_GPS_UPDATE",
                "data": {
                    "ambulance_id": amb.id,
                    "vehicle_number": amb.vehicle_number,
                    "latitude": amb.current_lat,
                    "longitude": amb.current_lng,
                    "speed_kmh": speed,
                    "status": amb.current_status.value,
                    "step": i,
                    "total_steps": steps
                }
            })
    finally:
        db.close()

@router.post("/{ambulance_id}/simulate-route")
async def trigger_route_simulation(
    ambulance_id: int,
    target_lat: float,
    target_lng: float,
    background_tasks: BackgroundTasks,
    start_lat: Optional[float] = None,
    start_lng: Optional[float] = None,
    db: Session = Depends(get_db)
):
    """
    Simulates real-time ambulance GPS movement along coordinates for testing & demo.
    """
    ambulance = db.query(Ambulance).filter(Ambulance.id == ambulance_id).first()
    if not ambulance:
        raise HTTPException(status_code=404, detail="Ambulance not found")

    if start_lat is not None and start_lng is not None:
        ambulance.current_lat = start_lat
        ambulance.current_lng = start_lng
    ambulance.current_status = AmbulanceStatus.ON_THE_WAY
    ambulance.speed_kmh = 48.0
    ambulance.updated_at = datetime.datetime.utcnow()
    db.commit()

    background_tasks.add_task(
        run_gps_simulation,
        ambulance_id,
        target_lat,
        target_lng,
        start_lat,
        start_lng,
    )
    return {"status": "Route simulation started in background", "target": {"lat": target_lat, "lng": target_lng}}
