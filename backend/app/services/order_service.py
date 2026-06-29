from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from datetime import datetime, timedelta
from ..models.order import Order, OrderStatus
from ..schemas.order import OrderCreate, OrderUpdate
from .product_service import ProductService

class OrderService:
    def __init__(self, db: Session):
        self.db = db
        self.product_service = ProductService(db)
    
    def get_orders(self, status: Optional[OrderStatus] = None) -> List[Order]:
        query = self.db.query(Order)
        if status:
            query = query.filter(Order.status == status)
        return query.order_by(Order.created_at.desc()).all()
    
    def get_order(self, order_id: int) -> Optional[Order]:
        return self.db.query(Order).filter(Order.id == order_id).first()
    
    def create_order(self, order_data: OrderCreate) -> Optional[Order]:
        product = self.product_service.get_product(order_data.product_id)
        if not product or product.stock_quantity < order_data.quantity:
            return None
        total_price = product.price * order_data.quantity
        order = Order(**order_data.model_dump(), total_price=total_price)
        self.db.add(order)
        self.product_service.decrease_stock(product.id, order_data.quantity)
        self.db.commit()
        self.db.refresh(order)
        return order
    
    def update_order_status(self, order_id: int, status: OrderStatus) -> Optional[Order]:
        order = self.get_order(order_id)
        if not order:
            return None
        order.status = status
        self.db.commit()
        self.db.refresh(order)
        return order
    
    def get_statistics(self) -> dict:
        total_revenue = self.db.query(func.sum(Order.total_price)).filter(
            Order.status == OrderStatus.DELIVERED
        ).scalar() or 0.0
        total_orders = self.db.query(func.count(Order.id)).scalar() or 0
        new_orders = self.db.query(func.count(Order.id)).filter(
            Order.status == OrderStatus.NEW
        ).scalar() or 0
        week_ago = datetime.now() - timedelta(days=7)
        recent_orders = self.db.query(func.count(Order.id)).filter(
            Order.created_at >= week_ago
        ).scalar() or 0
        return {
            "total_revenue": float(total_revenue),
            "total_orders": total_orders,
            "new_orders": new_orders,
            "recent_orders": recent_orders
        }