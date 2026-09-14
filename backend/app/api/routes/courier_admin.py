"""
API для администратора: полный контроль курьеров.

Админ видит всех курьеров, их заказы, может назначать заказы,
отслеживать статусы и управлять доставкой.
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, timedelta
from pydantic import BaseModel
from typing import Optional

from ...core.database import get_db
from ...core.security import get_current_admin, get_password_hash
from ...models.user import User
from ...models.order import Order, OrderStatus, PaymentStatus

router = APIRouter(prefix="/admin/couriers", tags=["admin-couriers"])


class AssignOrderRequest(BaseModel):
    courier_id: int


def _serialize_order(order: Order) -> dict:
    """Полная информация о заказе для админа."""
    return {
        "id": order.id,
        "customer_name": order.customer_name,
        "customer_phone": order.customer_phone,
        "city": order.city,
        "delivery_address": order.delivery_address,
        "quantity": order.quantity,
        "total_price": order.total_price,
        "status": order.status.value if hasattr(order.status, 'value') else str(order.status),
        "payment_status": order.payment_status.value if hasattr(order.payment_status, 'value') else str(order.payment_status),
        "notes": order.notes,
        "courier_id": order.courier_id,
        "courier_name": order.courier.full_name if order.courier else None,
        "courier_phone": order.courier.phone if order.courier else None,
        "accepted_at": order.accepted_at,
        "delivery_photo": order.delivery_photo,
        "client_signature": order.client_signature,
        "delivered_at": order.delivered_at,
        "delivery_photo": order.delivery_photo,
        "client_signature": order.client_signature,
        "delivered_at": order.delivered_at,
        "payment_status": order.payment_status.value if hasattr(order.payment_status, 'value') else str(order.payment_status),
        "payment_method": order.payment_method,
        "product_name": order.product.name if order.product else None,
        "created_at": order.created_at,
        "updated_at": order.updated_at,
    }


@router.get("/list")
def get_couriers(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Список всех курьеров с полной статистикой."""
    couriers = db.query(User).filter(User.role == "courier").all()
    
    today = datetime.now().date()
    start = datetime.combine(today, datetime.min.time())
    
    result = []
    for courier in couriers:
        # Активные заказы (в работе)
        active_orders = db.query(Order).filter(
            Order.courier_id == courier.id,
            Order.status == OrderStatus.IN_TRANSIT,
        ).order_by(Order.created_at.asc()).all()
        
        # Новые заказы (ещё не взяты)
        new_orders = db.query(Order).filter(
            Order.status == OrderStatus.NEW,
        ).all()
        
        # Доставленные сегодня
        delivered_today = db.query(Order).filter(
            Order.courier_id == courier.id,
            Order.status == OrderStatus.DELIVERED,
            Order.updated_at >= start,
        ).all()
        
        result.append({
            "id": courier.id,
            "username": courier.username,
            "full_name": courier.full_name,
            "phone": courier.phone,
            "is_active": courier.is_active,
            "active_orders": len(active_orders),
            "delivered_today": len(delivered_today),
            "new_orders_available": len(new_orders),
            "active_orders_list": [_serialize_order(o) for o in active_orders],
        })
    
    # Добавляем "Неназначенные заказы"
    unassigned = db.query(Order).filter(
        Order.status == OrderStatus.NEW,
        Order.courier_id == None,
    ).all()
    
    result.append({
        "id": 0,
        "username": "unassigned",
        "full_name": "Неназначенные заказы",
        "phone": "",
        "is_active": True,
        "active_orders": len(unassigned),
        "delivered_today": 0,
        "new_orders_available": len(unassigned),
        "active_orders_list": [_serialize_order(o) for o in unassigned],
    })
    
    return result


