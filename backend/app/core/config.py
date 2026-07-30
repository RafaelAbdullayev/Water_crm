import os

class Settings:
    database_url: str = os.getenv("DATABASE_URL", "sqlite:///./water_delivery.db")
    secret_key: str = os.getenv("SECRET_KEY", "your-secret-key-change-in-production")
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 1440

settings = Settings()