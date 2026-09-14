from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class OrderCreate(BaseModel):
    product_id: int
    customer_name: str
    customer_phone: str
    city: str
    delivery_address: str
    quantity: int

class OrderUpdate(BaseModel):
    status: Optional[str] = None
    payment_status: Optional[str] = None
    payment_method: Optional[str] = None

class OrderResponse(BaseModel):
    id: int
    product_id: int
    product_name: str
    customer_name: str
    customer_phone: str
    city: str
    delivery_address: str
    quantity: int
    total_price: float
    status: str
    payment_status: str
    payment_method: Optional[str] = None
    user_id: Optional[int] = None
    is_guest: bool
    created_at: datetime
    updated_at: Optional[datetime] = None