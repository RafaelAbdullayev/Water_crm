from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class UserCreate(BaseModel):
    username: str
    phone: str
    email: Optional[str] = None
    full_name: str
    company_name: Optional[str] = None
    inn: Optional[str] = None
    delivery_address: Optional[str] = None
    custom_price: Optional[float] = None
    password: str
    role: str = "user"

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    company_name: Optional[str] = None
    inn: Optional[str] = None
    delivery_address: Optional[str] = None
    custom_price: Optional[float] = None
    is_active: Optional[bool] = None

class UserResponse(BaseModel):
    id: int
    username: str
    phone: str
    email: Optional[str]
    full_name: str
    company_name: Optional[str]
    inn: Optional[str]
    delivery_address: Optional[str]
    custom_price: Optional[float]
    balance: float
    role: str
    is_active: bool
    created_at: datetime