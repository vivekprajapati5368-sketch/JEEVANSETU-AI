from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
import datetime

from backend.app.database import get_db
from backend.app.models import BloodBank, BloodInventory
from backend.app.schemas import BloodBankResponse, BloodInventoryUpdate, BloodInventoryItem
from backend.app.services.websocket_manager import ws_manager

router = APIRouter(prefix="/blood", tags=["Blood Banks & Inventory"])

@router.get("/banks", response_model=List[BloodBankResponse])
def get_blood_banks(
    blood_group: Optional[str] = None,
    city: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(BloodBank).filter(BloodBank.is_active == True)
    banks = query.all()

    if blood_group:
        # Filter to banks that have at least 1 unit of requested blood group
        bg_upper = blood_group.strip().upper()
        filtered = []
        for b in banks:
            inv = [i for i in b.inventory if i.blood_group.upper() == bg_upper and i.units_available > 0]
            if inv:
                filtered.append(b)
        return filtered

    return banks

@router.get("/inventory-summary")
def get_blood_summary(db: Session = Depends(get_db)):
    all_inv = db.query(BloodInventory).all()
    summary = {}
    standard_groups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]
    for g in standard_groups:
        summary[g] = sum(i.units_available for i in all_inv if i.blood_group == g)

    total_units = sum(summary.values())
    rare_units = summary.get("AB-", 0) + summary.get("O-", 0) + summary.get("B-", 0)

    return {
        "total_units_available": total_units,
        "critical_rare_units": rare_units,
        "blood_groups": summary
    }

@router.patch("/inventory/{inventory_id}", response_model=BloodInventoryItem)
async def update_blood_inventory(
    inventory_id: int,
    inv_in: BloodInventoryUpdate,
    db: Session = Depends(get_db)
):
    inv = db.query(BloodInventory).filter(BloodInventory.id == inventory_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Blood inventory record not found")

    inv.units_available = max(0, inv_in.units_available)
    inv.last_updated = datetime.datetime.utcnow()
    db.commit()
    db.refresh(inv)

    # Real-time WebSocket broadcast
    await ws_manager.broadcast_all({
        "event": "BLOOD_INVENTORY_UPDATED",
        "data": {
            "inventory_id": inv.id,
            "blood_bank_id": inv.blood_bank_id,
            "blood_group": inv.blood_group,
            "units_available": inv.units_available
        }
    })

    return inv
