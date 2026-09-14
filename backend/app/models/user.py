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
    # Смена курьера: morning, day, evening, null
    shift = Column(String(20), nullable=True)
    # Зарплата за одну доставку
    salary_per_delivery = Column(Float, default=100.0)
    hashed_password = Column(String(255), nullable=False)
    role = Column(String(20), default="user")
    is_active = Column(Boolean, default=True)
    # Настройки уведомлений: по умолчанию включены SMS и почта, реклама — нет
    notify_sms = Column(Boolean, default=True)
    notify_email = Column(Boolean, default=True)
    notify_promo = Column(Boolean, default=False)
    # Код контрагента в 1С
    external_id = Column(String(100), nullable=True, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
