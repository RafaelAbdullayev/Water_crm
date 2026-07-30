from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from ...core.database import get_db
from ...core.security import get_current_admin
from ...models.product import Product
from ...models.user import User
from pydantic import BaseModel
from typing import Optional
from datetime import datetime

router = APIRouter(prefix="/products", tags=["products"])

# Схемы
class ProductCreate(BaseModel):
    name: str
    volume_liters: float
    price: float
    stock_quantity: int
    image_url: Optional[str] = None

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    volume_liters: Optional[float] = None
    price: Optional[float] = None
    stock_quantity: Optional[int] = None
    image_url: Optional[str] = None

class ProductResponse(BaseModel):
    id: int
    name: str
    volume_liters: float
    price: float
    stock_quantity: int
    image_url: Optional[str]
    is_active: bool
    created_at: datetime
    updated_at: Optional[datetime]

# Эндпоинты
@router.get("/", response_model=List[ProductResponse])
def get_products(
    active_only: bool = True,
    db: Session = Depends(get_db)
):
    """Получение списка товаров"""
    query = db.query(Product)
    if active_only:
        query = query.filter(Product.is_active == True)
    return query.all()

@router.get("/{product_id}", response_model=ProductResponse)
def get_product(
    product_id: int,
    db: Session = Depends(get_db)
):
    """Получение товара по ID"""
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Товар не найден")
    return product

@router.post("/", response_model=ProductResponse)
def create_product(
    product_data: ProductCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    """Создание товара (только админ)"""
    try:
        product = Product(
            name=product_data.name,
            volume_liters=product_data.volume_liters,
            price=product_data.price,
            stock_quantity=product_data.stock_quantity,
            image_url=product_data.image_url,
            is_active=True
        )
        db.add(product)
        db.commit()
        db.refresh(product)
        return product
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.put("/{product_id}", response_model=ProductResponse)
def update_product(
    product_id: int,
    product_data: ProductUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    """Обновление товара (только админ)"""
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Товар не найден")
    
    update_data = product_data.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(product, key, value)
    
    db.commit()
    db.refresh(product)
    return product

@router.delete("/{product_id}")
def delete_product(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    """Мягкое удаление товара (только админ)"""
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Товар не найден")
    
    product.is_active = False
    db.commit()
    return {"message": "Товар удален"}