from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from ...core.database import get_db
from ...core.security import get_current_user, get_current_admin
from ...models.invoice import Invoice, InvoiceStatus
from ...models.order import Order
from ...models.user import User
from pydantic import BaseModel
from datetime import datetime

router = APIRouter(prefix="/invoices", tags=["invoices"])

# ==================== СХЕМЫ ====================
class InvoiceCreate(BaseModel):
    order_id: int
    amount: float
    invoice_number: str

class InvoiceUpdate(BaseModel):
    status: str

class InvoiceResponse(BaseModel):
    id: int
    order_id: int
    user_id: int
    invoice_number: str
    amount: float
    status: str
    created_at: datetime
    updated_at: datetime

class OrderInfo(BaseModel):
    id: int
    customer_name: str
    total_price: float
    status: str
    created_at: datetime

class InvoiceWithOrderResponse(InvoiceResponse):
    order: OrderInfo

# ==================== ЭНДПОИНТЫ ====================

@router.post("/", response_model=InvoiceResponse)
def create_invoice(
    invoice_data: InvoiceCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    """Создание счета-фактуры (только админ)"""
    # Проверяем существование заказа
    order = db.query(Order).filter(Order.id == invoice_data.order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Заказ не найден")
    
    # Проверяем уникальность номера счета
    existing = db.query(Invoice).filter(
        Invoice.invoice_number == invoice_data.invoice_number
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Счет с таким номером уже существует")
    
    # Создаем счет
    invoice = Invoice(
        order_id=invoice_data.order_id,
        user_id=order.user_id,
        invoice_number=invoice_data.invoice_number,
        amount=invoice_data.amount,
        status=InvoiceStatus.DRAFT
    )
    
    db.add(invoice)
    db.commit()
    db.refresh(invoice)
    return invoice

@router.get("/", response_model=List[InvoiceResponse])
def get_invoices(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    """Получение всех счетов (только админ)"""
    invoices = db.query(Invoice).order_by(Invoice.created_at.desc()).all()
    return invoices

@router.get("/my-invoices", response_model=List[InvoiceResponse])
def get_my_invoices(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Получение счетов текущего пользователя"""
    invoices = db.query(Invoice).filter(
        Invoice.user_id == current_user.id
    ).order_by(Invoice.created_at.desc()).all()
    return invoices

@router.get("/{invoice_id}", response_model=InvoiceResponse)
def get_invoice(
    invoice_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Получение счета по ID"""
    invoice = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Счет не найден")
    
    # Проверка прав доступа
    if current_user.role != "admin" and invoice.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Доступ запрещен")
    
    return invoice

@router.put("/{invoice_id}")
def update_invoice(
    invoice_id: int,
    invoice_data: InvoiceUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    """Обновление статуса счета (только админ)"""
    invoice = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Счет не найден")
    
    invoice.status = invoice_data.status
    db.commit()
    db.refresh(invoice)
    
    return {
        "message": "Статус счета обновлен",
        "invoice_id": invoice.id,
        "status": invoice.status
    }

@router.delete("/{invoice_id}")
def delete_invoice(
    invoice_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    """Удаление счета (только админ)"""
    invoice = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Счет не найден")
    
    db.delete(invoice)
    db.commit()
    return {"message": "Счет удален"}

@router.get("/by-order/{order_id}", response_model=List[InvoiceResponse])
def get_invoices_by_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Получение счетов по заказу"""
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Заказ не найден")
    
    # Проверка прав
    if current_user.role != "admin" and order.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Доступ запрещен")
    
    invoices = db.query(Invoice).filter(
        Invoice.order_id == order_id
    ).order_by(Invoice.created_at.desc()).all()
    
    return invoices

@router.post("/generate/{order_id}")
def generate_invoice(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    """Автоматическая генерация счета по заказу (админ)"""
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Заказ не найден")
    
    # Проверяем, есть ли уже счет
    existing = db.query(Invoice).filter(Invoice.order_id == order_id).first()
    if existing:
        return {
            "message": "Счет уже существует",
            "invoice_id": existing.id,
            "invoice_number": existing.invoice_number
        }
    
    # Генерируем номер счета
    invoice_count = db.query(Invoice).count() + 1
    invoice_number = f"INV-{datetime.now().strftime('%Y%m')}-{invoice_count:04d}"
    
    # Создаем счет
    invoice = Invoice(
        order_id=order_id,
        user_id=order.user_id,
        invoice_number=invoice_number,
        amount=order.total_price,
        status=InvoiceStatus.DRAFT
    )
    
    db.add(invoice)
    db.commit()
    db.refresh(invoice)
    
    return {
        "message": "Счет создан",
        "invoice_id": invoice.id,
        "invoice_number": invoice.invoice_number,
        "amount": invoice.amount
    }
@router.get("/download/{order_id}")
def download_invoice(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Скачивание PDF накладной"""
    from ...services.pdf_service import generate_invoice_pdf
    
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Заказ не найден")
    
    # Проверка прав
    if current_user.role != "admin" and order.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Доступ запрещен")
    
    user = db.query(User).filter(User.id == order.user_id).first()
    product = db.query(Product).filter(Product.id == order.product_id).first()
    
    if not user or not product:
        raise HTTPException(status_code=404, detail="Данные не найдены")
    
    filename = f"invoice_{order.id}_{datetime.now().strftime('%Y%m%d')}.pdf"
    filepath = generate_invoice_pdf(order, user, product, filename)
    
    from fastapi.responses import FileResponse
    return FileResponse(
        filepath,
        media_type="application/pdf",
        filename=filename
    )