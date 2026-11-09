from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Depends
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import logging

from backend.app.config import settings
from backend.app.database import engine, Base, SessionLocal
from backend.app.seed_data import seed_database
from backend.app.services.websocket_manager import ws_manager

# Import all routers
from backend.app.routers import (
    auth, emergency, hospitals, ambulances, beds,
    blood, doctors, traffic, ai_assistant, analytics, patient_records
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # 1. Ensure all database tables exist
    logger.info("Initializing database schema...")
    Base.metadata.create_all(bind=engine)

    # 2. Seed initial master demo data if empty
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    
    logger.info(f"{settings.PROJECT_NAME} Backend successfully initialized.")
    yield
    logger.info(f"{settings.PROJECT_NAME} Backend shutting down...")

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Integrated Emergency Healthcare, Ambulance Tracking & Smart Hospital Response API",
    version="1.0.0",
    lifespan=lifespan
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount all routers
app.include_router(auth.router, prefix=settings.API_V1_STR)
app.include_router(emergency.router, prefix=settings.API_V1_STR)
app.include_router(hospitals.router, prefix=settings.API_V1_STR)
app.include_router(ambulances.router, prefix=settings.API_V1_STR)
app.include_router(beds.router, prefix=settings.API_V1_STR)
app.include_router(blood.router, prefix=settings.API_V1_STR)
app.include_router(doctors.router, prefix=settings.API_V1_STR)
app.include_router(traffic.router, prefix=settings.API_V1_STR)
app.include_router(ai_assistant.router, prefix=settings.API_V1_STR)
app.include_router(analytics.router, prefix=settings.API_V1_STR)
app.include_router(patient_records.router, prefix=settings.API_V1_STR)

@app.get("/")
def root():
    return {
        "project": settings.PROJECT_NAME,
        "tagline": "EVERY SECOND MATTERS. EVERY LIFE COUNTS.",
        "status": "OPERATIONAL",
        "version": "1.0.0",
        "docs_url": "/docs"
    }

@app.get("/health")
def health_check():
    return {"status": "healthy", "service": "jeevansetu-api"}

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket, client_id: str = "web-client"):
    await ws_manager.connect(websocket, client_id)
    try:
        while True:
            data = await websocket.receive_text()
            # Respond to ping or room subscription commands
            if data == "ping":
                await websocket.send_text('{"event":"pong"}')
            elif data.startswith("subscribe:"):
                room = data.split(":", 1)[1]
                await ws_manager.join_room(websocket, room)
                await websocket.send_text(f'{{"event":"subscribed","room":"{room}"}}')
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)
    except Exception as e:
        logger.warning(f"WebSocket client error: {e}")
        ws_manager.disconnect(websocket)
