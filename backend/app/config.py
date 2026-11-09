from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import Optional, List
import os

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="allow")

    PROJECT_NAME: str = "JEEVANSETU AI"
    API_V1_STR: str = "/api"
    SECRET_KEY: str = os.getenv("SECRET_KEY", "jeevansetu-super-secret-emergency-security-key-2026")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 # 24 hours
    
    # Dual database support: PostgreSQL if specified in env, otherwise SQLite fallback
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./jeevansetu.db")
    
    # Optional Gemini API key for enhanced medical summarization
    GEMINI_API_KEY: Optional[str] = os.getenv("GEMINI_API_KEY", None)

    # CORS origins
    ALLOWED_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://localhost:8000",
        "*"
    ]

settings = Settings()
