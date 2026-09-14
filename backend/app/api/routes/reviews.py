from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from ...core.database import get_db
from ...core.security import get_current_user, get_current_admin
from ...models.review import Review
from ...models.user import User
from ...models.product import Product
from pydantic import BaseModel
from datetime import datetime

router = APIRouter(prefix="/reviews", tags=["reviews"])

class ReviewCreate(BaseModel):
    order_id: Optional[int] = None
    product_id: Optional[int] = None
    rating: int
    comment: Optional[str] = None

class ReviewResponse(BaseModel):
    id: int
    user_id: int
    user_name: str
    order_id: Optional[int]
    product_id: Optional[int]
    product_name: Optional[str]
    rating: int
    comment: Optional[str]
    is_approved: bool
    created_at: datetime
    updated_at: Optional[datetime]

@router.post("", response_model=ReviewResponse, include_in_schema=False)
@router.post("/", response_model=ReviewResponse)
def create_review(
    review_data: ReviewCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        if not current_user:
            raise HTTPException(status_code=401, detail="Требуется авторизация")
        
        if review_data.rating < 1 or review_data.rating > 5:
            raise HTTPException(status_code=400, detail="Рейтинг должен быть от 1 до 5")
        
        review = Review(
            user_id=current_user.id,
            order_id=review_data.order_id,
            product_id=review_data.product_id,
            rating=review_data.rating,
            comment=review_data.comment,
            is_approved=False
        )
        
        db.add(review)
        db.commit()
        db.refresh(review)
        
        return {
            "id": review.id,
            "user_id": review.user_id,
            "user_name": current_user.full_name or current_user.username or "Пользователь",
            "order_id": review.order_id,
            "product_id": review.product_id,
            "product_name": None,
            "rating": review.rating,
            "comment": review.comment,
            "is_approved": review.is_approved,
            "created_at": review.created_at,
            "updated_at": review.updated_at
        }
    except HTTPException:
        # осмысленный код ответа (401/403/404) не должен превращаться в 500
        raise
    except Exception as e:
        print(f"Ошибка создания отзыва: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("", response_model=List[ReviewResponse], include_in_schema=False)
@router.get("/", response_model=List[ReviewResponse])
def get_reviews(
    product_id: Optional[int] = None,
    approved_only: bool = True,
    db: Session = Depends(get_db)
):
    try:
        query = db.query(Review)
        if approved_only:
            query = query.filter(Review.is_approved == True)
        if product_id:
            query = query.filter(Review.product_id == product_id)
        
        reviews = query.order_by(Review.created_at.desc()).all()
        
        result = []
        for r in reviews:
            user = db.query(User).filter(User.id == r.user_id).first()
            product = db.query(Product).filter(Product.id == r.product_id).first() if r.product_id else None
            
            result.append({
                "id": r.id,
                "user_id": r.user_id,
                "user_name": user.full_name or user.username if user else "Пользователь",
                "order_id": r.order_id,
                "product_id": r.product_id,
                "product_name": product.name if product else None,
                "rating": r.rating,
                "comment": r.comment,
                "is_approved": r.is_approved,
                "created_at": r.created_at,
                "updated_at": r.updated_at
            })
        
        return result
    except HTTPException:
        # осмысленный код ответа (401/403/404) не должен превращаться в 500
        raise
    except Exception as e:
        print(f"Ошибка получения отзывов: {e}")
        return []

@router.get("/admin", response_model=List[ReviewResponse])
def get_all_reviews_admin(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    try:
        if not current_user or current_user.role != "admin":
            raise HTTPException(status_code=403, detail="Доступ запрещен")
        
        reviews = db.query(Review).order_by(Review.created_at.desc()).all()
        
        result = []
        for r in reviews:
            user = db.query(User).filter(User.id == r.user_id).first()
            product = db.query(Product).filter(Product.id == r.product_id).first() if r.product_id else None
            
            result.append({
                "id": r.id,
                "user_id": r.user_id,
                "user_name": user.full_name or user.username if user else "Пользователь",
                "order_id": r.order_id,
                "product_id": r.product_id,
                "product_name": product.name if product else None,
                "rating": r.rating,
                "comment": r.comment,
                "is_approved": r.is_approved,
                "created_at": r.created_at,
                "updated_at": r.updated_at
            })
        
        return result
    except HTTPException:
        # осмысленный код ответа (401/403/404) не должен превращаться в 500
        raise
    except Exception as e:
        print(f"Ошибка получения отзывов админом: {e}")
        return []

class ReviewUpdate(BaseModel):
    rating: Optional[int] = None
    comment: Optional[str] = None
    is_approved: Optional[bool] = None

@router.put("/{review_id}", response_model=ReviewResponse)
def update_review(
    review_id: int,
    review_data: ReviewUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    """Редактирование отзыва администратором перед публикацией."""
    if not current_user or current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Доступ запрещен")

    review = db.query(Review).filter(Review.id == review_id).first()
    if not review:
        raise HTTPException(status_code=404, detail="Отзыв не найден")

    if review_data.rating is not None:
        if review_data.rating < 1 or review_data.rating > 5:
            raise HTTPException(status_code=400, detail="Рейтинг должен быть от 1 до 5")
        review.rating = review_data.rating

    if review_data.comment is not None:
        review.comment = review_data.comment

    if review_data.is_approved is not None:
        review.is_approved = review_data.is_approved

    db.commit()
    db.refresh(review)

    user = db.query(User).filter(User.id == review.user_id).first()
    product = db.query(Product).filter(Product.id == review.product_id).first() if review.product_id else None

    return {
        "id": review.id,
        "user_id": review.user_id,
        "user_name": (user.full_name or user.username) if user else "Пользователь",
        "order_id": review.order_id,
        "product_id": review.product_id,
        "product_name": product.name if product else None,
        "rating": review.rating,
        "comment": review.comment,
        "is_approved": review.is_approved,
        "created_at": review.created_at,
        "updated_at": review.updated_at
    }

@router.put("/{review_id}/reject")
def reject_review(
    review_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    """Отклонение отзыва: снимаем публикацию, но запись сохраняем."""
    if not current_user or current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Доступ запрещен")

    review = db.query(Review).filter(Review.id == review_id).first()
    if not review:
        raise HTTPException(status_code=404, detail="Отзыв не найден")

    review.is_approved = False
    db.commit()

    return {"message": "Отзыв отклонен", "review_id": review.id}

@router.put("/{review_id}/approve")
def approve_review(
    review_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    try:
        if not current_user or current_user.role != "admin":
            raise HTTPException(status_code=403, detail="Доступ запрещен")
        
        review = db.query(Review).filter(Review.id == review_id).first()
        if not review:
            raise HTTPException(status_code=404, detail="Отзыв не найден")
        
        review.is_approved = True
        db.commit()
        db.refresh(review)
        
        return {"message": "Отзыв одобрен", "review_id": review.id}
    except HTTPException:
        # осмысленный код ответа (401/403/404) не должен превращаться в 500
        raise
    except Exception as e:
        print(f"Ошибка одобрения отзыва: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/{review_id}")
def delete_review(
    review_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    try:
        if not current_user or current_user.role != "admin":
            raise HTTPException(status_code=403, detail="Доступ запрещен")
        
        review = db.query(Review).filter(Review.id == review_id).first()
        if not review:
            raise HTTPException(status_code=404, detail="Отзыв не найден")
        
        db.delete(review)
        db.commit()
        
        return {"message": "Отзыв удален"}
    except HTTPException:
        # осмысленный код ответа (401/403/404) не должен превращаться в 500
        raise
    except Exception as e:
        print(f"Ошибка удаления отзыва: {e}")
        raise HTTPException(status_code=500, detail=str(e))
