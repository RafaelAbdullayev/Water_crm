"""
Обратная связь: клиент пишет из приложения, администратор читает.

Отдельно от отзывов: отзыв публикуется на сайте и привязан к заказу,
а это личное обращение, которое видит только администратор.
"""

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ...core.database import get_db
from ...core.security import get_current_admin, get_current_user_optional
from ...models.message import Message
from ...models.user import User

router = APIRouter(prefix="/feedback", tags=["feedback"])

MAX_TEXT = 2000

# Ограничение частоты: без него форму можно завалить сообщениями.
# Считаем по адресу, окно — минута.
RATE_LIMIT = 5
RATE_WINDOW_SECONDS = 60
_recent: dict = {}


class MessageIn(BaseModel):
    text: str
    name: Optional[str] = None
    phone: Optional[str] = None


def _check_rate_limit(request: Request) -> None:
    import time

    who = request.client.host if request.client else "unknown"
    now = time.time()
    times = [t for t in _recent.get(who, []) if now - t < RATE_WINDOW_SECONDS]
    if len(times) >= RATE_LIMIT:
        raise HTTPException(
            status_code=429,
            detail="Слишком много сообщений подряд. Подождите минуту или позвоните нам.",
        )
    times.append(now)
    _recent[who] = times

    if len(_recent) > 500:
        for key in [k for k, v in _recent.items() if not v or now - v[-1] > RATE_WINDOW_SECONDS * 10]:
            _recent.pop(key, None)


@router.post("")
@router.post("/", include_in_schema=False)
def send_message(
    data: MessageIn,
    request: Request,
    db: Session = Depends(get_db),
    # форма работает и без входа: гость получает None вместо 401
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """Принять обращение от клиента."""
    _check_rate_limit(request)

    text = (data.text or "").strip()
    if not text:
        raise HTTPException(status_code=400, detail="Напишите сообщение")
    if len(text) > MAX_TEXT:
        raise HTTPException(status_code=400, detail=f"Сообщение длиннее {MAX_TEXT} символов")

    # Имя и телефон вошедшего клиента подставляем сами: он их уже указывал
    name = (data.name or "").strip() or (current_user.full_name if current_user else "") or None
    phone = (data.phone or "").strip() or (current_user.phone if current_user else "") or None

    message = Message(name=name, phone=phone, text=text)
    db.add(message)
    db.commit()
    db.refresh(message)

    return {"message": "Сообщение отправлено — мы ответим в ближайшее время", "id": message.id}


@router.get("")
@router.get("/", include_in_schema=False)
def list_messages(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
) -> List[dict]:
    """Все обращения, новые сверху."""
    rows = db.query(Message).order_by(Message.created_at.desc()).limit(300).all()
    return [
        {
            "id": m.id,
            "name": m.name,
            "phone": m.phone,
            "text": m.text,
            "is_read": bool(m.is_read),
            "created_at": m.created_at,
        }
        for m in rows
    ]


@router.post("/{message_id}/read")
def mark_read(
    message_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Отметить обращение прочитанным."""
    message = db.query(Message).filter(Message.id == message_id).first()
    if not message:
        raise HTTPException(status_code=404, detail="Сообщение не найдено")
    message.is_read = True
    db.commit()
    return {"message": "Отмечено прочитанным"}
