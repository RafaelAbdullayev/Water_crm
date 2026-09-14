from sqlalchemy import Column, Integer, String, Float, DateTime, Boolean
from sqlalchemy.sql import func
from ..core.database import Base

class Product(Base):
    __tablename__ = "products"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    # Короткое описание для карточки в каталоге: состав, упаковка, тара
    description = Column(String(500), nullable=True)
    volume_liters = Column(Float, nullable=False)
    price = Column(Float, nullable=False)
    # Оптовая цена и количество, с которого она начинает действовать.
    # Пусто — оптовой цены у товара нет, все платят обычную.
    wholesale_price = Column(Float, nullable=True)
    wholesale_min_qty = Column(Integer, nullable=True)
    stock_quantity = Column(Integer, nullable=False, default=0)
    image_url = Column(String(500), nullable=True)
    # Раздел каталога в приложении: «Вода», «Оборудование», «Услуги».
    # У старых товаров пусто — такие показываем в разделе «Вода».
    category = Column(String(50), nullable=True)
    is_active = Column(Boolean, default=True)
    # Код номенклатуры в 1С — по нему сопоставляем товар при обмене
    external_id = Column(String(100), nullable=True, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
