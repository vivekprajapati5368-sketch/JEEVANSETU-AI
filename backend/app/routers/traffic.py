from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
import datetime

from backend.app.database import get_db
from backend.app.models import TrafficAlert, Ambulance, Hospital, EmergencyReport
from backend.app.schemas import TrafficAlertResponse, TrafficClearanceUpdate
from backend.app.services.websocket_manager import ws_manager

router = APIRouter(prefix="/traffic", tags=["Smart Traffic & Green Corridors"])

@router.get("/alerts", response_model=List[TrafficAlertResponse])
def get_traffic_alerts(
    status: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(TrafficAlert)
    if status:
        query = query.filter(TrafficAlert.signal_clearance_status == status)
    return query.order_by(TrafficAlert.created_at.desc()).limit(30).all()

@router.patch("/alerts/{alert_id}/clearance", response_model=TrafficAlertResponse)
async def update_traffic_clearance(
    alert_id: int,
    clear_in: TrafficClearanceUpdate,
    db: Session = Depends(get_db)
):
    """
    Simulated Green Corridor clearance: Traffic police officer sets signals to green
    along the ambulance's route to the destination hospital.
    """
    alert = db.query(TrafficAlert).filter(TrafficAlert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Traffic alert not found")

    alert.signal_clearance_status = clear_in.signal_clearance_status
    if clear_in.traffic_officer_notes:
        alert.traffic_officer_notes = clear_in.traffic_officer_notes
    alert.acknowledged_at = datetime.datetime.utcnow()

    db.commit()
    db.refresh(alert)

    # Real-time WebSocket broadcast
    await ws_manager.broadcast_all({
        "event": "GREEN_CORRIDOR_UPDATED",
        "data": {
            "alert_id": alert.id,
            "ambulance_id": alert.ambulance_id,
            "signal_clearance_status": alert.signal_clearance_status,
            "notes": alert.traffic_officer_notes
        }
    })

    return alert
