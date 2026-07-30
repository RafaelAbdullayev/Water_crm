from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ...core.database import get_db
from ...core.security import get_current_admin
from ...models.user import User
from ...models.order import Order, PaymentStatus
from ...models.transaction import Transaction, TransactionType
from datetime import datetime, timedelta

router = APIRouter(prefix="/finance", tags=["finance"])

@router.get("/report")
def get_financial_report(
    period: str = "month",
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    """Финансовый отчет"""
    now = datetime.now()
    
    if period == "day":
        start_date = now.replace(hour=0, minute=0, second=0, microsecond=0)
    elif period == "week":
        start_date = now - timedelta(days=7)
    elif period == "month":
        start_date = now - timedelta(days=30)
    elif period == "year":
        start_date = now - timedelta(days=365)
    else:
        start_date = now - timedelta(days=30)
    
    # Доходы от заказов
    paid_orders = db.query(Order).filter(
        Order.payment_status == PaymentStatus.PAID,
        Order.updated_at >= start_date
    ).all()
    
    total_income = sum(o.total_price for o in paid_orders) if paid_orders else 0
    
    # Пополнения баланса
    deposits = db.query(Transaction).filter(
        Transaction.type == TransactionType.INCOME,
        Transaction.created_at >= start_date
    ).all()
    
    total_deposits = sum(t.amount for t in deposits) if deposits else 0
    
    # Общая выручка
    total_revenue = total_income + total_deposits
    
    return {
        "period": period,
        "start_date": start_date,
        "end_date": now,
        "total_income": total_income,
        "total_deposits": total_deposits,
        "total_revenue": total_revenue,
        "orders_count": len(paid_orders),
        "orders": [
            {
                "id": o.id,
                "customer_name": o.customer_name,
                "total_price": o.total_price,
                "created_at": o.created_at
            }
            for o in paid_orders[:20]
        ]
    }