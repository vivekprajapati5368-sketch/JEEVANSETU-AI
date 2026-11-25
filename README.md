# JEEVANSETU AI (जीवनसेतु AI)

> **"EVERY SECOND MATTERS. EVERY LIFE COUNTS."**

**AI-Powered Integrated Emergency Healthcare, Ambulance Tracking, Smart Hospital Management & Public Emergency Response System**

---

## 🚑 Project Overview

**JEEVANSETU AI** is a comprehensive, production-grade emergency healthcare web platform designed to eliminate the critical coordination bottlenecks responsible for preventable mortality during the medical **"Golden Hour"**.

It seamlessly interconnects:
1. **Public Citizens & Accident Victims**
2. **Ambulance Paramedics & Fleet Dispatchers**
3. **Emergency Hospital Administration & Triage Teams**
4. **On-Duty Trauma Specialists & Surgeons**
5. **Regional Blood Transfusion Banks**
6. **Traffic Police Command & Green Corridor Controllers**
7. **National Emergency Super Administrators**

---

## ⚡ The Integrated Golden Hour Lifecycle

```mermaid
flowchart LR
    A["🚨 Incident Report / Voice SOS"] --> B["⚡ ML Triage & Severity Score"]
    B --> C["🚑 Closest Ambulance Dispatched"]
    C --> D["🛰️ Live GPS & Traffic Green Corridor"]
    D --> E["🏥 Hospital Pre-Arrival Notification"]
    E --> F["👨‍⚕️ Trauma Team & Resuscitation Ready"]
    F --> G["🏥 Zero-Wait Patient Handover & Treatment"]
```

---

## 🌟 Key Functional Modules

### 1. One-Tap Public Emergency SOS
- Instant reporting without mandatory registration or passwords.
- Gathers accident category, automatic high-precision GPS geolocation, injury counts, and witness notes.
- Embedded direct dialer for India's official **112 Universal Emergency Helpline**.
- Post-submission live incident status tracking with unique code (`SOS-2026-XXXX`).

### 2. Multi-Lingual AI Voice Emergency Assistant
- Native browser speech recognition supporting **हिन्दी (Hindi)**, **বাংলা (Bengali)**, and **English**.
- Intelligent clinical NLP parser extracts accident severity, injury counts, and required hospital departments.
- Delivers immediate life-saving bystander first-aid instructions while the ambulance is en route.

### 3. Live Ambulance GPS Tracking & Route Simulation
- Real-time OpenStreetMap telemetry displaying ambulance coordinates, speed, and fuel level.
- Status lifecycle: `ASSIGNED` ➔ `ON THE WAY` ➔ `REACHED PATIENT` ➔ `PATIENT PICKED UP` ➔ `ON THE WAY TO HOSPITAL` ➔ `REACHED HOSPITAL`.
- Built-in **Route Simulator** allowing one-click progression for testing and demonstrations.

### 4. Nearby Hospital & Level-1 Trauma Finder
- Sorts accredited hospitals by accurate Haversine distance from the user's current GPS position.
- Filters for Level-1 Trauma Centers, ICU facilities, and 24x7 blood banks.
- Direct contact hotlines for hospital emergency reception desks.

### 5. Hospital Bed Availability Management
- Tracks bed capacity across 7 critical care wards: **General Ward, Emergency Beds, ICU, NICU, PICU, Trauma Beds, and Special Beds**.
- Real-time updates pushed through WebSockets whenever beds are occupied, released, or reserved for inbound patients.

### 6. Regional Blood Bank Inventory Matrix
- Tracks available units for all 8 blood groups: **A+, A-, B+, B-, AB+, AB-, O+, O-**.
- Verified government-licensed transfusion centers across major regional emergency hubs.

### 7. Emergency Doctor Duty Roster
- Comprehensive roster of on-call emergency physicians, trauma surgeons, cardiologists, and neurosurgeons.
- Verified medical registration numbers with one-click emergency paging.

