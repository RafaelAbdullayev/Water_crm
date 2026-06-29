from pydantic import BaseModel, Field, ConfigDict
from datetime import datetime
from typing import Optional
from enum import Enum

class OrderStatus(str, Enum):
    NEW = "Новый"
    IN_TRANSIT = "В пути"
    DELIVERED = "Доставлен"

class OrderCreate(BaseModel):
    product_id: int = Field(..., gt=0)
    customer_name: str = Field(..., min_length=1, max_length=100)
    customer_phone: str = Field(..., min_length=5, max_length=20)
    city: str = Field(..., min_length=1, max_length=100)
    delivery_address: str = Field(..., min_length=1, max_length=500)
    quantity: int = Field(..., gt=0)

class OrderUpdate(BaseModel):
    status: Optional[OrderStatus] = None

class OrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    product_id: int
    customer_name: str
    customer_phone: str
    city: str
    delivery_address: str
    quantity: int
    total_price: float
    status: OrderStatus
    created_at: datetime
    updated_at: Optional[datetime]
    product_name: Optional[str] = None
    product_volume: Optional[float] = None