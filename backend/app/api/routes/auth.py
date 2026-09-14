from datetime import datetime, timedelta, timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from ...core.database import get_db
from ...core.security import create_access_token, get_password_hash, get_current_user, get_current_admin, verify_password
from ...models.user import User
from ...models.product import Product
from ...models.order import Order
from ...models.transaction import Transaction, TransactionType

router = APIRouter(prefix="/auth", tags=["auth"])

@router.post("/register")
def register_user(
    user_data: dict,
    db: Session = Depends(get_db)
):
    try:
        existing_user = db.query(User).filter(
            (User.username == user_data.get("username")) | 
            (User.phone == user_data.get("phone"))
        ).first()
        
        if existing_user:
            raise HTTPException(
                status_code=400,
                detail="Пользователь с таким телефоном уже существует"
            )
        
        required_fields = ['username', 'phone', 'full_name', 'password']
        for field in required_fields:
            if not user_data.get(field):
                raise HTTPException(
                    status_code=400,
                    detail=f"Поле '{field}' обязательно для заполнения"
                )
        
        role = user_data.get("role", "user")
        if role == "legal":
            if not user_data.get("company_name") or not user_data.get("inn"):
                raise HTTPException(
                    status_code=400,
                    detail="Для юрлица необходимо указать компанию и ИНН"
                )
        
        db_user = User(
            username=user_data.get("username"),
            phone=user_data.get("phone"),
            email=user_data.get("email"),
            full_name=user_data.get("full_name"),
            company_name=user_data.get("company_name"),
            inn=user_data.get("inn"),
            delivery_address=user_data.get("delivery_address"),
            custom_price=user_data.get("custom_price"),
            balance=0.0,
            hashed_password=get_password_hash(user_data.get("password", "123456")),
            role=role
        )
        
        db.add(db_user)
        db.commit()
        db.refresh(db_user)
        
        return {
            "message": "Пользователь зарегистрирован", 
            "user_id": db_user.id,
            "user": {
                "id": db_user.id,
                "username": db_user.username,
                "phone": db_user.phone,
                "full_name": db_user.full_name,
                "company_name": db_user.company_name,
                "inn": db_user.inn,
                "delivery_address": db_user.delivery_address,
                "custom_price": db_user.custom_price,
                "balance": db_user.balance,
                "role": db_user.role
            }
        }
    except HTTPException:
        # осмысленный код ответа (401/403/404) не должен превращаться в 500
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

login_attempts = {}

@router.post("/token")
def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db)
):
    # Защита от перебора паролей
    ip = form_data.client.host if hasattr(form_data, 'client') else "unknown"
    now = datetime.now()
    attempts = login_attempts.get(ip, [])
    attempts = [t for t in attempts if now - t < timedelta(minutes=15)]
    
    if len(attempts) >= 10:
        raise HTTPException(status_code=429, detail="Слишком много попыток. Подождите 15 минут")
    
    login_attempts[ip] = attempts
    try:
        user = db.query(User).filter(
            (User.username == form_data.username) | 
            (User.phone == form_data.username)
        ).first()
        
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Неверный логин или пароль",
            )
        
        if not verify_password(form_data.password, user.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Неверный логин или пароль",
            )
        
        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Аккаунт заблокирован. Обратитесь к администратору."
            )
        
        access_token = create_access_token(data={"sub": user.username})
        
        return {
            "access_token": access_token,
            "token_type": "bearer",
            "user": {
                "id": user.id,
                "username": user.username,
                "phone": user.phone,
                "full_name": user.full_name,
                "company_name": user.company_name,
                "inn": user.inn,
                "delivery_address": user.delivery_address,
                "custom_price": user.custom_price,
                "balance": user.balance or 0,
                "role": user.role
            }
        }
    except HTTPException:
        # 401 и 403 выше — это осмысленные ответы, а не сбой сервера:
        # пропускаем их как есть, иначе клиент получит 500 вместо кода ошибки
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/me")
def get_current_user_info(
    current_user: User = Depends(get_current_user)
):
    return {
        "id": current_user.id,
        "username": current_user.username,
        "phone": current_user.phone,
        "email": current_user.email,
        "full_name": current_user.full_name,
        "company_name": current_user.company_name,
        "inn": current_user.inn,
        "delivery_address": current_user.delivery_address,
        "custom_price": current_user.custom_price,
        "balance": current_user.balance or 0,
        "role": current_user.role
    }

