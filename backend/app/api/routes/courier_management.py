"""
Управление курьерами: смены, зарплата, аналитика.
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import Optional
from datetime import datetime, timedelta
from pydantic import BaseModel

from ...core.database import get_db
from ...core.security import get_current_admin
from ...models.user import User
from ...models.order import Order, OrderStatus

router = APIRouter(prefix="/admin/courier-management", tags=["courier-management"])


class ShiftUpdate(BaseModel):
    shift: Optional[str] = None
    salary_per_delivery: Optional[float] = None


@router.put("/courier/{courier_id}/shift")
def update_shift(
    courier_id: int,
    data: ShiftUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Назначить курьера на смену."""
    courier = db.query(User).filter(User.id == courier_id, User.role == "courier").first()
    if not courier:
        raise HTTPException(status_code=404, detail="Курьер не найден")
    
    if data.shift is not None:
        courier.shift = data.shift
    if data.salary_per_delivery is not None:
        courier.salary_per_delivery = data.salary_per_delivery
    
    db.commit()
    return {"message": "Смена обновлена"}


@router.get("/shifts")
def get_shifts(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Все курьеры с их сменами."""
    couriers = db.query(User).filter(User.role == "courier").all()
    return [
        {
            "id": c.id,
            "full_name": c.full_name,
            "shift": c.shift,
            "salary_per_delivery": c.salary_per_delivery,
            "is_active": c.is_active,
        }
        for c in couriers
    ]


@router.get("/courier/{courier_id}/salary")
def get_courier_salary(
    courier_id: int,
    period: str = "today",
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Зарплата курьера за период."""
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
    
    delivered = db.query(Order).filter(
        Order.courier_id == courier_id,
        Order.status == OrderStatus.DELIVERED,
        Order.delivered_at >= start,
    ).all()
    
    total_salary = len(delivered) * (courier.salary_per_delivery or 100)
    
    return {
        "courier": courier.full_name,
        "period": period,
        "delivered_count": len(delivered),
        "salary_per_delivery": courier.salary_per_delivery or 100,
        "total_salary": total_salary,
    }


@router.get("/compare")
def compare_couriers(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Сравнение курьеров."""
    couriers = db.query(User).filter(User.role == "courier").all()
    
    result = []
    for courier in couriers:
        orders = db.query(Order).filter(Order.courier_id == courier.id).all()
        delivered = [o for o in orders if o.status == OrderStatus.DELIVERED]
        
        # Среднее время доставки
        avg_time = 0
        for order in delivered:
            if order.accepted_at and order.delivered_at:
                diff = (order.delivered_at - order.accepted_at).total_seconds()
                avg_time += diff
        
        avg_delivery_time = avg_time / len(delivered) if delivered else 0
        
        result.append({
            "id": courier.id,
            "full_name": courier.full_name,
            "total_orders": len(orders),
            "delivered": len(delivered),
            "avg_delivery_time_minutes": round(avg_delivery_time / 60, 1) if avg_delivery_time else 0,
            "salary": len(delivered) * (courier.salary_per_delivery or 100),
        })
    
    # Сортируем по количеству доставок
    result.sort(key=lambda x: x['delivered'], reverse=True)
    
    return result


class SalaryPayment(BaseModel):
    courier_id: int
    amount: float
    period: str = "today"
    description: Optional[str] = None


@router.post("/salary/pay")
def pay_salary(
    data: SalaryPayment,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Зафиксировать выплату зарплаты курьеру."""
    courier = db.query(User).filter(User.id == data.courier_id, User.role == "courier").first()
    if not courier:
        raise HTTPException(status_code=404, detail="Курьер не найден")
    
    # Уменьшаем баланс курьера (или начисляем)
    courier.balance = (courier.balance or 0) - data.amount
    
    db.commit()
    return {
        "message": f"Выплата {data.amount} ₽ зафиксирована для {courier.full_name}",
        "new_balance": courier.balance,
    }


@router.get("/salary/report/{courier_id}")
def get_salary_report(
    courier_id: int,
    period: str = "today",
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Полный отчёт по зарплате курьера."""
    courier = db.query(User).filter(User.id == courier_id, User.role == "courier").first()
    if not courier:
        raise HTTPException(status_code=404, detail="Курьер не найден")
    
    now = datetime.now()
    if period == "today":
        start = datetime.combine(now.date(), datetime.min.time())
        end = start + timedelta(days=1)
    elif period == "week":
        start = now - timedelta(days=7)
        end = now
    elif period == "month":
        start = now - timedelta(days=30)
        end = now
    else:
        start = datetime.combine(now.date(), datetime.min.time())
        end = start + timedelta(days=1)
    
    orders = db.query(Order).filter(
        Order.courier_id == courier_id,
        Order.status == OrderStatus.DELIVERED,
        Order.delivered_at >= start,
    ).all()
    
    total_delivered = len(orders)
    salary_per_delivery = courier.salary_per_delivery or 100
    total_salary = total_delivered * salary_per_delivery
    
    # Детали по каждому заказу
    order_details = [
        {
            "id": o.id,
            "address": o.delivery_address,
            "total_price": o.total_price,
            "delivered_at": o.delivered_at,
            "salary_for_order": salary_per_delivery,
        }
        for o in orders
    ]
    
    return {
        "courier_id": courier.id,
        "courier_name": courier.full_name,
        "period": period,
        "period_start": start,
        "period_end": end,
        "total_delivered": total_delivered,
        "salary_per_delivery": salary_per_delivery,
        "total_salary": total_salary,
        "orders": order_details,
    }


class BalanceUpdate(BaseModel):
    courier_id: int
    amount: float
    type: str = "add"  # add - начислить, deduct - списать
    description: Optional[str] = None


@router.post("/balance/update")
def update_balance(
    data: BalanceUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Начислить или списать средства с баланса курьера."""
    courier = db.query(User).filter(User.id == data.courier_id, User.role == "courier").first()
    if not courier:
        raise HTTPException(status_code=404, detail="Курьер не найден")
    
    if data.type == "add":
        courier.balance = (courier.balance or 0) + data.amount
        message = f"Начислено {data.amount} ₽ курьеру {courier.full_name}"
    elif data.type == "deduct":
        courier.balance = (courier.balance or 0) - data.amount
        message = f"Списано {data.amount} ₽ у курьера {courier.full_name}"
    else:
        raise HTTPException(status_code=400, detail="Неверный тип операции")
    
    db.commit()
    db.refresh(courier)
    
    return {
        "message": message,
        "new_balance": courier.balance,
    }


@router.get("/salary/all")
def get_all_salaries(
    period: str = "today",
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Зарплаты всех курьеров за период."""
    couriers = db.query(User).filter(User.role == "courier").all()
    
    now = datetime.now()
    if period == "today":
        start = datetime.combine(now.date(), datetime.min.time())
    elif period == "week":
        start = now - timedelta(days=7)
    else:
        start = now - timedelta(days=30)
    
    result = []
    for courier in couriers:
        delivered = db.query(Order).filter(
            Order.courier_id == courier.id,
            Order.status == OrderStatus.DELIVERED,
            Order.delivered_at >= start,
        ).all()
        
        salary = len(delivered) * (courier.salary_per_delivery or 100)
        
        result.append({
            "courier_id": courier.id,
            "courier_name": courier.full_name,
            "phone": courier.phone,
            "shift": courier.shift,
            "delivered_count": len(delivered),
            "salary_per_delivery": courier.salary_per_delivery or 100,
            "total_salary": salary,
            "balance": courier.balance or 0,
        })
    
    return result


@router.get("/analytics")
def get_analytics(
    period: str = "week",
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Аналитика доставок за период."""
    now = datetime.now()
    if period == "week":
        start = now - timedelta(days=7)
        days = 7
    elif period == "month":
        start = now - timedelta(days=30)
        days = 30
    else:
        start = now - timedelta(days=1)
        days = 1
    
    orders = db.query(Order).filter(
        Order.created_at >= start,
    ).all()
    
    delivered = [o for o in orders if o.status == OrderStatus.DELIVERED]
    in_transit = [o for o in orders if o.status == OrderStatus.IN_TRANSIT]
    cancelled = [o for o in orders if o.status == OrderStatus.CANCELLED]
    
    total_revenue = sum(o.total_price for o in delivered)
    
    # По дням
    daily_stats = []
    for i in range(days):
        day = now - timedelta(days=i)
        day_orders = [o for o in delivered if o.delivered_at and o.delivered_at.date() == day.date()]
        daily_stats.append({
            "date": day.strftime("%d.%m"),
            "orders": len(day_orders),
            "revenue": sum(o.total_price for o in day_orders),
        })
    
    return {
        "period": period,
        "total_orders": len(orders),
        "delivered": len(delivered),
        "in_transit": len(in_transit),
        "cancelled": len(cancelled),
        "total_revenue": total_revenue,
        "daily_stats": daily_stats,
    }
