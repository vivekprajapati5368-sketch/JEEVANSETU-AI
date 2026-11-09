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

def init_app_state():
    """Initializes tables and seeds initial master demo data (essential for cold-start serverless environments)"""
    try:
        logger.info("Verifying database schema...")
        Base.metadata.create_all(bind=engine)
        db = SessionLocal()
        try:
            seed_database(db)
        finally:
            db.close()
        logger.info("Database schema and seed data verified.")
    except Exception as e:
        logger.warning(f"Database auto-init notice: {e}")

# Pre-warm database on import
init_app_state()

@asynccontextmanager
async def lifespan(app: FastAPI):
    init_app_state()
    logger.info(f"{settings.PROJECT_NAME} Backend successfully running.")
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

# Primary Mount with /api prefix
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

# Auxiliary Mount without /api prefix for Vercel/proxy rewrites compatibility
app.include_router(auth.router, prefix="", include_in_schema=False)
app.include_router(emergency.router, prefix="", include_in_schema=False)
app.include_router(hospitals.router, prefix="", include_in_schema=False)
app.include_router(ambulances.router, prefix="", include_in_schema=False)
app.include_router(beds.router, prefix="", include_in_schema=False)
app.include_router(blood.router, prefix="", include_in_schema=False)
app.include_router(doctors.router, prefix="", include_in_schema=False)
app.include_router(traffic.router, prefix="", include_in_schema=False)
app.include_router(ai_assistant.router, prefix="", include_in_schema=False)
app.include_router(analytics.router, prefix="", include_in_schema=False)
app.include_router(patient_records.router, prefix="", include_in_schema=False)

@app.get("/")
@app.get("/api")
def root():
    return {
        "project": settings.PROJECT_NAME,
        "tagline": "EVERY SECOND MATTERS. EVERY LIFE COUNTS.",
        "status": "OPERATIONAL",
        "version": "1.0.0",
        "docs_url": "/docs"
    }

@app.get("/health")
@app.get("/api/health")
def health_check():
    return {"status": "healthy", "service": "jeevansetu-api", "environment": "cloud-serverless" if settings.DATABASE_URL.startswith("sqlite:////tmp") else "standard"}

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket, client_id: str = "web-client"):
    await ws_manager.connect(websocket, client_id)
    try:
        while True:
            data = await websocket.receive_text()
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