@router.get("/courier/{courier_id}/full")
def get_courier_full_info(
    courier_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Максимально полная информация о курьере."""
    courier = db.query(User).filter(User.id == courier_id, User.role == "courier").first()
    if not courier:
        raise HTTPException(status_code=404, detail="Курьер не найден")
    
    # Все заказы курьера
    all_orders = db.query(Order).filter(Order.courier_id == courier_id).order_by(Order.created_at.desc()).limit(100).all()
    
    # Статистика
    today = datetime.now().date()
    start = datetime.combine(today, datetime.min.time())
    
    active_orders = [o for o in all_orders if o.status == OrderStatus.IN_TRANSIT]
    delivered_today = [o for o in all_orders if o.status == OrderStatus.DELIVERED and o.updated_at and o.updated_at.date() == today]
    new_orders = [o for o in all_orders if o.status == OrderStatus.NEW]
    cancelled_orders = [o for o in all_orders if o.status == OrderStatus.CANCELLED]
    
    total_earned = sum(o.total_price for o in delivered_today)
    
    return {
        "courier": {
            "id": courier.id,
            "username": courier.username,
            "full_name": courier.full_name,
            "phone": courier.phone,
            "is_active": courier.is_active,
            "created_at": courier.created_at,
        },
        "statistics": {
            "total_orders": len(all_orders),
            "active_orders": len(active_orders),
            "delivered_today": len(delivered_today),
            "new_orders": len(new_orders),
            "cancelled_orders": len(cancelled_orders),
            "total_earned_today": total_earned,
        },
        "orders": [_serialize_order(o) for o in all_orders],
    }


class CourierCreate(BaseModel):
    username: str
    password: str
    full_name: str
    phone: str

class CourierUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    is_active: Optional[bool] = None


@router.post("/create")
def create_courier(
    data: CourierCreate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Создать нового курьера."""
    existing = db.query(User).filter(User.username == data.username).first()
    if existing:
        raise HTTPException(status_code=400, detail="Логин уже занят")
    
    courier = User(
        username=data.username,
        phone=data.phone,
        full_name=data.full_name,
        hashed_password=get_password_hash(data.password),
        role="courier",
        is_active=True,
        balance=0
    )
    db.add(courier)
    db.commit()
    db.refresh(courier)
    
    return {"message": f"Курьер {courier.full_name} создан", "id": courier.id}


@router.put("/courier/{courier_id}")
def update_courier(
    courier_id: int,
    data: CourierUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Обновить данные курьера."""
    courier = db.query(User).filter(User.id == courier_id, User.role == "courier").first()
    if not courier:
        raise HTTPException(status_code=404, detail="Курьер не найден")
    
    if data.full_name is not None:
        courier.full_name = data.full_name
    if data.phone is not None:
        courier.phone = data.phone
    if data.is_active is not None:
        courier.is_active = data.is_active
    
    db.commit()
    return {"message": "Данные обновлены"}


@router.delete("/courier/{courier_id}")
def delete_courier(
    courier_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Деактивировать курьера."""
    courier = db.query(User).filter(User.id == courier_id, User.role == "courier").first()
    if not courier:
        raise HTTPException(status_code=404, detail="Курьер не найден")
    
    courier.is_active = False
    db.commit()
    return {"message": "Курьер деактивирован"}


class NotificationIn(BaseModel):
    message: str


@router.post("/courier/{courier_id}/notify")
def notify_courier(
    courier_id: int,
    data: NotificationIn,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Отправить уведомление курьеру."""
    courier = db.query(User).filter(User.id == courier_id, User.role == "courier").first()
    if not courier:
        raise HTTPException(status_code=404, detail="Курьер не найден")
    
    # Здесь можно добавить отправку WebSocket уведомления
    return {"message": f"Уведомление отправлено курьеру {courier.full_name}"}


@router.get("/courier/{courier_id}/report")
def get_courier_report(
    courier_id: int,
    period: str = "today",
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Дневной/недельный отчёт курьера."""
    courier = db.query(User).filter(User.id == courier_id, User.role == "courier").first()
    if not courier:
        raise HTTPException(status_code=404, detail="Курьер не найден")
    
    now = datetime.now()
    if period == "today":
        start = datetime.combine(now.date(), datetime.min.time())
    elif period == "week":
        start = now - timedelta(days=7)
    else:
        start = now - timedelta(days=30)
    
    orders = db.query(Order).filter(
        Order.courier_id == courier_id,
        Order.created_at >= start,
    ).all()
    
    delivered = [o for o in orders if o.status == OrderStatus.DELIVERED]
    in_transit = [o for o in orders if o.status == OrderStatus.IN_TRANSIT]
    cancelled = [o for o in orders if o.status == OrderStatus.CANCELLED]
    
    total_earned = sum(o.total_price for o in delivered)
    avg_order = total_earned / len(delivered) if delivered else 0
    
    return {
        "courier": courier.full_name,
        "period": period,
        "total_orders": len(orders),
        "delivered": len(delivered),
        "in_transit": len(in_transit),
        "cancelled": len(cancelled),
        "total_earned": total_earned,
        "avg_order": round(avg_order, 2),
        "orders": [
            {
                "id": o.id,
                "address": o.delivery_address,
                "total": o.total_price,
                "status": o.status.value if hasattr(o.status, 'value') else str(o.status),
                "created_at": o.created_at,
            }
            for o in orders[:50]
        ],
    }


@router.get("/courier/{courier_id}/rating")
def get_courier_rating(
    courier_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Рейтинг курьера на основе доставок."""
    courier = db.query(User).filter(User.id == courier_id, User.role == "courier").first()
    if not courier:
        raise HTTPException(status_code=404, detail="Курьер не найден")
    
    orders = db.query(Order).filter(Order.courier_id == courier_id).all()
    
    delivered = [o for o in orders if o.status == OrderStatus.DELIVERED]
    cancelled = [o for o in orders if o.status == OrderStatus.CANCELLED]
    
    total = len(orders)
    success_rate = (len(delivered) / total * 100) if total > 0 else 0
    
    # Рейтинг от 1 до 5
    if success_rate >= 95:
        rating = 5
    elif success_rate >= 85:
        rating = 4
    elif success_rate >= 70:
        rating = 3
    elif success_rate >= 50:
        rating = 2
    else:
        rating = 1
    
    stars = '⭐' * rating + '☆' * (5 - rating)
    
    return {
        "courier": courier.full_name,
        "rating": rating,
        "stars": stars,
        "total_orders": total,
        "delivered": len(delivered),
        "cancelled": len(cancelled),
        "success_rate": round(success_rate, 1),
    }


@router.get("/orders/all")
def get_all_orders_with_couriers(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Все заказы с информацией о курьерах."""
    orders = db.query(Order).order_by(Order.created_at.desc()).limit(100).all()
    return [_serialize_order(o) for o in orders]


@router.post("/orders/{order_id}/assign")
def assign_order_to_courier(
    order_id: int,
    data: AssignOrderRequest,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Назначить заказ курьеру."""
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Заказ не найден")
    
    courier = db.query(User).filter(User.id == data.courier_id, User.role == "courier").first()
    if not courier:
        raise HTTPException(status_code=404, detail="Курьер не найден")
    
    order.courier_id = courier.id
    if order.status == OrderStatus.NEW:
        order.status = OrderStatus.IN_TRANSIT
    
    db.commit()
    db.refresh(order)
    
    return {"message": f"Заказ #{order_id} назначен курьеру {courier.full_name}", "order": _serialize_order(order)}


@router.post("/orders/{order_id}/unassign")
def unassign_order(
    order_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Снять заказ с курьера (вернуть в новые)."""
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Заказ не найден")
    
    order.courier_id = None
    order.status = OrderStatus.NEW
    db.commit()
    
    return {"message": f"Заказ #{order_id} снят с курьера", "order": _serialize_order(order)}


@router.post("/orders/{order_id}/status")
def update_order_status(
    order_id: int,
    status: str,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Изменить статус заказа (для админа)."""
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Заказ не найден")
    
    status_map = {
        "new": OrderStatus.NEW,
        "in_transit": OrderStatus.IN_TRANSIT,
        "delivered": OrderStatus.DELIVERED,
        "cancelled": OrderStatus.CANCELLED,
    }
    
    if status not in status_map:
        raise HTTPException(status_code=400, detail="Неверный статус")
    
    order.status = status_map[status]
    db.commit()
    db.refresh(order)
    
    return {"message": f"Статус заказа #{order_id} изменён на {order.status.value}", "order": _serialize_order(order)}


@router.get("/{courier_id}/orders")
def get_courier_orders(
    courier_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Все заказы конкретного курьера."""
    courier = db.query(User).filter(User.id == courier_id, User.role == "courier").first()
    if not courier:
        raise HTTPException(status_code=404, detail="Курьер не найден")
    
    orders = db.query(Order).filter(Order.courier_id == courier_id).order_by(Order.created_at.desc()).limit(50).all()
    
    return {
        "courier": {
            "id": courier.id,
            "username": courier.username,
            "full_name": courier.full_name,
            "phone": courier.phone,
        },
        "orders": [_serialize_order(o) for o in orders],
    }
