from sqlalchemy import Column, Integer, String, Text, DateTime, Boolean
from sqlalchemy.sql import func

from ..core.database import Base


class Message(Base):
    """
    Сообщение из обратной связи.

    Клиент пишет из приложения, администратор читает в панели.
    Храним контакты отдельно от текста: по ним перезванивают,
    а искать телефон внутри письма неудобно.
    """

    __tablename__ = "messages"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=True)
    phone = Column(String(30), nullable=True)
    text = Column(Text, nullable=False)
    # Прочитано ли администратором: непрочитанные видно по счётчику
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
