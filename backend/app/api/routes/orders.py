from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from ...core.database import get_db
from ...core.security import get_current_user, get_current_admin, get_current_user_optional, oauth2_scheme
from ...models.order import Order, OrderStatus, PaymentStatus
from ...models.product import Product
from ...models.user import User
from .notifications import send_notification
import asyncio
from ...models.invoice import Invoice, InvoiceStatus
from ...models.transaction import Transaction, TransactionType
from pydantic import BaseModel
from datetime import datetime
from jose import JWTError, jwt
from ...core.config import settings

router = APIRouter(prefix="/orders", tags=["orders"])


def unit_price(product: Product, quantity: int) -> float:
    """
    Цена за штуку с учётом оптовой.

    Опт включается сам, когда набрано нужное количество: заставлять
    клиента просить скидку неправильно, а считать её вручную — источник
    расхождений между тем, что видно в приложении, и тем, что в заказе.
    """
    wholesale = getattr(product, "wholesale_price", None)
    min_qty = getattr(product, "wholesale_min_qty", None)
    if wholesale and min_qty and quantity >= min_qty:
        return float(wholesale)
    return float(product.price)

class OrderCreate(BaseModel):
    product_id: int
    customer_name: str
    customer_phone: str
    city: Optional[str] = "Москва"
    delivery_address: str
    quantity: int
    total_price: Optional[float] = None
    # Комментарий курьеру: домофон, этаж, удобное время
    notes: Optional[str] = None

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
    notes: Optional[str] = None
    user_id: Optional[int] = None
    is_guest: bool
    created_at: datetime
    updated_at: Optional[datetime] = None

