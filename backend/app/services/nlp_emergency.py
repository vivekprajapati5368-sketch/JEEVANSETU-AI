import re
import requests
import json
from typing import Dict, Any, List
from backend.app.config import settings

class EmergencyNLPService:
    def __init__(self):
        self.gemini_key = settings.GEMINI_API_KEY

    def analyze_emergency_voice(self, transcript: str, language: str = "hi") -> Dict[str, Any]:
        transcript_clean = transcript.strip().lower()

        # Try Gemini API if key is available
        if self.gemini_key:
            gemini_result = self._call_gemini_api(transcript, language)
            if gemini_result:
                return gemini_result

        # Autonomous local clinical NLP engine (Hindi, Bengali, English)
        return self._local_nlp_triaging(transcript_clean, language)

    def _call_gemini_api(self, transcript: str, language: str) -> Dict[str, Any] | None:
        try:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={self.gemini_key}"
            prompt = f"""You are JEEVANSETU AI's emergency medical dispatch triage system.
Analyze this emergency report transcript in {language} language:
"{transcript}"

Respond strictly with valid JSON with these keys:
- "accident_type": one of ["Road Accident", "Bike Accident", "Car Accident", "Multiple Vehicle Collision", "Fire Accident", "Industrial Accident", "Serious Injury", "Cardiac Emergency", "Breathing Emergency", "Other Medical Emergency"]
- "severity": "CRITICAL" | "HIGH" | "MEDIUM" | "LOW"
- "injured_count": integer estimated from text (default 1)
- "criticality_score": number between 1 and 100
- "recommended_departments": list of department strings e.g. ["Emergency", "Trauma", "Cardiology"]
- "immediate_first_aid": list of 3-4 short, clear immediate bystander steps
- "summary": concise English summary for ambulance and ER doctors
"""
            payload = {
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": {"temperature": 0.1, "responseMimeType": "application/json"}
            }
            res = requests.post(url, json=payload, timeout=5)
            if res.status_code == 200:
                data = res.json()
                text = data["candidates"][0]["content"]["parts"][0]["text"]
                parsed = json.loads(text)
                return {
                    "accident_type": parsed.get("accident_type", "Road Accident"),
                    "severity": parsed.get("severity", "CRITICAL"),
                    "injured_count": int(parsed.get("injured_count", 1)),
                    "criticality_score": float(parsed.get("criticality_score", 85.0)),
                    "recommended_departments": parsed.get("recommended_departments", ["Emergency", "Trauma"]),
                    "immediate_first_aid": parsed.get("immediate_first_aid", ["Keep patient calm", "Do not move spine"]),
                    "parsed_entities": {"source": "gemini-1.5-flash", "language": language},
                    "gemini_summary": parsed.get("summary", transcript)
                }
        except Exception:
            pass
        return None

    def _local_nlp_triaging(self, text: str, language: str) -> Dict[str, Any]:
        # Category detection heuristics
        accident_type = "Road Accident"
        severity = "HIGH"
        criticality_score = 75.0
        departments = ["Emergency", "Trauma"]
        first_aid = [
            "Ensure the immediate accident site is secure from approaching traffic.",
            "Do not move the patient's neck or spine unless in imminent fire/hazard danger.",
            "Apply direct, firm pressure with a clean cloth to active bleeding wounds."
        ]

        # 1. Cardiac / Heart attack detection
        cardiac_keywords = [
            "heart attack", "chest pain", "cardiac", "heart", "dil ka daura",
            "सीने में दर्द", "दिल का दौरा", "हार्ट अटैक", "বুকে ব্যথা", "হার্ট অ্যাটাক"
        ]
        if any(w in text for w in cardiac_keywords):
            accident_type = "Cardiac Emergency"
            severity = "CRITICAL"
            criticality_score = 95.0
            departments = ["Emergency", "Cardiology", "ICU", "Cath Lab"]
            first_aid = [
                "Have the patient sit down in a comfortable W-position with back supported.",
                "Loosen tight collar, belt, and restrictive clothing immediately.",
                "If patient is conscious and not allergic, administer aspirin 300mg as chewed tablet.",
                "Prepare for CPR / AED if breathing ceases."
            ]

        # 2. Breathing / Respiratory failure
        elif any(w in text for w in ["breathing", "breath", "suffocat", "saans", "सांस", "दम घुट", "শ্বাসকষ্ট"]):
            accident_type = "Breathing Emergency"
            severity = "CRITICAL"
            criticality_score = 90.0
            departments = ["Emergency", "Pulmonology", "ICU"]
            first_aid = [
                "Position patient upright leaning slightly forward to ease airway expansion.",
                "Ensure fresh airflow; clear any crowd away immediately.",
                "Check mouth for airway obstruction (food, tongue, vomit)."
            ]

        # 3. Fire / Burns
        elif any(w in text for w in ["fire", "burn", "aag", "cylinder", "aag lag", "आग", "जल गया", "আগুন", "দগ্ধ"]):
            accident_type = "Fire Accident"
            severity = "CRITICAL" if ("cylinder" in text or "explosion" in text) else "HIGH"
            criticality_score = 88.0
            departments = ["Emergency", "Burn Unit", "Trauma", "Plastic Surgery"]
            first_aid = [
                "Cool burn areas with gently running clean cool water for at least 15-20 minutes.",
                "Never apply ice directly, butter, oil, or home ointments.",
                "Cover with a sterile, non-adherent clean cloth or plastic cling wrap."
            ]

        # 4. Two-wheeler / Bike accident
        elif any(w in text for w in ["bike", "motorcycle", "scooter", "two wheeler", "बाइक", "स्कूटर", "বাইক"]):
            accident_type = "Bike Accident"
            severity = "HIGH"
            criticality_score = 80.0
            departments = ["Emergency", "Trauma", "Orthopedics", "Neurosurgery"]
            first_aid = [
                "Do NOT remove the helmet if suspecting neck or spinal damage.",
                "Control bleeding with sterile dressing and firm pressure.",
                "Keep patient warm and still until ambulance paramedics arrive."
            ]

        # 5. Multiple vehicle collision / Bus / Highway
        elif any(w in text for w in ["multiple", "pileup", "bus", "truck", "expressway", "highway", "collision", "कई गाड़ियां", "बस", "হাইওয়ে"]):
            accident_type = "Multiple Vehicle Collision"
            severity = "CRITICAL"
            criticality_score = 96.0
            departments = ["Emergency", "Trauma Center", "Blood Bank", "General Surgery", "ICU"]
            first_aid = [
                "Turn on vehicle hazard lights to prevent secondary collisions.",
                "Triage patients: check responsiveness, airway, breathing, and pulse.",
                "Do not attempt to pull trapped victims unless vehicle is catching fire."
            ]

        # Injured count extraction
        injured_count = 1
        num_match = re.search(r'(\d+)\s*(people|person|persons|log|mariz|injured|ghayal|लोग|घायल|ব্যক্তি)', text)
        if num_match:
            try:
                injured_count = max(1, int(num_match.group(1)))
            except:
                injured_count = 1
        elif any(w in text for w in ["two", "do ", "दो", "দুই"]):
            injured_count = 2
        elif any(w in text for w in ["three", "teen ", "तीन", "তিন"]):
            injured_count = 3
        elif any(w in text for w in ["four", "char ", "चार", "চার"]):
            injured_count = 4
        elif any(w in text for w in ["many", "several", "bahut", "অনেক"]):
            injured_count = 5

        # If multiple injured, bump severity
        if injured_count >= 3:
            severity = "CRITICAL"
            criticality_score = min(99.0, criticality_score + 10.0)

        return {
            "accident_type": accident_type,
            "severity": severity,
            "injured_count": injured_count,
            "criticality_score": criticality_score,
            "recommended_departments": departments,
            "immediate_first_aid": first_aid,
            "parsed_entities": {
                "source": "jeevansetu-local-clinical-engine",
                "detected_language": language,
                "input_chars": len(text)
            },
            "gemini_summary": f"Reported {accident_type} ({severity}). Approximately {injured_count} injured requiring rapid emergency dispatch."
        }

emergency_nlp = EmergencyNLPService()
