from sqlalchemy import Column, Integer, String, Boolean, DateTime, Float
from sqlalchemy.sql import func
from ..core.database import Base

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, nullable=False)
    phone = Column(String(20), unique=True, nullable=False)
    email = Column(String(100), nullable=True)
    full_name = Column(String(100), nullable=True)
    company_name = Column(String(200), nullable=True)
    inn = Column(String(20), nullable=True)
    delivery_address = Column(String(500), nullable=True)
    custom_price = Column(Float, nullable=True)
    balance = Column(Float, default=0.0)
    hashed_password = Column(String(255), nullable=False)
    role = Column(String(20), default="user")
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())