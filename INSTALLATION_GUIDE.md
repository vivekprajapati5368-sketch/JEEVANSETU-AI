# JEEVANSETU AI – Local Installation & Setup Guide

**Project**: JEEVANSETU AI  
**Repository**: `c:\Users\Vivek\Desktop\JEEVANSETU AI`  
**Supported OS**: Windows, macOS, Linux  

---

## 1. Prerequisites

Ensure you have the following installed on your machine:
- **Node.js**: v18.0.0 or later (v24.20.0 verified)
- **npm**: v9.0.0 or later (v11.19.0 verified)
- **Python**: 3.10, 3.11, or 3.12 (3.12.10 verified)
- **Git**: Installed and available in your terminal PATH

---

## 2. Quick Setup (Step-by-Step)

### Step A: Set Up the Backend

1. Open your terminal in the project root directory:
   ```bash
   cd "c:\Users\Vivek\Desktop\JEEVANSETU AI"
   ```

2. Create a Python virtual environment:
   ```bash
   python -m venv backend/venv
   ```

3. Activate the virtual environment:
   - **Windows PowerShell**:
     ```powershell
     .\backend\venv\Scripts\Activate.ps1
     ```
   - **macOS / Linux**:
     ```bash
     source backend/venv/bin/activate
     ```

4. Install backend dependencies:
   ```bash
   pip install -r backend/requirements.txt
   ```

5. Run automated tests to verify the setup:
   ```bash
   pytest backend/tests/
   ```

6. Start the FastAPI backend server:
   ```bash
   uvicorn backend.app.main:app --host 0.0.0.0 --port 8000 --reload
   ```
   > The database (`jeevansetu.db`) will be automatically created and populated with demo hospitals, ambulances, doctors, beds, and demo accounts on first launch!

---

### Step B: Set Up the Frontend

1. In a new terminal window, navigate to the frontend folder:
   ```bash
   cd "c:\Users\Vivek\Desktop\JEEVANSETU AI\frontend"
   ```

2. Install npm dependencies:
   ```bash
   npm install
   ```

3. Start the Vite development server:
   ```bash
   npm run dev
   ```

4. Open your browser and navigate to:
   ```
   http://localhost:5173
   ```

---

## 3. Pre-Seeded Demo Accounts for Instant Testing

All pre-seeded demo accounts use the standard password: `Password@123`

| Role | Email | Password | Access Capabilities |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `admin@jeevansetu.gov.in` | `Password@123` | Master control command, audit logs, system-wide metrics |
| **Hospital Admin** | `hospital@aiims.gov.in` | `Password@123` | AIIMS ER terminal, staff alerts, bed reservations |
| **ER Doctor** | `doctor.sharma@aiims.gov.in` | `Password@123` | Inbound trauma alerts, duty roster, patient admission |
| **Triage Nurse** | `nurse.anita@aiims.gov.in` | `Password@123` | ER triage bay bed management |
| **Ambulance Operator** | `operator@jeevansetu.gov.in` | `Password@123` | Active dispatches, in-transit vitals logging, route simulation |
| **Traffic Police** | `traffic@delhipolice.gov.in` | `Password@123` | Green corridor route clearance, junction override |
| **Registered Citizen** | `citizen@gmail.com` | `Password@123` | Emergency history, incident reporting |

> **Note**: You can also use the **"Demo Login"** button in the navbar for 1-click role switching without manually typing credentials!
