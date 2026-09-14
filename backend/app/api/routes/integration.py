"""
Обмен данными с 1С.

Авторизация — по ключу в заголовке X-API-Key. Ключ задаётся переменной
окружения INTEGRATION_API_KEY; пока она пуста, обмен полностью выключен,
чтобы данные не оказались доступны без ключа.

Записи сопоставляются по полю external_id: сайт хранит в нём код объекта
из 1С, поэтому повторная выгрузка обновляет запись, а не создаёт вторую.
"""

from fastapi import APIRouter, Depends, HTTPException, Header, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from pydantic import BaseModel
from datetime import datetime, timedelta
import secrets

from ...core.database import get_db
from ...core.config import settings
from ...core.security import get_password_hash
from ...models.user import User
from ...models.order import Order, OrderStatus, PaymentStatus
from ...models.product import Product

router = APIRouter(prefix="/integration", tags=["integration (1C)"])


# ==================== АВТОРИЗАЦИЯ ====================

def require_api_key(x_api_key: Optional[str] = Header(None)):
    """Пропускает запрос только с верным ключом обмена."""
    expected = settings.integration_api_key

    if not expected:
        raise HTTPException(
            status_code=503,
            detail="Обмен с 1С не настроен: задайте INTEGRATION_API_KEY в файле .env",
        )

    if not x_api_key:
        raise HTTPException(status_code=401, detail="Не передан заголовок X-API-Key")

    # Сравнение, устойчивое к подбору ключа по времени ответа.
    # Сравниваем байты, а не строки: на строках compare_digest падает,
    # если в ключе есть нелатинские символы — например, когда его набрали
    # в русской раскладке. Иначе вместо понятного 403 клиент получал бы 500.
    if not secrets.compare_digest(x_api_key.encode("utf-8"), expected.encode("utf-8")):
        raise HTTPException(status_code=403, detail="Неверный ключ обмена")

    return True


# ==================== СХЕМЫ ====================

class ProductIn(BaseModel):
    external_id: str
    name: str
    volume_liters: float
    price: float
    stock_quantity: Optional[int] = None
    is_active: Optional[bool] = True
    image_url: Optional[str] = None


class ProductsIn(BaseModel):
    products: List[ProductIn]


class OrderStatusIn(BaseModel):
    status: Optional[str] = None
    payment_status: Optional[str] = None
    external_id: Optional[str] = None


class CustomerIn(BaseModel):
    external_id: str
    phone: str
    full_name: Optional[str] = None
    company_name: Optional[str] = None
    inn: Optional[str] = None
    email: Optional[str] = None
    delivery_address: Optional[str] = None
    custom_price: Optional[float] = None


class CustomersIn(BaseModel):
    customers: List[CustomerIn]


# ==================== ПРОВЕРКА СВЯЗИ ====================

@router.get("/ping")
def ping(_: bool = Depends(require_api_key), db: Session = Depends(get_db)):
    """Проверка, что ключ верный и база отвечает."""
    return {
        "status": "ok",
        "server_time": datetime.utcnow().isoformat(),
        "counts": {
            "orders": db.query(func.count(Order.id)).scalar() or 0,
            "products": db.query(func.count(Product.id)).scalar() or 0,
            "customers": db.query(func.count(User.id)).scalar() or 0,
        },
    }


# ==================== ЗАКАЗЫ: САЙТ → 1С ====================

def _order_out(o: Order) -> dict:
    return {
        "id": o.id,
        "external_id": o.external_id,
        "created_at": o.created_at.isoformat() if o.created_at else None,
        "customer": {
            "user_id": o.user_id,
            "external_id": o.user.external_id if getattr(o, "user", None) else None,
            "name": o.customer_name,
            "phone": o.customer_phone,
            "is_guest": o.is_guest,
        },
        "delivery": {
            "city": o.city,
            "address": o.delivery_address,
        },
        "items": [
            {
                "product_id": o.product_id,
                "product_external_id": o.product.external_id if o.product else None,
                "name": o.product.name if o.product else "Вода",
                "quantity": o.quantity,
                "price": round(o.total_price / o.quantity, 2) if o.quantity else o.total_price,
                "sum": o.total_price,
            }
        ],
        "total": o.total_price,
        "status": o.status.value if hasattr(o.status, "value") else str(o.status),
        "payment_status": o.payment_status.value if hasattr(o.payment_status, "value") else str(o.payment_status),
        "payment_method": getattr(o, "payment_method", None),
        "exported_at": o.exported_at.isoformat() if o.exported_at else None,
    }


