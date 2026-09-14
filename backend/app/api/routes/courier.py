"""
API для курьеров.

Курьер видит только заказы в статусах «Новый» и «В пути»,
может взять заказ в работу, позвонить клиенту и отметить доставку.
Никакого доступа к другим данным — только доставка.
"""

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from sqlalchemy import or_
from typing import List, Optional
from datetime import datetime, timedelta
from pydantic import BaseModel

from ...core.database import get_db
from ...core.security import get_current_user, get_current_admin
from ...models.user import User
from ...models.order import Order, OrderStatus, PaymentStatus
from .notifications import send_notification
import asyncio

router = APIRouter(prefix="/courier", tags=["courier"])


class CourierOrderResponse(BaseModel):
    id: int
    customer_name: str
    customer_phone: str
    city: Optional[str]
    delivery_address: str
    quantity: int
    total_price: float
    status: str
    notes: Optional[str]
    created_at: datetime
    product_name: Optional[str]
    product_volume: Optional[float]

    class Config:
        from_attributes = True


def _serialize_order(order: Order) -> dict:
    """Превращает заказ в понятный курьеру вид."""
    return {
        "id": order.id,
        "customer_name": order.customer_name,
        "customer_phone": order.customer_phone,
        "city": order.city,
        "delivery_address": order.delivery_address,
        "quantity": order.quantity,
        "total_price": order.total_price,
        "status": order.status.value if hasattr(order.status, 'value') else str(order.status),
        "notes": order.notes,
        "courier_id": order.courier_id,
        "accepted_at": order.accepted_at,
        "payment_status": order.payment_status.value if hasattr(order.payment_status, 'value') else str(order.payment_status),
        "payment_method": order.payment_method,
        "courier_name": order.courier.full_name if order.courier else None,
        "created_at": order.created_at,
        "product_name": order.product.name if order.product else None,
        "product_volume": order.product.volume_liters if order.product else None,
    }


@router.get("/orders/today")
def get_today_orders(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Заказы на сегодня: только «Новые» и «В пути».
    Курьер видит только то, что нужно везти.
    """
    if current_user.role not in ("admin", "courier"):
        raise HTTPException(status_code=403, detail="Доступ только для курьеров")

    today = datetime.now().date()
    start = datetime.combine(today, datetime.min.time())
    end = start + timedelta(days=1)

    orders = (
        db.query(Order)
        .filter(
            Order.created_at >= start,
            Order.created_at < end,
            Order.status.in_([OrderStatus.NEW, OrderStatus.IN_TRANSIT]),
        )
        .order_by(Order.created_at.asc())
        .all()
    )

    return [_serialize_order(o) for o in orders]


@router.get("/orders/active")
def get_active_orders(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Все активные заказы (новые и в пути), отсортированные по времени."""
    if current_user.role not in ("admin", "courier"):
        raise HTTPException(status_code=403, detail="Доступ только для курьеров")

    orders = (
        db.query(Order)
        .filter(Order.status.in_([OrderStatus.NEW, OrderStatus.IN_TRANSIT]))
        .order_by(Order.created_at.asc())
        .all()
    )

    return [_serialize_order(o) for o in orders]


@router.get("/orders/history")
def get_delivery_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    limit: int = 30,
):
    """История доставок за смену — последние доставленные заказы."""
    if current_user.role not in ("admin", "courier"):
        raise HTTPException(status_code=403, detail="Доступ только для курьеров")

    today = datetime.now().date()
    start = datetime.combine(today, datetime.min.time())

    orders = (
        db.query(Order)
        .filter(
            Order.status == OrderStatus.DELIVERED,
            Order.updated_at >= start,
        )
        .order_by(Order.updated_at.desc())
        .limit(limit)
        .all()
    )

    return [_serialize_order(o) for o in orders]


