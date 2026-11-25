import datetime
from sqlalchemy.orm import Session
from backend.app.models import (
    User, UserRole, Hospital, HospitalDepartment, Doctor, DoctorDutyRoster,
    Ambulance, AmbulanceStatus, EmergencyReport, EmergencyStatus,
    HospitalBed, BedCategory, BloodBank, BloodInventory, HospitalNotification,
    HospitalPrepStatus, TrafficAlert, AccidentAnalytics, PatientEmergencyRecord
)
from backend.app.security import get_password_hash

def seed_database(db: Session):
    existing_hospitals = {h.name for h in db.query(Hospital).all()}
    default_password = get_password_hash("Password@123")

    # 1. Hospitals (Delhi NCR)
    hospitals_data = [
        {
            "name": "AIIMS (All India Institute of Medical Sciences)",
            "hospital_type": "Government",
            "address": "Sri Aurobindo Marg, Ansari Nagar",
            "city": "New Delhi",
            "state": "Delhi",
            "pincode": "110029",
            "latitude": 28.5672,
            "longitude": 77.2100,
            "phone": "+91-11-26588500",
            "emergency_helpline": "102 / 011-26593677",
            "is_trauma_center": True,
            "has_icu": True,
            "has_blood_bank": True,
            "rating": 4.9
        },
        {
            "name": "Safdarjung Hospital & VMMC",
            "hospital_type": "Government",
            "address": "Ring Road, Opposite AIIMS",
            "city": "New Delhi",
            "state": "Delhi",
            "pincode": "110029",
            "latitude": 28.5705,
            "longitude": 77.2078,
            "phone": "+91-11-26165060",
            "emergency_helpline": "011-26165032",
            "is_trauma_center": True,
            "has_icu": True,
            "has_blood_bank": True,
            "rating": 4.7
        },
        {
            "name": "Dr. Ram Manohar Lohia (RML) Hospital",
            "hospital_type": "Government",
            "address": "Baba Kharak Singh Marg, Connaught Place",
            "city": "New Delhi",
            "state": "Delhi",
            "pincode": "110001",
            "latitude": 28.6258,
            "longitude": 77.2010,
            "phone": "+91-11-23365525",
            "emergency_helpline": "011-23404444",
            "is_trauma_center": True,
            "has_icu": True,
            "has_blood_bank": True,
            "rating": 4.6
        },
        {
            "name": "Max Super Speciality Hospital, Saket",
            "hospital_type": "Private",
            "address": "1, 2, Press Enclave Marg, Saket",
            "city": "New Delhi",
            "state": "Delhi",
            "pincode": "110017",
            "latitude": 28.5276,
            "longitude": 77.2144,
            "phone": "+91-11-26515050",
            "emergency_helpline": "011-40554055",
            "is_trauma_center": True,
            "has_icu": True,
            "has_blood_bank": True,
            "rating": 4.8
        },
        {
            "name": "Indraprastha Apollo Hospitals",
            "hospital_type": "Private",
            "address": "Delhi-Mathura Road, Sarita Vihar",
            "city": "New Delhi",
            "state": "Delhi",
            "pincode": "110076",
            "latitude": 28.5414,
            "longitude": 77.2831,
            "phone": "+91-11-71791090",
            "emergency_helpline": "1066",
            "is_trauma_center": True,
            "has_icu": True,
            "has_blood_bank": True,
            "rating": 4.8
        },
        {
            "name": "Fortis Escorts Heart Institute",
            "hospital_type": "Private",
            "address": "Okhla Road, Sukhdev Vihar, New Friends Colony",
            "city": "New Delhi",
            "state": "Delhi",
            "pincode": "110025",
            "latitude": 28.5603,
            "longitude": 77.2755,
            "phone": "+91-11-47135000",
            "emergency_helpline": "105010",
            "is_trauma_center": False,
            "has_icu": True,
            "has_blood_bank": True,
            "rating": 4.7
        },
        # Kolkata Medical Infrastructure
        {
            "name": "Nil Ratan Sircar (NRS) Medical College and Hospital",
            "hospital_type": "Government",
            "address": "138, Acharya Jagadish Chandra Bose Road, Sealdah",
            "city": "Kolkata",
            "state": "West Bengal",
            "pincode": "700014",
            "latitude": 22.5638,
            "longitude": 88.3704,
            "phone": "+91-33-22860033",
            "emergency_helpline": "102 / 033-22860033",
            "is_trauma_center": True,
            "has_icu": True,
            "has_blood_bank": True,
            "rating": 4.8
        },
        {
            "name": "IPGMER and SSKM Hospital",
            "hospital_type": "Government",
            "address": "244, Acharya Jagadish Chandra Bose Road, Bhowanipore",
            "city": "Kolkata",
            "state": "West Bengal",
            "pincode": "700020",
            "latitude": 22.5394,
            "longitude": 88.3427,
            "phone": "+91-33-22231589",
            "emergency_helpline": "102 / 033-22041100",
            "is_trauma_center": True,
            "has_icu": True,
            "has_blood_bank": True,
            "rating": 4.9
        },
        {
            "name": "Apollo Gleneagles Hospitals, Kolkata",
            "hospital_type": "Private",
            "address": "58, Canal Circular Road, Kadapara, Phool Bagan",
            "city": "Kolkata",
            "state": "West Bengal",
            "pincode": "700054",
            "latitude": 22.5726,
            "longitude": 88.4038,
            "phone": "+91-33-23203040",
            "emergency_helpline": "1066 / 033-23202122",
            "is_trauma_center": True,
            "has_icu": True,
            "has_blood_bank": True,
            "rating": 4.8
        },
        {
            "name": "AMRI Hospitals, Dhakuria",
            "hospital_type": "Private",
            "address": "P-4 & 5, CIT Scheme LXXII, Block A, Gariahat",
            "city": "Kolkata",
            "state": "West Bengal",
            "pincode": "700029",
            "latitude": 22.5085,
            "longitude": 88.3662,
            "phone": "+91-33-66800000",
            "emergency_helpline": "033-66800001",
            "is_trauma_center": True,
            "has_icu": True,
            "has_blood_bank": True,
            "rating": 4.7
        },
        # Mumbai Emergency Hubs
        {
            "name": "King Edward Memorial (KEM) Hospital & GSMC",
            "hospital_type": "Government",
            "address": "Acharya Donde Marg, Parel",
            "city": "Mumbai",
            "state": "Maharashtra",
            "pincode": "400012",
            "latitude": 19.0024,
            "longitude": 72.8427,
            "phone": "+91-22-24107000",
            "emergency_helpline": "102 / 022-24107400",
            "is_trauma_center": True,
            "has_icu": True,
            "has_blood_bank": True,
            "rating": 4.8
        },
        {
            "name": "Lilavati Hospital & Research Centre",
            "hospital_type": "Private",
            "address": "A-791, Bandra Reclamation, Bandra West",
            "city": "Mumbai",
            "state": "Maharashtra",
            "pincode": "400050",
            "latitude": 19.0515,
            "longitude": 72.8295,
            "phone": "+91-22-26751000",
            "emergency_helpline": "022-26568000",
            "is_trauma_center": True,
            "has_icu": True,
            "has_blood_bank": True,
            "rating": 4.8
        },
        # Bengaluru Emergency Infrastructure
        {
            "name": "Victoria Hospital (BMCRI)",
            "hospital_type": "Government",
            "address": "Fort Road, near City Market, Kalasipalya",
            "city": "Bengaluru",
            "state": "Karnataka",
            "pincode": "560002",
            "latitude": 12.9634,
            "longitude": 77.5746,
            "phone": "+91-80-26701150",
            "emergency_helpline": "102 / 080-26701155",
            "is_trauma_center": True,
            "has_icu": True,
            "has_blood_bank": True,
            "rating": 4.7
        },
        {
            "name": "Manipal Hospital, Old Airport Road",
            "hospital_type": "Private",
            "address": "98, HAL Old Airport Road, Kodihalli",
            "city": "Bengaluru",
            "state": "Karnataka",
            "pincode": "560017",
            "latitude": 12.9592,
            "longitude": 77.6534,
            "phone": "+91-80-25024444",
            "emergency_helpline": "080-25023333",
            "is_trauma_center": True,
            "has_icu": True,
            "has_blood_bank": True,
            "rating": 4.9
        }
    ]

    hospitals_objs = []
    for hd in hospitals_data:
        if hd["name"] not in existing_hospitals:
            h = Hospital(**hd)
            db.add(h)
            hospitals_objs.append(h)
    db.commit()

    all_hospitals = db.query(Hospital).order_by(Hospital.id).all()
    hosp_by_city = {}
    for h in all_hospitals:
        hosp_by_city.setdefault(h.city, []).append(h)

    # 2. Hospital Beds and Blood Banks (only for newly added hospitals without beds)
    categories = [
        (BedCategory.GENERAL, 50, 40, 4, 6),
        (BedCategory.EMERGENCY, 25, 18, 3, 4),
        (BedCategory.ICU, 20, 15, 2, 3),
        (BedCategory.NICU, 10, 8, 1, 1),
        (BedCategory.PICU, 10, 7, 1, 2),
        (BedCategory.TRAUMA, 15, 10, 2, 3),
        (BedCategory.SPECIAL, 10, 6, 1, 3),
    ]

    for h in hospitals_objs:
        for cat, total, occ, res, avail in categories:
            bed = HospitalBed(
                hospital_id=h.id,
                bed_category=cat,
                total_beds=total,
                occupied_beds=occ,
                reserved_beds=res,
                available_beds=avail
            )
            db.add(bed)

        # Blood Bank
        bb = BloodBank(
            hospital_id=h.id,
            name=f"{h.name} Blood Transfusion Center",
            address=h.address,
            contact_phone=h.phone,
            latitude=h.latitude,
            longitude=h.longitude,
            is_active=True,
            government_license_no=f"IN-BB-2024-{h.id}042"
        )
        db.add(bb)
        db.flush()

        # Blood Inventory
        groups_units = [("A+", 24), ("A-", 8), ("B+", 32), ("B-", 6), ("AB+", 14), ("AB-", 4), ("O+", 40), ("O-", 11)]
        for bg, units in groups_units:
            inv = BloodInventory(
                blood_bank_id=bb.id,
                blood_group=bg,
                units_available=units
            )
            db.add(inv)

    db.commit()

    # 3. Ambulances (pan-India regional coverage: Delhi NCR, Kolkata, Mumbai, Bengaluru)
    ambulances_data = [
        {"vehicle_number": "DL-01-EA-1001", "type": "Advanced Life Support (ALS)", "driver": "Sunil Kumar", "phone": "+91-9811029384", "lat": 28.6315, "lng": 77.2167, "city": "New Delhi", "status": AmbulanceStatus.AVAILABLE},
        {"vehicle_number": "DL-01-EA-1002", "type": "Advanced Life Support (ALS)", "driver": "Ramesh Yadav", "phone": "+91-9871145290", "lat": 28.5690, "lng": 77.2090, "city": "New Delhi", "status": AmbulanceStatus.ON_THE_WAY},
        {"vehicle_number": "DL-01-EA-1003", "type": "Basic Life Support (BLS)", "driver": "Vikram Negi", "phone": "+91-9910238491", "lat": 28.5720, "lng": 77.2250, "city": "New Delhi", "status": AmbulanceStatus.AVAILABLE},
        {"vehicle_number": "DL-01-EA-1004", "type": "Neonatal Intensive Care Unit", "driver": "Pawan Sharma", "phone": "+91-9821384729", "lat": 28.5550, "lng": 77.2050, "city": "New Delhi", "status": AmbulanceStatus.AVAILABLE},
        {"vehicle_number": "DL-01-EA-1005", "type": "Advanced Life Support (ALS)", "driver": "Amit Verma", "phone": "+91-9718294012", "lat": 28.5380, "lng": 77.2750, "city": "New Delhi", "status": AmbulanceStatus.AVAILABLE},
        {"vehicle_number": "DL-01-EA-1006", "type": "Patient Transport", "driver": "Manish Tiwari", "phone": "+91-9810948271", "lat": 28.5300, "lng": 77.2100, "city": "New Delhi", "status": AmbulanceStatus.AVAILABLE},
        {"vehicle_number": "DL-01-EA-1007", "type": "Advanced Life Support (ALS)", "driver": "Deepak Rawat", "phone": "+91-9899120485", "lat": 28.5950, "lng": 77.1650, "city": "New Delhi", "status": AmbulanceStatus.AVAILABLE},
        # Kolkata Fleet
        {"vehicle_number": "WB-02-EA-2001", "type": "Advanced Life Support (ALS)", "driver": "Sourav Chatterjee", "phone": "+91-9830112233", "lat": 22.5675, "lng": 88.3680, "city": "Kolkata", "status": AmbulanceStatus.ON_THE_WAY},
        {"vehicle_number": "WB-02-EA-2002", "type": "Advanced Life Support (ALS)", "driver": "Subrata Sen", "phone": "+91-9830445566", "lat": 22.5440, "lng": 88.3510, "city": "Kolkata", "status": AmbulanceStatus.AVAILABLE},
        {"vehicle_number": "WB-02-EA-2003", "type": "Basic Life Support (BLS)", "driver": "Anirban Das", "phone": "+91-9831778899", "lat": 22.5760, "lng": 88.3960, "city": "Kolkata", "status": AmbulanceStatus.AVAILABLE},
        # Mumbai Fleet
        {"vehicle_number": "MH-01-EA-3001", "type": "Advanced Life Support (ALS)", "driver": "Ganesh Patil", "phone": "+91-9820112233", "lat": 19.0120, "lng": 72.8480, "city": "Mumbai", "status": AmbulanceStatus.ON_THE_WAY},
        {"vehicle_number": "MH-01-EA-3002", "type": "Basic Life Support (BLS)", "driver": "Rohan Sawant", "phone": "+91-9820445566", "lat": 19.0480, "lng": 72.8310, "city": "Mumbai", "status": AmbulanceStatus.AVAILABLE},
        # Bengaluru Fleet
        {"vehicle_number": "KA-01-EA-4001", "type": "Advanced Life Support (ALS)", "driver": "Manjunath Gowda", "phone": "+91-9845112233", "lat": 12.9680, "lng": 77.5840, "city": "Bengaluru", "status": AmbulanceStatus.ON_THE_WAY},
        {"vehicle_number": "KA-01-EA-4002", "type": "Basic Life Support (BLS)", "driver": "Prakash Shetty", "phone": "+91-9845445566", "lat": 12.9560, "lng": 77.6420, "city": "Bengaluru", "status": AmbulanceStatus.AVAILABLE},
    ]

    existing_vehicles = {a.vehicle_number for a in db.query(Ambulance).all()}
    for ad in ambulances_data:
        if ad["vehicle_number"] not in existing_vehicles:
            city_hosps = hosp_by_city.get(ad["city"], all_hospitals)
            amb = Ambulance(
                vehicle_number=ad["vehicle_number"],
                ambulance_type=ad["type"],
                driver_name=ad["driver"],
                driver_phone=ad["phone"],
                current_lat=ad["lat"],
                current_lng=ad["lng"],
                hospital_id=city_hosps[0].id if city_hosps else 1,
                current_status=ad["status"],
                speed_kmh=42.0 if ad["status"] == AmbulanceStatus.ON_THE_WAY else 0.0,
                fuel_level=88
            )
            db.add(amb)
    db.commit()
    ambulance_objs = db.query(Ambulance).order_by(Ambulance.id).all()

    # 4. Doctors
    doctors_data = [
        {"name": "Dr. Rajiv Sharma", "reg": "MCI-48921", "spec": "Emergency Physician", "exp": 12, "phone": "+91-9811200001", "city": "New Delhi"},
        {"name": "Dr. Priya Nair", "reg": "MCI-52109", "spec": "Trauma Specialist & Orthopedic Surgeon", "exp": 10, "phone": "+91-9811200002", "city": "New Delhi"},
        {"name": "Dr. Vikramaditya Sen", "reg": "MCI-39102", "spec": "Interventional Cardiologist", "exp": 16, "phone": "+91-9811200003", "city": "New Delhi"},
        {"name": "Dr. Ananya Mukherjee", "reg": "MCI-61029", "spec": "Neurosurgeon", "exp": 9, "phone": "+91-9811200004", "city": "Kolkata"},
        {"name": "Dr. Subhashis Chatterjee", "reg": "MCI-71001", "spec": "Trauma Specialist & Emergency Chief", "exp": 15, "phone": "+91-9830100001", "city": "Kolkata"},
        {"name": "Dr. Snehal Deshmukh", "reg": "MCI-72001", "spec": "Emergency Physician", "exp": 11, "phone": "+91-9820100001", "city": "Mumbai"},
        {"name": "Dr. Karthik Gowda", "reg": "MCI-73001", "spec": "Critical Care Anesthesiologist", "exp": 13, "phone": "+91-9845100001", "city": "Bengaluru"},
    ]

    existing_regs = {d.registration_number for d in db.query(Doctor).all()}
    for dd in doctors_data:
        if dd["reg"] not in existing_regs:
            city_hosps = hosp_by_city.get(dd["city"], all_hospitals)
            doc = Doctor(
                hospital_id=city_hosps[0].id if city_hosps else 1,
                name=dd["name"],
                registration_number=dd["reg"],
                specialization=dd["spec"],
                experience_years=dd["exp"],
                phone=dd["phone"],
                is_on_duty=True,
                current_status="AVAILABLE"
            )
            db.add(doc)
    db.commit()

    # If core demo users/incidents already exist, avoid duplicating demo emergencies/users
    if db.query(User).first():
        return

    hospitals_objs = all_hospitals

    # 5. Seed Users for All System Roles
    users_data = [
        {"email": "admin@jeevansetu.gov.in", "name": "Super Administrator (National Emergency Directorate)", "role": UserRole.SUPER_ADMIN, "h_idx": None, "amb_idx": None},
        {"email": "operator@jeevansetu.gov.in", "name": "Sunil Kumar (Ambulance Lead Dispatcher)", "role": UserRole.AMBULANCE_OPERATOR, "h_idx": 0, "amb_idx": 0},
        {"email": "hospital@aiims.gov.in", "name": "AIIMS Emergency Control Administration", "role": UserRole.HOSPITAL_ADMIN, "h_idx": 0, "amb_idx": None},
        {"email": "doctor.sharma@aiims.gov.in", "name": "Dr. Rajiv Sharma (Senior ER Physician)", "role": UserRole.DOCTOR, "h_idx": 0, "amb_idx": None},
        {"email": "nurse.anita@aiims.gov.in", "name": "Sister Anita Mary (Triage Head Nurse)", "role": UserRole.NURSE, "h_idx": 0, "amb_idx": None},
        {"email": "bloodbank@delhiredcross.org", "name": "Red Cross Blood Directorate", "role": UserRole.BLOOD_BANK_ADMIN, "h_idx": 0, "amb_idx": None},
        {"email": "traffic@delhipolice.gov.in", "name": "Inspector R.K. Meena (Traffic Control Command)", "role": UserRole.TRAFFIC_POLICE, "h_idx": None, "amb_idx": None},
        {"email": "citizen@gmail.com", "name": "Vivek Sharma (Registered Citizen)", "role": UserRole.PUBLIC, "h_idx": None, "amb_idx": None},
    ]

    for ud in users_data:
        u = User(
            email=ud["email"],
            full_name=ud["name"],
            hashed_password=default_password,
            role=ud["role"],
            phone_number="+91-9876543210",
            hospital_id=hospitals_objs[ud["h_idx"]].id if ud["h_idx"] is not None else None,
            ambulance_id=ambulance_objs[ud["amb_idx"]].id if ud["amb_idx"] is not None else None,
            is_active=True
        )
        db.add(u)
    db.commit()

    # 6. Seed Demo Initial Emergency Incident (Dispatched & in Progress)
    demo_emergency = EmergencyReport(
        emergency_code="SOS-2026-9182",
        caller_name="Rajesh Mehra (Eyewitness)",
        caller_phone="+91-9811882233",
        accident_type="Multiple Vehicle Collision",
        severity="CRITICAL",
        injured_count=3,
        description="Two cars collided head-on at Ring Road Moti Bagh Flyover. One vehicle overturned. Active bleeding, 2 people trapped.",
        latitude=28.5830,
        longitude=27.1720 if False else 77.1720,
        address="Ring Road Moti Bagh Flyover, New Delhi",
        status=EmergencyStatus.DISPATCHED,
        assigned_ambulance_id=ambulance_objs[1].id,
        assigned_hospital_id=hospitals_objs[0].id,
        ai_triage_score=97.5,
        ai_recommendation="High-velocity polytrauma. Immediate Level-1 Trauma Alert. Dispatch ALS with hydraulic extrication support."
    )
    db.add(demo_emergency)
    db.commit()
    db.refresh(demo_emergency)

    # Set ambulance state
    ambulance_objs[1].current_status = AmbulanceStatus.ON_THE_WAY
    db.commit()

    # Notification to AIIMS
    notif = HospitalNotification(
        hospital_id=hospitals_objs[0].id,
        emergency_id=demo_emergency.id,
        ambulance_id=ambulance_objs[1].id,
        notification_type="INCOMING_CRITICAL_PATIENT",
        title="CRITICAL PRE-ALERT: Multiple Vehicle Collision (SOS-2026-9182)",
        message=f"Ambulance {ambulance_objs[1].vehicle_number} transporting 3 trauma victims. ETA ~8 mins. Prepare Resuscitation Bays 1-3.",
        eta_minutes=8,
        patient_condition="Polytrauma with thoracic blunt trauma and suspected pelvic fractures",
        required_departments="Emergency, Level-1 Trauma Team, Blood Bank (O- / A+), General Surgery",
        acknowledged_by_doctor="Dr. Rajiv Sharma",
        preparation_status=HospitalPrepStatus.BED_PREPARATION
    )
    db.add(notif)

    # Traffic Alert
    traffic = TrafficAlert(
        emergency_id=demo_emergency.id,
        ambulance_id=ambulance_objs[1].id,
        destination_hospital_id=hospitals_objs[0].id,
        origin_address="Ring Road Moti Bagh Flyover",
        destination_address="AIIMS Apex Trauma Center, Ring Road",
        current_lat=28.5750,
        current_lng=77.1850,
        suggested_corridor_route="Ring Road Arterial -> Dhaula Kuan Bypass -> AIIMS Trauma Center Bay",
        signal_clearance_status="GREEN_CORRIDOR_ACTIVE",
        traffic_officer_notes="Green corridor active. Signals overridden at Moti Bagh junction and Africa Avenue crossing."
    )
    db.add(traffic)

    # Patient record
    p_rec = PatientEmergencyRecord(
        emergency_id=demo_emergency.id,
        hospital_id=hospitals_objs[0].id,
        patient_name="Unknown Male (Approx 35 yrs)",
        age=35,
        gender="Male",
        blood_group="O+",
        reported_injuries="Flail chest, open femoral fracture left leg, scalp laceration 8cm",
        vitals_summary="BP: 90/60, HR: 128 bpm, SpO2: 89% (on room air), GCS: 11/15",
        initial_treatment_notes="Paramedic applied high-flow oxygen via non-rebreather mask, IV line 18G secured in right antecubital fossa, cervical collar placed.",
        attending_doctor_name="Dr. Rajiv Sharma",
        status="UNDER_TREATMENT"
    )
    db.add(p_rec)

    # 7. Accident Hotspots for Analytics
    hotspots = [
        {"city": "New Delhi", "area": "Ring Road - Moti Bagh to AIIMS Stretch", "lat": 28.5780, "lng": 77.1950, "accidents": 142, "score": 8.8, "peak": "18:00 - 21:00", "type": "Multi-Vehicle Pileup", "avg_resp": 6.8},
        {"city": "New Delhi", "area": "NH-48 Mahipalpur Junction", "lat": 28.5460, "lng": 77.1280, "accidents": 184, "score": 9.2, "peak": "20:00 - 23:00", "type": "Heavy Commercial Vehicle Collision", "avg_resp": 7.4},
        {"city": "New Delhi", "area": "Mukarba Chowk, Outer Ring Road", "lat": 28.7360, "lng": 77.1580, "accidents": 118, "score": 8.4, "peak": "07:00 - 09:30", "type": "Two-Wheeler / Pedestrian Accident", "avg_resp": 8.1},
        {"city": "New Delhi", "area": "Ashram Chowk Underpass", "lat": 28.5710, "lng": 77.2580, "accidents": 96, "score": 7.6, "peak": "17:30 - 20:30", "type": "Car Rear-End Collisions", "avg_resp": 7.2},
        {"city": "New Delhi", "area": "Kashmere Gate ISBT Ring Road", "lat": 28.6690, "lng": 77.2310, "accidents": 89, "score": 7.9, "peak": "21:00 - 00:00", "type": "Bus & Two-Wheeler Collision", "avg_resp": 7.9},
    ]

    for hs in hotspots:
        db.add(AccidentAnalytics(
            city=hs["city"],
            area_name=hs["area"],
            latitude=hs["lat"],
            longitude=hs["lng"],
            accident_count=hs["accidents"],
            severity_score=hs["score"],
            peak_hour=hs["peak"],
            common_accident_type=hs["type"],
            response_time_avg_minutes=hs["avg_resp"]
        ))

    db.commit()
    print("--- Database seeding completed successfully! ---")
