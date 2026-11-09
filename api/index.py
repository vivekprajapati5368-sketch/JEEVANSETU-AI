import os
import sys
import shutil
import tempfile

# Ensure workspace root is in sys.path
current_dir = os.path.dirname(os.path.abspath(__file__))
project_root = os.path.dirname(current_dir)
if project_root not in sys.path:
    sys.path.insert(0, project_root)

# Signal Vercel environment
os.environ["VERCEL"] = "1"

# Copy pre-seeded SQLite database to writable temp directory
tmp_dir = "/tmp" if os.path.exists("/tmp") else tempfile.gettempdir()
target_db = os.path.join(tmp_dir, "jeevansetu.db")
if not os.path.exists(target_db):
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

# Expose the ASGI FastAPI application instance
from backend.app.main import app
