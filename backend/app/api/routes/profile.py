from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from datetime import datetime

from ...core.database import get_db
from ...core.security import get_current_user, get_current_user_required, get_password_hash, verify_password
from ...models.user import User
from ...models.order import Order
from ...models.product import Product
from ...models.review import Review
from ...models.favorite import Favorite

router = APIRouter(prefix="/profile", tags=["profile"])


# ==================== СХЕМЫ ====================

class ProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    delivery_address: Optional[str] = None


class PasswordChange(BaseModel):
    current_password: str
    new_password: str


class NotificationSettings(BaseModel):
    notify_sms: bool = True
    notify_email: bool = True
    notify_promo: bool = False


class FavoriteCreate(BaseModel):
    product_id: int


def _serialize_user(user: User) -> dict:
    return {
        "id": user.id,
        "username": user.username,
        "phone": user.phone,
        "email": user.email,
        "full_name": user.full_name,
        "company_name": user.company_name,
        "inn": user.inn,
        "delivery_address": user.delivery_address,
        "custom_price": user.custom_price,
        "balance": user.balance or 0,
        "role": user.role,
        "created_at": user.created_at,
        "notify_sms": user.notify_sms if user.notify_sms is not None else True,
        "notify_email": user.notify_email if user.notify_email is not None else True,
        "notify_promo": user.notify_promo if user.notify_promo is not None else False,
    }


# ==================== ПРОФИЛЬ ====================

@router.get("")
@router.get("/", include_in_schema=False)
def get_profile(current_user: User = Depends(get_current_user_required)):
    """Данные текущего пользователя."""
    return _serialize_user(current_user)


@router.put("")
@router.put("/", include_in_schema=False)
def update_profile(
    data: ProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user_required)
):
    """Пользователь редактирует собственный профиль."""
    if data.phone and data.phone != current_user.phone:
        taken = db.query(User).filter(
            User.phone == data.phone, User.id != current_user.id
        ).first()
        if taken:
            raise HTTPException(status_code=400, detail="Этот телефон уже занят другим пользователем")
        current_user.phone = data.phone

    if data.full_name is not None:
        current_user.full_name = data.full_name
    if data.email is not None:
        current_user.email = data.email
    if data.delivery_address is not None:
        current_user.delivery_address = data.delivery_address

    try:
        db.commit()
        db.refresh(current_user)
    except Exception:
        db.rollback()
        raise HTTPException(status_code=500, detail="Ошибка сохранения настроек")
    return {"message": "Профиль обновлён", "user": _serialize_user(current_user)}


@router.post("/change-password")
def change_password(
    data: PasswordChange,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user_required)
):
    """Смена пароля: обязательно подтверждаем знание текущего."""
    if not verify_password(data.current_password, current_user.hashed_password):
        raise HTTPException(status_code=400, detail="Текущий пароль указан неверно")

    if len(data.new_password) < 6:
        raise HTTPException(status_code=400, detail="Новый пароль должен быть не короче 6 символов")

    if data.new_password == data.current_password:
        raise HTTPException(status_code=400, detail="Новый пароль совпадает со старым")

    current_user.hashed_password = get_password_hash(data.new_password)
    db.commit()
    return {"message": "Пароль изменён"}


# ==================== НАСТРОЙКИ УВЕДОМЛЕНИЙ ====================

@router.put("/notifications")
def update_notifications(
    data: NotificationSettings,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user_required)
):
    if data.notify_sms is not None:
        current_user.notify_sms = data.notify_sms
    if data.notify_email is not None:
        current_user.notify_email = data.notify_email
    if data.notify_promo is not None:
        current_user.notify_promo = data.notify_promo

    try:
        db.commit()
        db.refresh(current_user)
    except Exception:
        db.rollback()
        raise HTTPException(status_code=500, detail="Ошибка сохранения настроек")
    return {
        "message": "Настройки сохранены",
        "notify_sms": current_user.notify_sms,
        "notify_email": current_user.notify_email,
        "notify_promo": current_user.notify_promo,
    }


# ==================== МОИ ЗАКАЗЫ ====================

def _serialize_order(order: Order) -> dict:
    return {
        "id": order.id,
        "product_id": order.product_id,
        "product_name": order.product.name if order.product else "Вода",
        "quantity": order.quantity,
        "total_price": order.total_price,
        "delivery_address": order.delivery_address,
        "city": order.city,
        "customer_name": order.customer_name,
        "customer_phone": order.customer_phone,
        "status": order.status.value if hasattr(order.status, "value") else str(order.status),
        "payment_status": order.payment_status.value if hasattr(order.payment_status, "value") else str(order.payment_status),
        "payment_method": getattr(order, "payment_method", None),
        "created_at": order.created_at,
        "updated_at": order.updated_at,
    }


@router.get("/orders")
def get_my_orders(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user_required)
):
    """История заказов текущего пользователя."""
    orders = (
        db.query(Order)
        .filter(Order.user_id == current_user.id)
        .order_by(Order.created_at.desc())
        .all()
    )
    return [_serialize_order(o) for o in orders]