### 8. Hospital Staff Pre-Arrival Alert
- Automatically notifies hospital emergency departments when an ambulance destination is confirmed.
- 7-step ER preparation protocol: `STAFF_ALERTED` ➔ `DOCTOR_ACKNOWLEDGED` ➔ `BED_PREPARATION` ➔ `EMERGENCY_TEAM_READY` ➔ `PATIENT_ARRIVED` ➔ `TREATMENT_STARTED`.

### 9. Traffic Police & Green Corridor Management
- Specialized traffic police terminal monitoring active emergency transit routes.
- Simulated and API-ready Green Corridor controls allowing traffic command to clear junction signals along the route.

### 10. Accident Analytics & Scikit-Learn Prediction
- Interactive heatmaps and risk density tables highlighting high-frequency accident corridors (Ring Road, NH-48, Mukarba Chowk).
- Hourly collision trends and response time distribution graphs powered by Recharts.

### 11. Digital Emergency Patient Records (EHR)
- ABDM-ready emergency health records tracking in-transit vitals (BP, Heart Rate, SpO2), physical injuries, and attending physician notes.

---

## 🛠️ Technology Stack & Zero-Cost Architecture

- **Frontend**: React 18, Vite, TypeScript, Tailwind CSS, Leaflet, OpenStreetMap, Recharts, Lucide React.
- **Backend**: Python 3.12, FastAPI, WebSockets, SQLAlchemy ORM, Pydantic v2, Scikit-learn, Bcrypt, PyJWT.
- **Database**: Dual-engine SQLAlchemy supporting local zero-config SQLite (`jeevansetu.db`) and production PostgreSQL (Neon, Supabase, Render).
- **APIs**: 100% Free & Open-Source (OpenStreetMap, Browser Geolocation API, Web Speech API). No paid credit-card dependencies.

---

## 🚀 Quick Start Guide

### 1. Start the Backend Server:
```bash
# Activate virtual environment
.\backend\venv\Scripts\activate

# Run automated tests
pytest backend/tests/

# Launch FastAPI server
uvicorn backend.app.main:app --host 0.0.0.0 --port 8000
```
API Documentation will be available at: `http://localhost:8000/docs`

### 2. Start the Frontend Server:
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## 🔑 Pre-Seeded Instant Demo Accounts

Use standard password: **`Password@123`** (or click **"Demo Login"** in the top navigation bar):

- **Super Administrator**: `admin@jeevansetu.gov.in`
- **Hospital Administrator (AIIMS)**: `hospital@aiims.gov.in`
- **Senior ER Doctor (Dr. Sharma)**: `doctor.sharma@aiims.gov.in`
- **Triage Nurse (Sister Anita)**: `nurse.anita@aiims.gov.in`
- **Ambulance Paramedic**: `operator@jeevansetu.gov.in`
- **Traffic Police Command**: `traffic@delhipolice.gov.in`
- **Registered Citizen**: `citizen@gmail.com`

---

## 📄 Documentation Reports

- **[API Integration Report](file:///c:/Users/Vivek/Desktop/JEEVANSETU%20AI/API_INTEGRATION_REPORT.md)**: Zero-cost API evaluation and security audit.
- **[Testing Report](file:///c:/Users/Vivek/Desktop/JEEVANSETU%20AI/TESTING_REPORT.md)**: Automated test suite verification & 100% pass record.
- **[Installation Guide](file:///c:/Users/Vivek/Desktop/JEEVANSETU%20AI/INSTALLATION_GUIDE.md)**: Local developer setup instructions.
- **[Deployment Guide](DEPLOYMENT_GUIDE.md)**: Production cloud deployment to GitHub Pages and Render.
- **[GitHub Deployment Guide](GITHUB_DEPLOYMENT_GUIDE.md)**: Step-by-step GitHub Actions CI/CD & Pages setup.
- **[Known Limitations Report](file:///c:/Users/Vivek/Desktop/JEEVANSETU%20AI/KNOWN_LIMITATIONS_REPORT.md)**: Municipal ATCS and hardware considerations.
- **[Future Mobile App Plan](file:///c:/Users/Vivek/Desktop/JEEVANSETU%20AI/FUTURE_MOBILE_APP_PLAN.md)**: Native Android & iOS roadmap.

---

**JEEVANSETU AI** — *Autonomous Public Welfare Emergency Healthcare Response System.*
