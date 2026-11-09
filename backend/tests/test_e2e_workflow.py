import pytest
from fastapi.testclient import TestClient
from backend.app.main import app
from backend.app.database import engine, Base, SessionLocal
from backend.app.seed_data import seed_database

Base.metadata.create_all(bind=engine)
db = SessionLocal()
seed_database(db)
db.close()

client = TestClient(app)

def test_complete_emergency_lifecycle():
    # 1. Citizen posts emergency report
    sos_payload = {
        "caller_name": "Suresh Raina",
        "caller_phone": "+91-9811223344",
        "accident_type": "Car Accident",
        "severity": "CRITICAL",
        "injured_count": 2,
        "description": "Vehicle crashed into highway divider near Dhaula Kuan. Passengers unconscious.",
        "latitude": 28.5950,
        "longitude": 77.1650,
        "address": "Dhaula Kuan Junction, New Delhi"
    }
    sos_res = client.post("/api/emergencies", json=sos_payload)
    assert sos_res.status_code == 200
    emergency = sos_res.json()
    assert emergency["emergency_code"].startswith("SOS-")
    emergency_id = emergency["id"]

    # 2. Get available ambulances and hospitals
    amb_res = client.get("/api/ambulances?status=AVAILABLE")
    assert amb_res.status_code == 200
    ambulances = amb_res.json()
    assert len(ambulances) > 0
    assigned_amb = ambulances[0]

    hosp_res = client.get("/api/hospitals")
    assert hosp_res.status_code == 200
    hospitals = hosp_res.json()
    assert len(hospitals) > 0
    assigned_hosp = hospitals[0]

    # 3. Dispatch ambulance
    dispatch_payload = {
        "ambulance_id": assigned_amb["id"],
        "hospital_id": assigned_hosp["id"],
        "notes": "ALS unit dispatched with cervical stabilization kits."
    }
    disp_res = client.post(f"/api/emergencies/{emergency_id}/dispatch", json=dispatch_payload)
    assert disp_res.status_code == 200
    dispatched_em = disp_res.json()
    assert dispatched_em["status"] == "DISPATCHED"

    # 4. Verify Hospital Staff Pre-Alert was automatically generated
    notif_res = client.get(f"/api/hospitals/{assigned_hosp['id']}/notifications")
    assert notif_res.status_code == 200
    notifs = notif_res.json()
    assert any(n["emergency_id"] == emergency_id for n in notifs)
    matching_notif = next(n for n in notifs if n["emergency_id"] == emergency_id)
    assert "STAFF_ALERTED" in matching_notif["preparation_status"]

    # 5. ER Doctor advances preparation state
    prep_payload = {
        "preparation_status": "DOCTOR_ACKNOWLEDGED",
        "acknowledged_by_doctor": "Dr. Rajiv Sharma"
    }
    prep_res = client.patch(f"/api/hospitals/notifications/{matching_notif['id']}/prep", json=prep_payload)
    assert prep_res.status_code == 200
    assert prep_res.json()["preparation_status"] == "DOCTOR_ACKNOWLEDGED"

    # 6. Verify Traffic Police Alert was automatically generated
    traffic_res = client.get("/api/traffic/alerts")
    assert traffic_res.status_code == 200
    alerts = traffic_res.json()
    assert any(a["emergency_id"] == emergency_id for a in alerts)
    matching_alert = next(a for a in alerts if a["emergency_id"] == emergency_id)

    # 7. Traffic Police activates Green Corridor
    clearance_payload = {
        "signal_clearance_status": "GREEN_CORRIDOR_ACTIVE",
        "traffic_officer_notes": "All signals cleared on Ring Road stretch."
    }
    clear_res = client.patch(f"/api/traffic/alerts/{matching_alert['id']}/clearance", json=clearance_payload)
    assert clear_res.status_code == 200
    assert clear_res.json()["signal_clearance_status"] == "GREEN_CORRIDOR_ACTIVE"

    # 8. Paramedic updates GPS location
    loc_payload = {
        "latitude": 28.5800,
        "longitude": 77.1900,
        "speed": 55.0,
        "heading": 120.0
    }
    loc_res = client.patch(f"/api/ambulances/{assigned_amb['id']}/location", json=loc_payload)
    assert loc_res.status_code == 200
    assert loc_res.json()["speed_kmh"] == 55.0

    # 9. Paramedic creates in-transit Patient Emergency Record
    patient_payload = {
        "emergency_id": emergency_id,
        "hospital_id": assigned_hosp["id"],
        "patient_name": "Rohan Verma",
        "age": 28,
        "gender": "Male",
        "blood_group": "B+",
        "reported_injuries": "Concussion, dislocated right shoulder",
        "vitals_summary": "BP: 125/82, HR: 92 bpm, SpO2: 97%",
        "initial_treatment_notes": "Collar applied, IV saline running.",
        "attending_doctor_name": "Dr. Rajiv Sharma",
        "status": "TRANSPORTING"
    }
    pat_res = client.post("/api/patient-records", json=patient_payload)
    assert pat_res.status_code == 200
    assert pat_res.json()["patient_name"] == "Rohan Verma"

    # 10. Ambulance arrives and emergency status moves to RESOLVED
    res_status = client.patch(f"/api/emergencies/{emergency_id}/status", json={"status": "RESOLVED", "notes": "Patient handed over to ER Trauma Bay"})
    assert res_status.status_code == 200
    assert res_status.json()["status"] == "RESOLVED"
