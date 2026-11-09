import pytest
from fastapi.testclient import TestClient
from backend.app.main import app
from backend.app.database import engine, Base, SessionLocal
from backend.app.seed_data import seed_database

# Ensure database tables exist and are seeded for test runner
Base.metadata.create_all(bind=engine)
db = SessionLocal()
seed_database(db)
db.close()

client = TestClient(app)

def test_root():
    response = client.get("/")
    assert response.status_code == 200
    assert response.json()["status"] == "OPERATIONAL"

def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"

def test_hospitals():
    response = client.get("/api/hospitals")
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 5
    assert any("AIIMS" in h["name"] for h in data)

def test_ambulances():
    response = client.get("/api/ambulances")
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 5

def test_beds_summary():
    response = client.get("/api/beds/summary")
    assert response.status_code == 200
    data = response.json()
    assert data["total_beds"] > 0
    assert data["available_beds"] > 0

def test_blood_summary():
    response = client.get("/api/blood/inventory-summary")
    assert response.status_code == 200
    data = response.json()
    assert "blood_groups" in data
    assert data["total_units_available"] > 0

def test_emergency_sos_submission():
    payload = {
        "caller_name": "Test Good Samaritan",
        "caller_phone": "+91-9999988888",
        "accident_type": "Road Accident",
        "severity": "CRITICAL",
        "injured_count": 2,
        "description": "Two-wheeler collision at Ring Road near Safdarjung",
        "latitude": 28.5700,
        "longitude": 77.2080,
        "address": "Ring Road near Safdarjung Hospital"
    }
    response = client.post("/api/emergencies", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "emergency_code" in data
    assert data["status"] == "PENDING"
    assert data["ai_triage_score"] > 0

def test_ai_voice_triage_hindi():
    payload = {
        "transcript": "मेरा एक्सीडेंट हो गया है रिंग रोड पर, बहुत खून बह रहा है, तुरंत एंबुलेंस भेजो",
        "language": "hi",
        "caller_phone": "9876543210"
    }
    response = client.post("/api/ai/voice-triage", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "accident_type" in data
    assert "criticality_score" in data
    assert len(data["immediate_first_aid"]) > 0

def test_demo_auth_login():
    payload = {
        "email": "admin@jeevansetu.gov.in",
        "password": "Password@123"
    }
    response = client.post("/api/auth/login", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["user"]["role"] == "SUPER_ADMIN"
