import os
from typing import List

class Settings:
    database_url: str = os.getenv("DATABASE_URL", "sqlite:///./water_delivery.db")
    secret_key: str = os.getenv("SECRET_KEY", "change-this-secret-key-in-production")
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 1440
    cors_origins: List[str] = [
        "http://localhost:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",
    ]
    debug: bool = os.getenv("DEBUG", "True").lower() == "true"

settings = Settings()