@router.post("/orders/{order_id}/accept")
def accept_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Взять заказ в работу: Новый → В пути."""
    if current_user.role not in ("admin", "courier"):
        raise HTTPException(status_code=403, detail="Доступ только для курьеров")

    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Заказ не найден")

    if order.status == OrderStatus.IN_TRANSIT:
        return {"message": "Заказ уже в работе", "status": "В пути"}

    if order.status != OrderStatus.NEW:
        raise HTTPException(status_code=400, detail="Можно взять только новый заказ")

    order.status = OrderStatus.IN_TRANSIT
    order.courier_id = current_user.id
    order.accepted_at = datetime.now()
    db.commit()
    db.refresh(order)

    # Уведомляем админа
    asyncio.create_task(send_notification("admin", {
        "type": "order_accepted",
        "message": f"🚚 Курьер {current_user.full_name or current_user.username} взял заказ #{order_id}",
        "order_id": order_id,
        "courier_name": current_user.full_name or current_user.username,
    }))

    return {"message": "Заказ принят в работу", "status": "В пути"}


@router.post("/orders/{order_id}/deliver")
def deliver_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Отметить доставленным: В пути → Доставлен."""
    if current_user.role not in ("admin", "courier"):
        raise HTTPException(status_code=403, detail="Доступ только для курьеров")

    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Заказ не найден")

    if order.status == OrderStatus.DELIVERED:
        return {"message": "Заказ уже доставлен", "status": "Доставлен"}

    if order.status != OrderStatus.IN_TRANSIT:
        raise HTTPException(status_code=400, detail="Сначала примите заказ в работу")

    order.status = OrderStatus.DELIVERED
    order.delivered_at = datetime.now()
    db.commit()
    db.refresh(order)

    return {"message": "Заказ доставлен", "status": "Доставлен"}


@router.post("/orders/{order_id}/cancel")
def cancel_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Отменить заказ."""
    if current_user.role not in ("admin", "courier"):
        raise HTTPException(status_code=403, detail="Доступ только для курьеров")

    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Заказ не найден")

    order.status = OrderStatus.CANCELLED
    db.commit()
    db.refresh(order)

    return {"message": "Заказ отменён", "status": "Отменен"}


@router.get("/my/history")
def get_my_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    limit: int = 50,
):
    """Полная история заказов курьера с оплатой."""
    if current_user.role not in ("admin", "courier"):
        raise HTTPException(status_code=403, detail="Доступ только для курьеров")

    orders = (
        db.query(Order)
        .filter(Order.courier_id == current_user.id)
        .order_by(Order.created_at.desc())
        .limit(limit)
        .all()
    )

    return [_serialize_order(o) for o in orders]


@router.post("/orders/{order_id}/photo")
async def upload_delivery_photo(
    order_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Курьер загружает фото подтверждения доставки."""
    if current_user.role not in ("admin", "courier"):
        raise HTTPException(status_code=403, detail="Доступ только для курьеров")
    
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Заказ не найден")
    
    data = await file.read()
    if not data:
        raise HTTPException(status_code=400, detail="Файл пустой")
    if len(data) > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Файл больше 5 МБ")
    
    # Сохраняем фото
    import os
    import secrets
    
    photo_dir = "/opt/water_crm/courier/delivery-photos"
    os.makedirs(photo_dir, exist_ok=True)
    
    ext = os.path.splitext(file.filename or "")[1] or ".jpg"
    filename = f"order_{order_id}_{secrets.token_hex(4)}{ext}"
    filepath = os.path.join(photo_dir, filename)
    
    with open(filepath, "wb") as f:
        f.write(data)
    
    order.delivery_photo = f"/delivery-photos/{filename}"
    db.commit()
    
    return {"message": "Фото загружено", "photo_url": order.delivery_photo}


@router.post("/orders/{order_id}/signature")
def save_signature(
    order_id: int,
    data: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Курьер сохраняет подпись клиента."""
    if current_user.role not in ("admin", "courier"):
        raise HTTPException(status_code=403, detail="Доступ только для курьеров")
    
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Заказ не найден")
    
    signature = data.get("signature", "")
    if signature:
        order.client_signature = signature
        db.commit()
        return {"message": "Подпись сохранена"}
    
    raise HTTPException(status_code=400, detail="Подпись пустая")


@router.post("/location")
def update_location(
    data: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Курьер отправляет свою геолокацию."""
    if current_user.role not in ("admin", "courier"):
        raise HTTPException(status_code=403, detail="Доступ только для курьеров")
    
    latitude = data.get("latitude")
    longitude = data.get("longitude")
    
    # Здесь можно сохранить в базу или Redis
    # Пока просто возвращаем OK
    
    return {"message": "Локация обновлена", "lat": latitude, "lng": longitude}


@router.get("/orders/{order_id}")
def get_order_detail(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Детали одного заказа — для страницы заказа."""
    if current_user.role not in ("admin", "courier"):
        raise HTTPException(status_code=403, detail="Доступ только для курьеров")

    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Заказ не найден")

    return _serialize_order(order)
