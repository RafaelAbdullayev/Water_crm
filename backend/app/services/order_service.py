from sqlalchemy.orm import Session
from ..models.order import Order
from ..models.product import Product
from ..models.user import User
from datetime import datetime

def create_order_with_transaction(db: Session, order_data, user_id: int = None):
    product = db.query(Product).filter(Product.id == order_data.product_id).first()
    if not product:
        raise ValueError("Товар не найден")
    
    if product.stock_quantity < order_data.quantity:
        raise ValueError("Недостаточно товара на складе")
    
    total_price = product.price * order_data.quantity
    
    order = Order(
        product_id=order_data.product_id,
        customer_name=order_data.customer_name,
        customer_phone=order_data.customer_phone,
        city=order_data.city,
        delivery_address=order_data.delivery_address,
        quantity=order_data.quantity,
        total_price=total_price,
        user_id=user_id,
        is_guest=user_id is None,
        status="Новый",
        payment_status="Ожидает оплаты"
    )
    
    product.stock_quantity -= order_data.quantity
    db.add(order)
    db.commit()
    db.refresh(order)
    
    return order