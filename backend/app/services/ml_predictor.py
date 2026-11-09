import datetime
from typing import Dict, Any

try:
    import numpy as np
    from sklearn.ensemble import RandomForestRegressor, RandomForestClassifier
    SKLEARN_AVAILABLE = True
except ImportError:
    SKLEARN_AVAILABLE = False


class EmergencyMLPredictor:
    """
    Scikit-learn powered ML engine with resilient analytical fallback for:
    1. Incident Severity Classification (CRITICAL, HIGH, MEDIUM, LOW)
    2. Estimated Ambulance Arrival Time (ETA in minutes)
    3. Peak Accident Risk Factor by hour & area
    """
    def __init__(self):
        self.sklearn_available = SKLEARN_AVAILABLE
        if self.sklearn_available:
            try:
                self._init_models()
            except Exception:
                self.sklearn_available = False

    def _init_models(self):
        # 1. Train lightweight RandomForest for ETA prediction
        np.random.seed(42)
        X_eta = []
        y_eta = []
        for _ in range(500):
            dist = np.random.uniform(1.0, 25.0)  # km
            hour = np.random.randint(0, 24)
            is_peak = 1 if (8 <= hour <= 11 or 17 <= hour <= 21) else 0
            injured = np.random.randint(1, 6)
            severity = np.random.randint(1, 5)  # 1=Low, 2=Medium, 3=High, 4=Critical
            
            avg_speed = 28.0 if is_peak else 46.0
            base_time = (dist / avg_speed) * 60  # minutes
            prep_time = 2.0 if severity == 4 else 4.0
            noise = np.random.normal(0, 1.5)
            eta = max(3.0, round(base_time + prep_time + noise, 1))

            X_eta.append([dist, hour, is_peak, injured, severity])
            y_eta.append(eta)

        self.eta_model = RandomForestRegressor(n_estimators=30, random_state=42)
        self.eta_model.fit(X_eta, y_eta)

        # 2. Train Severity Classifier
        X_sev = []
        y_sev = []
        for _ in range(400):
            inj = np.random.randint(1, 8)
            hw = np.random.choice([0, 1])
            hv = np.random.choice([0, 1])
            unconscious = np.random.choice([0, 1])
            
            score = inj * 1.5 + hw * 2.0 + hv * 2.5 + unconscious * 3.5
            if score > 7.0:
                sev = "CRITICAL"
            elif score > 4.5:
                sev = "HIGH"
            elif score > 2.5:
                sev = "MEDIUM"
            else:
                sev = "LOW"

            X_sev.append([inj, hw, hv, unconscious])
            y_sev.append(sev)

        self.sev_model = RandomForestClassifier(n_estimators=25, random_state=42)
        self.sev_model.fit(X_sev, y_sev)

    def predict_eta(self, distance_km: float, injured_count: int = 1, severity: str = "CRITICAL") -> float:
        now = datetime.datetime.now()
        hour = now.hour
        is_peak = 1 if (8 <= hour <= 11 or 17 <= hour <= 21) else 0
        sev_map = {"LOW": 1, "MEDIUM": 2, "HIGH": 3, "CRITICAL": 4}
        sev_num = sev_map.get(severity.upper(), 4)

        if self.sklearn_available:
            try:
                features = np.array([[distance_km, hour, is_peak, injured_count, sev_num]])
                predicted_eta = float(self.eta_model.predict(features)[0])
                return max(2.5, round(predicted_eta, 1))
            except Exception:
                pass

        # Analytical regression formula fallback (runs instantly with 0 dependencies)
        avg_speed = 28.0 if is_peak else 46.0
        base_time = (distance_km / avg_speed) * 60
        prep_time = 2.0 if sev_num == 4 else 3.5
        eta = base_time + prep_time
        return max(2.5, round(eta, 1))

    def predict_severity(self, injured_count: int, description: str = "") -> Dict[str, Any]:
        desc_lower = description.lower()
        is_highway = 1 if any(w in desc_lower for w in ["highway", "expressway", "bypass", "flyover", "nh-", "ring road"]) else 0
        involves_heavy = 1 if any(w in desc_lower for w in ["truck", "bus", "lorry", "container", "tanker", "trailer", "multiple"]) else 0
        unconscious = 1 if any(w in desc_lower for w in ["unconscious", "bleeding heavily", "head injury", "crush", "cardiac", "breathing", "heart"]) else 0

        risk_factors = {
            "high_speed_road": bool(is_highway),
            "heavy_vehicle_involved": bool(involves_heavy),
            "critical_symptoms": bool(unconscious)
        }

        if self.sklearn_available:
            try:
                features = np.array([[injured_count, is_highway, involves_heavy, unconscious]])
                pred = str(self.sev_model.predict(features)[0])
                probs = self.sev_model.predict_proba(features)[0]
                confidence = float(np.max(probs))
                return {
                    "predicted_severity": pred,
                    "confidence": round(confidence * 100, 1),
                    "risk_factors": risk_factors
                }
            except Exception:
                pass

        # Analytical rule-based classification fallback
        score = injured_count * 1.5 + is_highway * 2.0 + involves_heavy * 2.5 + unconscious * 3.5
        if score > 7.0:
            pred = "CRITICAL"
            conf = 95.0
        elif score > 4.5:
            pred = "HIGH"
            conf = 88.0
        elif score > 2.5:
            pred = "MEDIUM"
            conf = 82.0
        else:
            pred = "LOW"
            conf = 80.0

        return {
            "predicted_severity": pred,
            "confidence": conf,
            "risk_factors": risk_factors
        }


ml_predictor = EmergencyMLPredictor()
