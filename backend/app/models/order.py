from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Enum, Boolean
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from ..core.database import Base
import enum

class OrderStatus(str, enum.Enum):
    NEW = "Новый"
    IN_TRANSIT = "В пути"
    DELIVERED = "Доставлен"
    CANCELLED = "Отменен"

class PaymentStatus(str, enum.Enum):
    PENDING = "Ожидает оплаты"
    PAID = "Оплачен"
    FAILED = "Ошибка"
    CASH = "Наличные"
    CARD = "Карта курьеру"
    INVOICE = "Счет"

class Order(Base):
    __tablename__ = "orders"
    
    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    customer_name = Column(String(100), nullable=False)
    customer_phone = Column(String(20), nullable=False)
    city = Column(String(100), nullable=True)
    delivery_address = Column(String(500), nullable=False)
    quantity = Column(Integer, nullable=False)
    total_price = Column(Float, nullable=False)
    status = Column(Enum(OrderStatus), default=OrderStatus.NEW)
    payment_status = Column(Enum(PaymentStatus), default=PaymentStatus.PENDING)
    payment_method = Column(String(50), nullable=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    # Кто из курьеров взял заказ в работу
    courier_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    # Когда курьер принял заказ в работу
    accepted_at = Column(DateTime(timezone=True), nullable=True)
    # Фото подтверждения доставки
    delivery_photo = Column(String(500), nullable=True)
    # Подпись клиента
    client_signature = Column(String(500), nullable=True)
    # Когда доставлен
    delivered_at = Column(DateTime(timezone=True), nullable=True)
    is_guest = Column(Boolean, default=True)
    # Комментарий клиента курьеру: домофон, этаж, удобное время
    notes = Column(String(500), nullable=True)
    # Номер документа в 1С и отметка о выгрузке
    external_id = Column(String(100), nullable=True, index=True)
    exported_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    product = relationship("Product")
    user = relationship("User", foreign_keys=[user_id])
    courier = relationship("User", foreign_keys=[courier_id])
