import os
import secrets

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from typing import List, Optional
from ...core.database import get_db
from ...core.security import get_current_admin
from ...models.product import Product
from ...models.user import User
from pydantic import BaseModel
from datetime import datetime

router = APIRouter(prefix="/products", tags=["products"])

# ==================== ФОТОГРАФИИ ТОВАРОВ ====================
# Кладём в две папки: рядом с исходниками сайта — чтобы фотография
# пережила пересборку, и в готовый сайт — чтобы она была видна сразу,
# без пересборки.
IMAGE_DIRS = (
    "/opt/water_crm/frontend/public/product-images",
    "/var/www/water_crm/product-images",
)
IMAGE_URL_PREFIX = "/product-images/"
MAX_IMAGE_BYTES = 8 * 1024 * 1024

# Что это за файл, определяем по первым байтам, а не по расширению:
# расширение подделывается одним переименованием.
IMAGE_SIGNATURES = (
    (b"\x89PNG\r\n\x1a\n", "png"),
    (b"\xff\xd8\xff", "jpg"),
    (b"GIF87a", "gif"),
    (b"GIF89a", "gif"),
)

TRANSLIT = {
    "а": "a", "б": "b", "в": "v", "г": "g", "д": "d", "е": "e", "ё": "e",
    "ж": "zh", "з": "z", "и": "i", "й": "y", "к": "k", "л": "l", "м": "m",
    "н": "n", "о": "o", "п": "p", "р": "r", "с": "s", "т": "t", "у": "u",
    "ф": "f", "х": "h", "ц": "c", "ч": "ch", "ш": "sh", "щ": "sch",
    "ъ": "", "ы": "y", "ь": "", "э": "e", "ю": "yu", "я": "ya",
}


def detect_image(data: bytes) -> Optional[str]:
    """Расширение по содержимому. None — это не картинка."""
    for signature, extension in IMAGE_SIGNATURES:
        if data.startswith(signature):
            return extension
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp"
    return None


def safe_image_name(original: str, extension: str) -> str:
    """Имя для адреса: латиница, цифры, дефисы плюс короткий хвост."""
    stem = os.path.splitext(original or "")[0].lower()
    letters = []
    for char in stem:
        if char in TRANSLIT:
            letters.append(TRANSLIT[char])
        elif char.isascii() and char.isalnum():
            letters.append(char)
        else:
            letters.append("-")
    cleaned = "".join(letters)
    while "--" in cleaned:
        cleaned = cleaned.replace("--", "-")
    cleaned = cleaned.strip("-")[:40] or "photo"
    # Хвост нужен, чтобы две разные фотографии с одинаковым именем
    # не затёрли друг друга
    return f"{cleaned}-{secrets.token_hex(3)}.{extension}"


@router.post("/upload-image")
async def upload_image(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_admin)
):
    """Принять фотографию из админки и вернуть адрес, по которому она видна."""
    data = await file.read()

    if not data:
        raise HTTPException(status_code=400, detail="Файл пустой")
    if len(data) > MAX_IMAGE_BYTES:
        raise HTTPException(
            status_code=400,
            detail=f"Файл больше {MAX_IMAGE_BYTES // (1024 * 1024)} МБ",
        )

    extension = detect_image(data)
    if extension is None:
        raise HTTPException(
            status_code=400,
            detail="Это не картинка. Подойдут JPG, PNG, GIF и WebP",
        )

    name = safe_image_name(file.filename, extension)

    saved = 0
    for directory in IMAGE_DIRS:
        try:
            os.makedirs(directory, exist_ok=True)
            with open(os.path.join(directory, name), "wb") as handle:
                handle.write(data)
            saved += 1
        except OSError:
            # Одна папка может быть недоступна — это не повод терять файл
            continue

    if not saved:
        raise HTTPException(status_code=500, detail="Не удалось сохранить файл")

    return {"url": IMAGE_URL_PREFIX + name}

class ProductCreate(BaseModel):
    name: str
    description: Optional[str] = None
    wholesale_price: Optional[float] = None
    wholesale_min_qty: Optional[int] = None
    volume_liters: float
    price: float
    stock_quantity: int
    image_url: Optional[str] = None
    category: Optional[str] = None

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    wholesale_price: Optional[float] = None
    wholesale_min_qty: Optional[int] = None
    volume_liters: Optional[float] = None
    price: Optional[float] = None
    stock_quantity: Optional[int] = None
    image_url: Optional[str] = None
    category: Optional[str] = None

class ProductResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    wholesale_price: Optional[float] = None
    wholesale_min_qty: Optional[int] = None
    volume_liters: float
    price: float
    stock_quantity: int
    image_url: Optional[str]
    category: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: Optional[datetime]

@router.get("", response_model=List[ProductResponse], include_in_schema=False)
@router.get("/", response_model=List[ProductResponse])
def get_products(
    active_only: bool = True,
    db: Session = Depends(get_db)
):
    query = db.query(Product)
    if active_only:
        query = query.filter(Product.is_active == True)
    return query.all()

@router.get("/{product_id}", response_model=ProductResponse)
def get_product(
    product_id: int,
    db: Session = Depends(get_db)
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Товар не найден")
    return product

@router.post("", response_model=ProductResponse, include_in_schema=False)
@router.post("/", response_model=ProductResponse)
def create_product(
    product_data: ProductCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    try:
        product = Product(
            name=product_data.name,
            description=product_data.description,
            wholesale_price=product_data.wholesale_price,
            wholesale_min_qty=product_data.wholesale_min_qty,
            volume_liters=product_data.volume_liters,
            price=product_data.price,
            stock_quantity=product_data.stock_quantity,
            image_url=product_data.image_url,
            category=product_data.category or "Вода",
            is_active=True
        )
        db.add(product)
        db.commit()
        db.refresh(product)
        return product
    except HTTPException:
        # осмысленный код ответа (401/403/404) не должен превращаться в 500
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.put("/{product_id}", response_model=ProductResponse)
def update_product(
    product_id: int,
    product_data: ProductUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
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
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Товар не найден")
    
    product.is_active = False
    db.commit()
    return {"message": "Товар удален"}