@router.get("/orders")
def get_orders(
    _: bool = Depends(require_api_key),
    db: Session = Depends(get_db),
    since: Optional[str] = Query(None, description="Заказы новее указанной даты, формат 2026-08-01 или 2026-08-01T10:00:00"),
    status: Optional[str] = Query(None, description="Фильтр по статусу, например «Новый»"),
    only_new: bool = Query(False, description="Только ещё не выгруженные в 1С"),
    limit: int = Query(200, le=1000),
):
    """Заказы для загрузки в 1С."""
    query = db.query(Order)

    if since:
        try:
            dt = datetime.fromisoformat(since)
        except ValueError:
            raise HTTPException(status_code=400, detail="Дата since должна быть в формате 2026-08-01 или 2026-08-01T10:00:00")
        query = query.filter(Order.created_at >= dt)

    if status:
        query = query.filter(Order.status == status)

    if only_new:
        query = query.filter(Order.exported_at.is_(None))

    orders = query.order_by(Order.created_at.desc()).limit(limit).all()
    return {"count": len(orders), "orders": [_order_out(o) for o in orders]}


@router.get("/orders/{order_id}")
def get_order(order_id: int, _: bool = Depends(require_api_key), db: Session = Depends(get_db)):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Заказ не найден")
    return _order_out(order)


@router.post("/orders/{order_id}/exported")
def mark_exported(
    order_id: int,
    data: Optional[OrderStatusIn] = None,
    _: bool = Depends(require_api_key),
    db: Session = Depends(get_db),
):
    """Отметка, что 1С забрала заказ. Можно сразу передать свой номер документа."""
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Заказ не найден")

    order.exported_at = datetime.utcnow()
    if data and data.external_id:
        order.external_id = data.external_id

    db.commit()
    return {"message": "Заказ отмечен как выгруженный", "id": order.id, "external_id": order.external_id}


# ==================== СТАТУСЫ: 1С → САЙТ ====================

@router.post("/orders/{order_id}/status")
def update_status(
    order_id: int,
    data: OrderStatusIn,
    _: bool = Depends(require_api_key),
    db: Session = Depends(get_db),
):
    """1С сообщает новый статус заказа — клиент увидит его в личном кабинете."""
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Заказ не найден")

    if data.status:
        allowed = [s.value for s in OrderStatus]
        if data.status not in allowed:
            raise HTTPException(status_code=400, detail=f"Недопустимый статус. Возможные значения: {allowed}")
        order.status = data.status

    if data.payment_status:
        allowed = [s.value for s in PaymentStatus]
        if data.payment_status not in allowed:
            raise HTTPException(status_code=400, detail=f"Недопустимый статус оплаты. Возможные значения: {allowed}")
        order.payment_status = data.payment_status

    if data.external_id:
        order.external_id = data.external_id

    db.commit()
    db.refresh(order)
    return {"message": "Статус обновлён", "order": _order_out(order)}


@router.get("/statuses")
def get_statuses(_: bool = Depends(require_api_key)):
    """Справочник допустимых статусов — чтобы в 1С настроить соответствие."""
    return {
        "order_statuses": [s.value for s in OrderStatus],
        "payment_statuses": [s.value for s in PaymentStatus],
    }


# ==================== ТОВАРЫ: 1С → САЙТ ====================

@router.get("/products")
def get_products(_: bool = Depends(require_api_key), db: Session = Depends(get_db)):
    """Текущий каталог сайта."""
    products = db.query(Product).all()
    return {
        "count": len(products),
        "products": [
            {
                "id": p.id,
                "external_id": p.external_id,
                "name": p.name,
                "volume_liters": p.volume_liters,
                "price": p.price,
                "stock_quantity": p.stock_quantity,
                "is_active": p.is_active,
                "image_url": p.image_url,
            }
            for p in products
        ],
    }