@router.get("/users")
def get_all_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    users = db.query(User).all()
    return [
        {
            "id": u.id,
            "username": u.username,
            "phone": u.phone,
            "email": u.email,
            "full_name": u.full_name,
            "company_name": u.company_name,
            "inn": u.inn,
            "delivery_address": u.delivery_address,
            "custom_price": u.custom_price,
            "balance": u.balance or 0,
            "role": u.role,
            "is_active": u.is_active,
            "created_at": u.created_at
        }
        for u in users
    ]

@router.put("/users/{user_id}")
def update_user(
    user_id: int,
    user_data: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    
    if "full_name" in user_data and user_data["full_name"] is not None:
        user.full_name = user_data["full_name"]
    if "phone" in user_data and user_data["phone"] is not None:
        user.phone = user_data["phone"]
    if "email" in user_data:
        user.email = user_data["email"]
    if "company_name" in user_data and user_data["company_name"] is not None:
        user.company_name = user_data["company_name"]
    if "inn" in user_data and user_data["inn"] is not None:
        user.inn = user_data["inn"]
    if "delivery_address" in user_data:
        user.delivery_address = user_data["delivery_address"]
    if "custom_price" in user_data:
        user.custom_price = user_data["custom_price"]
    if "is_active" in user_data:
        user.is_active = user_data["is_active"]
    
    db.commit()
    db.refresh(user)
    
    return {
        "message": "Пользователь обновлен",
        "user": {
            "id": user.id,
            "username": user.username,
            "phone": user.phone,
            "full_name": user.full_name,
            "company_name": user.company_name,
            "inn": user.inn,
            "delivery_address": user.delivery_address,
            "custom_price": user.custom_price,
            "balance": user.balance or 0,
            "role": user.role
        }
    }

@router.delete("/users/{user_id}")
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    
    if user.role == "admin":
        raise HTTPException(status_code=403, detail="Нельзя удалить администратора")
    
    db.delete(user)
    db.commit()
    return {"message": "Пользователь удален"}

@router.post("/update-balance")
def update_balance(
    request: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    try:
        user_id = request.get("user_id")
        amount = request.get("amount")
        description = request.get("description", "Пополнение баланса")
        
        if not user_id:
            raise HTTPException(status_code=400, detail="user_id обязателен")
        if amount is None:
            raise HTTPException(status_code=400, detail="amount обязателен")
        
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            raise HTTPException(status_code=404, detail="Пользователь не найден")
        
        old_balance = user.balance or 0
        user.balance = old_balance + float(amount)
        
        transaction = Transaction(
            user_id=user_id,
            amount=float(amount),
            type=TransactionType.INCOME,
            description=description
        )
        db.add(transaction)
        db.commit()
        
        return {
            "message": "Баланс обновлен",
            "old_balance": old_balance,
            "new_balance": user.balance,
            "transaction_id": transaction.id
        }
    except HTTPException:
        # осмысленный код ответа (401/403/404) не должен превращаться в 500
        raise
    except Exception as e:
        print(f"Ошибка: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/balance/{user_id}")
def get_user_balance(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    return {"balance": user.balance or 0}

@router.get("/balances/all")
def get_all_balances(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    users = db.query(User).all()
    return [
        {
            "id": u.id,
            "full_name": u.full_name,
            "company_name": u.company_name,
            "phone": u.phone,
            "balance": u.balance or 0
        }
        for u in users
    ]

@router.delete("/user-orders/{user_id}")
def delete_user_orders(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    try:
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            raise HTTPException(status_code=404, detail="Пользователь не найден")
        
        orders = db.query(Order).filter(
            (Order.user_id == user_id) | (Order.customer_phone == user.phone)
        ).all()
        
        count = len(orders)
        
        if count == 0:
            return {
                "message": f"У пользователя {user.full_name or user.username} нет заказов",
                "user_id": user_id,
                "deleted_count": 0
            }
        
        for order in orders:
            product = db.query(Product).filter(Product.id == order.product_id).first()
            if product:
                product.stock_quantity += order.quantity
        
        db.query(Order).filter(
            (Order.user_id == user_id) | (Order.customer_phone == user.phone)
        ).delete()
        db.commit()
        
        return {
            "message": f"Удалено {count} заказов пользователя {user.full_name or user.username}",
            "user_id": user_id,
            "user_name": user.full_name or user.username,
            "deleted_count": count
        }
    except HTTPException:
        # осмысленный код ответа (401/403/404) не должен превращаться в 500
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
