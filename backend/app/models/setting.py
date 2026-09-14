from sqlalchemy import Column, Integer, String, Text, DateTime
from sqlalchemy.sql import func
from ..core.database import Base


class Setting(Base):
    """
    Настройки магазина в виде «ключ — значение».

    Отдельная таблица со столбцом на каждую настройку потребовала бы
    миграции при добавлении любого нового параметра. Здесь достаточно
    записать новый ключ, поэтому значения храним строками и приводим
    к нужному типу при чтении.
    """

    __tablename__ = "settings"

    id = Column(Integer, primary_key=True, index=True)
    key = Column(String(100), unique=True, nullable=False, index=True)
    value = Column(Text, nullable=True)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