@router.post("/products")
def upsert_products(
    data: ProductsIn,
    _: bool = Depends(require_api_key),
    db: Session = Depends(get_db),
):
    """
    Загрузка номенклатуры из 1С.
    Товар с известным external_id обновляется, новый — создаётся.
    """
    created, updated = [], []

    for item in data.products:
        product = db.query(Product).filter(Product.external_id == item.external_id).first()

        if product:
            product.name = item.name
            product.volume_liters = item.volume_liters
            product.price = item.price
            if item.stock_quantity is not None:
                product.stock_quantity = item.stock_quantity
            if item.is_active is not None:
                product.is_active = item.is_active
            # пустую ссылку не затираем: фото могли загрузить на сайте
            if item.image_url:
                product.image_url = item.image_url
            updated.append(item.external_id)
        else:
            product = Product(
                external_id=item.external_id,
                name=item.name,
                volume_liters=item.volume_liters,
                price=item.price,
                stock_quantity=item.stock_quantity or 0,
                is_active=item.is_active if item.is_active is not None else True,
                image_url=item.image_url,
            )
            db.add(product)
            created.append(item.external_id)

    db.commit()
    return {
        "message": "Номенклатура загружена",
        "created": len(created),
        "updated": len(updated),
        "created_ids": created,
        "updated_ids": updated,
    }


# ==================== КЛИЕНТЫ ====================

@router.get("/customers")
def get_customers(
    _: bool = Depends(require_api_key),
    db: Session = Depends(get_db),
    only_legal: bool = Query(False, description="Только юридические лица"),
):
    """Клиенты сайта для загрузки в 1С."""
    query = db.query(User).filter(User.role != "admin")
    if only_legal:
        query = query.filter(User.role == "legal")

    users = query.all()
    return {
        "count": len(users),
        "customers": [
            {
                "id": u.id,
                "external_id": u.external_id,
                "phone": u.phone,
                "full_name": u.full_name,
                "company_name": u.company_name,
                "inn": u.inn,
                "email": u.email,
                "delivery_address": u.delivery_address,
                "custom_price": u.custom_price,
                "balance": u.balance or 0,
                "type": "Юрлицо" if u.role == "legal" else "Частное лицо",
                "is_active": u.is_active,
                "created_at": u.created_at.isoformat() if u.created_at else None,
            }
            for u in users
        ],
    }


@router.post("/customers")
def upsert_customers(
    data: CustomersIn,
    _: bool = Depends(require_api_key),
    db: Session = Depends(get_db),
):
    """
    Загрузка контрагентов из 1С.
    Ищем по external_id, затем по телефону — чтобы не плодить дубли
    для клиентов, которые уже зарегистрировались на сайте сами.
    """
    created, updated = [], []

    for item in data.customers:
        user = db.query(User).filter(User.external_id == item.external_id).first()
        if not user:
            user = db.query(User).filter(User.phone == item.phone).first()

        if user:
            user.external_id = item.external_id
            if item.full_name:
                user.full_name = item.full_name
            if item.company_name:
                user.company_name = item.company_name
            if item.inn:
                user.inn = item.inn
            if item.email:
                user.email = item.email
            if item.delivery_address:
                user.delivery_address = item.delivery_address
            if item.custom_price is not None:
                user.custom_price = item.custom_price
            updated.append(item.external_id)
        else:
            # пароль задаём случайный: вход клиент получит через
            # восстановление или его заведёт администратор
            user = User(
                external_id=item.external_id,
                username=item.phone,
                phone=item.phone,
                full_name=item.full_name,
                company_name=item.company_name,
                inn=item.inn,
                email=item.email,
                delivery_address=item.delivery_address,
                custom_price=item.custom_price,
                role="legal" if item.company_name else "user",
                hashed_password=get_password_hash(secrets.token_urlsafe(16)),
                balance=0,
            )
            db.add(user)
            created.append(item.external_id)

    db.commit()
    return {
        "message": "Контрагенты загружены",
        "created": len(created),
        "updated": len(updated),
    }


# ==================== СВОДКА ====================

@router.get("/summary")
def get_summary(
    _: bool = Depends(require_api_key),
    db: Session = Depends(get_db),
    days: int = Query(30, le=365),
):
    """Короткая сводка за период — удобно для отчётов в 1С."""
    since = datetime.utcnow() - timedelta(days=days)
    orders = db.query(Order).filter(Order.created_at >= since).all()

    return {
        "period_days": days,
        "orders_count": len(orders),
        "revenue": round(sum(o.total_price for o in orders), 2),
        "not_exported": db.query(func.count(Order.id)).filter(Order.exported_at.is_(None)).scalar() or 0,
        "by_status": {
            s.value: sum(1 for o in orders if (o.status.value if hasattr(o.status, "value") else str(o.status)) == s.value)
            for s in OrderStatus
        },
    }