@router.get("", response_model=List[OrderResponse], include_in_schema=False)
@router.get("/", response_model=List[OrderResponse])
def get_orders(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    try:
        orders = db.query(Order).order_by(Order.created_at.desc()).all()
        result = []
        for o in orders:
            product_name = o.product.name if o.product else "Вода"
            result.append({
                "id": o.id,
                "product_id": o.product_id,
                "product_name": product_name,
                "customer_name": o.customer_name,
                "customer_phone": o.customer_phone,
                "city": o.city or "Москва",
                "delivery_address": o.delivery_address,
                "quantity": o.quantity,
                "total_price": o.total_price,
                "status": o.status.value if hasattr(o.status, 'value') else str(o.status),
                "payment_status": o.payment_status.value if hasattr(o.payment_status, 'value') else str(o.payment_status),
                "payment_method": getattr(o, 'payment_method', None),
                "notes": getattr(o, 'notes', None),
                "user_id": o.user_id,
                "is_guest": o.is_guest,
                "created_at": o.created_at,
                "updated_at": o.updated_at
            })
        return result
    except Exception as e:
        print(f"Ошибка получения заказов: {e}")
        return []

@router.get("/statistics")
def get_statistics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    try:
        total_orders = db.query(Order).count()
        total_revenue = db.query(func.sum(Order.total_price)).filter(
            Order.payment_status == PaymentStatus.PAID
        ).scalar() or 0
        new_orders = db.query(Order).filter(Order.status == OrderStatus.NEW).count()
        paid_orders = db.query(Order).filter(Order.payment_status == PaymentStatus.PAID).count()
        pending_orders = db.query(Order).filter(Order.payment_status == PaymentStatus.PENDING).count()
        
        return {
            "total_orders": total_orders,
            "total_revenue": float(total_revenue),
            "new_orders": new_orders,
            "paid_orders": paid_orders,
            "pending_orders": pending_orders
        }
    except Exception as e:
        print(f"Ошибка статистики: {e}")
        return {
            "total_orders": 0,
            "total_revenue": 0.0,
            "new_orders": 0,
            "paid_orders": 0,
            "pending_orders": 0
        }

@router.get("/{order_id}", response_model=OrderResponse)
def get_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Заказ не найден")

    if order.user_id and (not current_user or (current_user.id != order.user_id and current_user.role != "admin")):
        raise HTTPException(status_code=403, detail="Доступ запрещен")

    product = db.query(Product).filter(Product.id == order.product_id).first()

    return {
        "id": order.id,
        "product_id": order.product_id,
        "product_name": product.name if product else "Вода",
        "customer_name": order.customer_name,
        "customer_phone": order.customer_phone,
        "city": order.city or "Москва",
        "delivery_address": order.delivery_address,
        "quantity": order.quantity,
        "total_price": order.total_price,
        "status": order.status.value if hasattr(order.status, 'value') else str(order.status),
        "payment_status": order.payment_status.value if hasattr(order.payment_status, 'value') else str(order.payment_status),
        "payment_method": getattr(order, 'payment_method', None),
        "notes": getattr(order, 'notes', None),
        "user_id": order.user_id,
        "is_guest": order.is_guest,
        "created_at": order.created_at,
        "updated_at": order.updated_at
    }

class OrderPay(BaseModel):
    payment_method: Optional[str] = None

@router.post("/{order_id}/pay", response_model=OrderResponse)
def pay_order(
    order_id: int,
    pay_data: OrderPay,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Заказ не найден")

    if order.user_id and (not current_user or (current_user.id != order.user_id and current_user.role != "admin")):
        raise HTTPException(status_code=403, detail="Доступ запрещен")

    if pay_data.payment_method:
        order.payment_method = pay_data.payment_method

    if order.payment_status != PaymentStatus.PAID:
        order.payment_status = PaymentStatus.PAID

        if order.user_id:
            user = db.query(User).filter(User.id == order.user_id).first()
            if user:
                user.balance = (user.balance or 0) + order.total_price
                transaction = Transaction(
                    user_id=user.id,
                    order_id=order.id,
                    amount=order.total_price,
                    type=TransactionType.ORDER,
                    description=f"Оплата заказа #{order.id}"
                )
                db.add(transaction)

    db.commit()
    db.refresh(order)

    product = db.query(Product).filter(Product.id == order.product_id).first()

    return {
        "id": order.id,
        "product_id": order.product_id,
        "product_name": product.name if product else "Вода",
        "customer_name": order.customer_name,
        "customer_phone": order.customer_phone,
        "city": order.city or "Москва",
        "delivery_address": order.delivery_address,
        "quantity": order.quantity,
        "total_price": order.total_price,
        "status": order.status.value if hasattr(order.status, 'value') else str(order.status),
        "payment_status": order.payment_status.value if hasattr(order.payment_status, 'value') else str(order.payment_status),
        "payment_method": getattr(order, 'payment_method', None),
        "notes": getattr(order, 'notes', None),
        "user_id": order.user_id,
        "is_guest": order.is_guest,
        "created_at": order.created_at,
        "updated_at": order.updated_at
    }

@router.post("", response_model=OrderResponse)
@router.post("/", response_model=OrderResponse, include_in_schema=False)
def create_order(
    order_data: OrderCreate,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    try:
        print("=" * 60)
        print("📝 СОЗДАНИЕ ЗАКАЗА")
        print("=" * 60)
        print(f"  Пользователь: {current_user.id if current_user else 'Гость'}")
        print(f"  Товар ID: {order_data.product_id}")
        print(f"  Количество: {order_data.quantity}")
        print("=" * 60)
        
        product = db.query(Product).filter(Product.id == order_data.product_id).first()
        if not product:
            raise HTTPException(status_code=404, detail="Товар не найден")
        
        if product.stock_quantity < order_data.quantity:
            raise HTTPException(status_code=400, detail="Недостаточно товара на складе")
        
        # Сумму считаем сами, а не берём из запроса: присланному числу
        # доверять нельзя, да и оптовая цена должна применяться одинаково
        # и в приложении, и в заказе
        total_price = unit_price(product, order_data.quantity) * order_data.quantity
        
        if current_user and current_user.role == "legal":
            payment_status = PaymentStatus.PAID
            is_guest = False
        else:
            payment_status = PaymentStatus.PENDING
            is_guest = True
        
        order = Order(
            product_id=order_data.product_id,
            customer_name=order_data.customer_name,
            customer_phone=order_data.customer_phone,
            city=order_data.city,
            delivery_address=order_data.delivery_address,
            quantity=order_data.quantity,
            total_price=total_price,
            user_id=current_user.id if current_user else None,
            is_guest=is_guest,
            notes=(order_data.notes or None),
            status=OrderStatus.NEW,
            payment_status=payment_status
        )
        
        product.stock_quantity -= order_data.quantity
        
        db.add(order)
        db.commit()
        db.refresh(order)
        
        print(f"✅ Заказ #{order.id} создан на сумму {order.total_price} руб.")
        
        if current_user and current_user.role == "legal":
            try:
                invoice_count = db.query(Invoice).count() + 1
                invoice_number = f"INV-{datetime.now().strftime('%Y%m')}-{invoice_count:04d}"
                
                invoice = Invoice(
                    order_id=order.id,
                    user_id=current_user.id,
                    invoice_number=invoice_number,
                    amount=order.total_price,
                    status=InvoiceStatus.SENT
                )
                db.add(invoice)
                db.commit()
                print(f"  📄 Счет #{invoice_number} создан")
                
                transaction = Transaction(
                    user_id=current_user.id,
                    order_id=order.id,
                    amount=order.total_price,
                    type=TransactionType.ORDER,
                    description=f"Оплата заказа #{order.id}"
                )
                db.add(transaction)
                
                current_user.balance = (current_user.balance or 0) + order.total_price
                db.commit()
                print(f"  💰 Баланс обновлен: +{order.total_price} руб.")
                
            except Exception as e:
                print(f"❌ Ошибка создания счета: {e}")
        
        return {
            "id": order.id,
            "product_id": order.product_id,
            "product_name": product.name,
            "customer_name": order.customer_name,
            "customer_phone": order.customer_phone,
            "city": order.city or "Москва",
            "delivery_address": order.delivery_address,
            "quantity": order.quantity,
            "total_price": order.total_price,
            "status": order.status.value if hasattr(order.status, 'value') else str(order.status),
            "payment_status": order.payment_status.value if hasattr(order.payment_status, 'value') else str(order.payment_status),
            "payment_method": getattr(order, 'payment_method', None),
            "notes": getattr(order, 'notes', None),
            "user_id": order.user_id,
            "is_guest": order.is_guest,
            "created_at": order.created_at,
            "updated_at": order.updated_at
        }
    except HTTPException:
        # Понятные ответы вроде «Товар не найден» или «Недостаточно товара
        # на складе» пропускаем как есть: раньше они попадали в общий
        # перехватчик ниже и превращались в 500, и клиент вместо причины
        # видел «ошибка сервера».
        raise
    except Exception as e:
        print(f"❌ Ошибка создания заказа: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.put("/{order_id}")
def update_order(
    order_id: int,
    order_update: OrderUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Заказ не найден")
    
    if order_update.status:
        order.status = order_update.status
    if order_update.payment_status:
        order.payment_status = order_update.payment_status
    if order_update.payment_method:
        order.payment_method = order_update.payment_method
    
    db.commit()
    db.refresh(order)
    
    return {
        "message": "Заказ обновлен",
        "id": order.id,
        "status": order.status.value if hasattr(order.status, 'value') else str(order.status),
        "payment_status": order.payment_status.value if hasattr(order.payment_status, 'value') else str(order.payment_status)
    }

@router.post("/{order_id}/confirm-payment")
def confirm_payment(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    try:
        order = db.query(Order).filter(Order.id == order_id).first()
        if not order:
            raise HTTPException(status_code=404, detail="Заказ не найден")
        
        if order.payment_status == PaymentStatus.PAID:
            return {
                "message": "Заказ уже оплачен",
                "order_id": order.id
            }
        
        order.payment_status = PaymentStatus.PAID
        
        if order.user_id:
            user = db.query(User).filter(User.id == order.user_id).first()
            if user:
                user.balance = (user.balance or 0) + order.total_price
                
                transaction = Transaction(
                    user_id=user.id,
                    order_id=order.id,
                    amount=order.total_price,
                    type=TransactionType.ORDER,
                    description=f"Оплата заказа #{order.id}"
                )
                db.add(transaction)
        
        db.commit()
        db.refresh(order)
        
        return {
            "message": "✅ Оплата подтверждена!",
            "order_id": order.id,
            "payment_status": order.payment_status,
            "total_price": order.total_price
        }
    except HTTPException:
        # осмысленный код ответа (401/403/404) не должен превращаться в 500
        raise
    except Exception as e:
        print(f"❌ Ошибка: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/{order_id}")
def delete_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Заказ не найден")
    
    product = db.query(Product).filter(Product.id == order.product_id).first()
    if product:
        product.stock_quantity += order.quantity
    
    db.delete(order)
    db.commit()
    return {"message": "Заказ удален"}
