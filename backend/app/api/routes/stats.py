"""
Цифры для главной страницы.

Раньше на сайте стояли выдуманные значения: 10 000 клиентов, 50 городов,
99% положительных отзывов. Они не менялись и не имели отношения к делу.
Здесь всё считается из базы, поэтому цифры растут вместе с бизнесом.

Считаем только по одобренным отзывам: неодобренные ещё не видны на
сайте, и учитывать их в средней оценке было бы нечестно.
"""

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from ...core.database import get_db
from ...models.order import Order
from ...models.review import Review
from ...models.user import User

router = APIRouter(prefix="/stats", tags=["stats"])


@router.get("/public")
def public_stats(db: Session = Depends(get_db)):
    """Живые показатели работы: клиенты, города, отзывы."""

    clients = db.query(func.count(User.id)).filter(User.role != "admin").scalar() or 0

    # Города берём из заказов: это места, куда мы правда возили воду,
    # а не города из анкет, где заказа могло и не быть.
    cities = [
        row[0].strip()
        for row in db.query(Order.city).filter(Order.city.isnot(None)).distinct().all()
        if row[0] and row[0].strip()
    ]
    # «Сургут» и «сургут» — один город, поэтому сравниваем без учёта регистра
    unique_cities = {c.lower() for c in cities}

    approved = db.query(Review).filter(Review.is_approved == True).all()  # noqa: E712
    total_reviews = len(approved)
    positive = sum(1 for r in approved if (r.rating or 0) >= 4)

    return {
        "clients": clients,
        "cities": len(unique_cities),
        "reviews": total_reviews,
        "positive_percent": round(positive / total_reviews * 100) if total_reviews else 0,
        "average_rating": round(sum(r.rating or 0 for r in approved) / total_reviews, 1) if total_reviews else 0,
        "orders": db.query(func.count(Order.id)).scalar() or 0,
    }
