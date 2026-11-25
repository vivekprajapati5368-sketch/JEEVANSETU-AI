import asyncio
from fastapi.testclient import TestClient

from backend.app.main import app


def test_ambulances_sorted_by_kolkata_location():
    with TestClient(app) as client:
        response = client.get("/api/ambulances", params={"lat": 22.5638, "lng": 88.3704})
        assert response.status_code == 200
        ambulances = response.json()
        assert len(ambulances) > 0
        nearest = ambulances[0]
        assert nearest["vehicle_number"] == "WB-02-EA-2001"
        assert nearest["distance_km"] is not None
        assert nearest["distance_km"] < 5.0


def test_ambulances_sorted_by_mumbai_location():
    with TestClient(app) as client:
        response = client.get("/api/ambulances", params={"lat": 19.0005, "lng": 72.8421})
        assert response.status_code == 200
        ambulances = response.json()
        assert len(ambulances) > 0
        nearest = ambulances[0]
        assert nearest["vehicle_number"] == "MH-01-EA-3001"
        assert nearest["distance_km"] is not None
        assert nearest["distance_km"] < 5.0


def test_simulate_route_accepts_location_coordinates(monkeypatch):
    async def fast_sleep(_delay: float):
        return None

    monkeypatch.setattr(asyncio, "sleep", fast_sleep)

    with TestClient(app) as client:
        amb_res = client.get("/api/ambulances", params={"lat": 22.5638, "lng": 88.3704})
        assert amb_res.status_code == 200
        kolkata_amb = amb_res.json()[0]

        sim_res = client.post(
            f"/api/ambulances/{kolkata_amb['id']}/simulate-route",
            params={
                "target_lat": 22.5726,
                "target_lng": 88.3639,
                "start_lat": 22.5638,
                "start_lng": 88.3704,
            },
        )
        assert sim_res.status_code == 200
        payload = sim_res.json()
        assert payload["status"] == "Route simulation started in background"
        assert payload["target"] == {"lat": 22.5726, "lng": 88.3639}

        after_res = client.get("/api/ambulances", params={"lat": 22.5726, "lng": 88.3639})
        assert after_res.status_code == 200
        updated = next(item for item in after_res.json() if item["id"] == kolkata_amb["id"])
        assert updated["current_lat"] == 22.5726
        assert updated["current_lng"] == 88.3639