@router.get("/orders/{order_id}")
def get_my_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user_required)
):
    """Детали заказа. Чужой заказ посмотреть нельзя."""
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Заказ не найден")
    if order.user_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Это не ваш заказ")
    return _serialize_order(order)


@router.post("/orders/{order_id}/repeat")
def repeat_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user_required)
):
    """Повторить заказ: создаём новый с теми же позициями по актуальной цене."""
    old = db.query(Order).filter(Order.id == order_id).first()
    if not old:
        raise HTTPException(status_code=404, detail="Заказ не найден")
    if old.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Это не ваш заказ")

    product = db.query(Product).filter(Product.id == old.product_id).first()
    if not product or not product.is_active:
        raise HTTPException(status_code=400, detail="Этот товар больше не продаётся")

    # цена могла измениться — считаем по текущей, чтобы клиент не платил по старой
    price = current_user.custom_price if current_user.custom_price else product.price

    new_order = Order(
        product_id=old.product_id,
        customer_name=old.customer_name,
        customer_phone=old.customer_phone,
        city=old.city,
        delivery_address=old.delivery_address,
        quantity=old.quantity,
        total_price=price * old.quantity,
        user_id=current_user.id,
        is_guest=False,
    )
    db.add(new_order)
    db.commit()
    db.refresh(new_order)
    return {"message": "Заказ повторён", "order": _serialize_order(new_order)}


# ==================== МОИ ОТЗЫВЫ ====================

@router.get("/reviews")
def get_my_reviews(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user_required)
):
    """Отзывы пользователя, включая ещё не одобренные."""
    reviews = (
        db.query(Review)
        .filter(Review.user_id == current_user.id)
        .order_by(Review.created_at.desc())
        .all()
    )
    result = []
    for r in reviews:
        product = db.query(Product).filter(Product.id == r.product_id).first() if r.product_id else None
        result.append({
            "id": r.id,
            "rating": r.rating,
            "comment": r.comment,
            "is_approved": r.is_approved,
            "product_name": product.name if product else None,
            "created_at": r.created_at,
            "updated_at": r.updated_at,
        })
    return result


class MyReviewUpdate(BaseModel):
    rating: Optional[int] = None
    comment: Optional[str] = None


@router.put("/reviews/{review_id}")
def update_my_review(
    review_id: int,
    data: MyReviewUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user_required)
):
    """Правка своего отзыва — только пока модератор его не одобрил."""
    review = db.query(Review).filter(Review.id == review_id).first()
    if not review:
        raise HTTPException(status_code=404, detail="Отзыв не найден")
    if review.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Это не ваш отзыв")
    if review.is_approved:
        raise HTTPException(status_code=400, detail="Одобренный отзыв изменить нельзя")

    if data.rating is not None:
        if data.rating < 1 or data.rating > 5:
            raise HTTPException(status_code=400, detail="Оценка должна быть от 1 до 5")
        review.rating = data.rating
    if data.comment is not None:
        review.comment = data.comment

    db.commit()
    return {"message": "Отзыв обновлён"}


@router.delete("/reviews/{review_id}")
def delete_my_review(
    review_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user_required)
):
    review = db.query(Review).filter(Review.id == review_id).first()
    if not review:
        raise HTTPException(status_code=404, detail="Отзыв не найден")
    if review.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Это не ваш отзыв")

    db.delete(review)
    db.commit()
    return {"message": "Отзыв удалён"}


# ==================== ИЗБРАННОЕ ====================

@router.get("/favorites")
def get_favorites(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user_required)
):
    favorites = (
        db.query(Favorite)
        .filter(Favorite.user_id == current_user.id)
        .order_by(Favorite.created_at.desc())
        .all()
    )
    result = []
    for f in favorites:
        product = f.product
        if not product:
            continue
        result.append({
            "id": f.id,
            "product_id": product.id,
            "name": product.name,
            "price": current_user.custom_price if current_user.custom_price else product.price,
            "volume_liters": product.volume_liters,
            "image_url": product.image_url,
            "is_active": product.is_active,
            "added_at": f.created_at,
        })
    return result


@router.post("/favorites")
def add_favorite(
    data: FavoriteCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user_required)
):
    product = db.query(Product).filter(Product.id == data.product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Товар не найден")

    existing = db.query(Favorite).filter(
        Favorite.user_id == current_user.id,
        Favorite.product_id == data.product_id
    ).first()
    if existing:
        return {"message": "Товар уже в избранном", "id": existing.id}

    favorite = Favorite(user_id=current_user.id, product_id=data.product_id)
    db.add(favorite)
    db.commit()
    db.refresh(favorite)
    return {"message": "Добавлено в избранное", "id": favorite.id}


@router.delete("/favorites/{product_id}")
def remove_favorite(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user_required)
):
    favorite = db.query(Favorite).filter(
        Favorite.user_id == current_user.id,
        Favorite.product_id == product_id
    ).first()
    if not favorite:
        raise HTTPException(status_code=404, detail="Товара нет в избранном")

    db.delete(favorite)
    db.commit()
    return {"message": "Удалено из избранного"}

