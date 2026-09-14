from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class ProductCreate(BaseModel):
    name: str
    volume_liters: float
    price: float
    stock_quantity: int
    image_url: Optional[str] = None

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    volume_liters: Optional[float] = None
    price: Optional[float] = None
    stock_quantity: Optional[int] = None
    image_url: Optional[str] = None

class ProductResponse(BaseModel):
    id: int
    name: str
    volume_liters: float
    price: float
    stock_quantity: int
    image_url: Optional[str]
    is_active: bool
    created_at: datetime
    updated_at: Optional[datetime]