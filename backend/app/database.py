import os
import shutil
import tempfile
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from backend.app.config import settings

database_url = settings.DATABASE_URL

# Handle SQLite on Vercel / serverless temp directory
if "jeevansetu.db" in database_url and ("tmp" in database_url or os.getenv("VERCEL")):
    tmp_dir = "/tmp" if os.path.exists("/tmp") else tempfile.gettempdir()
    target_db = os.path.join(tmp_dir, "jeevansetu.db")
    if not os.path.exists(target_db):
        current_dir = os.path.dirname(os.path.abspath(__file__))
        backend_dir = os.path.dirname(current_dir)
        project_root = os.path.dirname(backend_dir)
        candidates = [
            os.path.join(project_root, "jeevansetu.db"),
            "jeevansetu.db",
            "/var/task/jeevansetu.db"
        ]
        for c in candidates:
            if os.path.exists(c):
                try:
                    shutil.copy2(c, target_db)
                    break
                except Exception:
                    pass

# Handle postgres:// to postgresql:// for compatibility with Render/Railway/Supabase/Neon
if database_url.startswith("postgres://"):
    database_url = database_url.replace("postgres://", "postgresql://", 1)

connect_args = {}
if database_url.startswith("sqlite"):
    connect_args = {"check_same_thread": False}

engine = create_engine(
    database_url,
    connect_args=connect_args,
    pool_pre_ping=True
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
