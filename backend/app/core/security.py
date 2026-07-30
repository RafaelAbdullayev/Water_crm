from datetime import datetime, timedelta
from typing import Optional
from jose import JWTError, jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from .config import settings
from ..models.user import User
from .database import get_db
import hashlib

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/token")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Проверка пароля с использованием SHA256"""
    return hashlib.sha256(plain_password.encode()).hexdigest() == hashed_password

def get_password_hash(password: str) -> str:
    """Хеширование пароля с использованием SHA256"""
    return hashlib.sha256(password.encode()).hexdigest()

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """Создание JWT токена"""
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=settings.access_token_expire_minutes)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, settings.secret_key, algorithm=settings.algorithm)

async def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db)
) -> Optional[User]:
    """
    Получение текущего пользователя из токена.
    Возвращает None для гостевых запросов (без токена или с невалидным токеном).
    """
    print(f"🔑 Проверка токена: {token[:20]}..." if token else "👤 Гость (без токена)")
    
    if not token:
        print("👤 Гость (без токена)")
        return None
    
    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=[settings.algorithm])
        username: str = payload.get("sub")
        if username is None:
            print("❌ В токене нет username")
            return None
        
        print(f"👤 Имя пользователя из токена: {username}")
        user = db.query(User).filter(User.username == username).first()
        
        if user is None:
            print(f"❌ Пользователь {username} не найден в БД")
            return None
        
        print(f"✅ Пользователь найден: ID={user.id}, {user.full_name}, роль={user.role}")
        return user
        
    except JWTError as e:
        print(f"❌ Ошибка JWT: {e}")
        return None
    except Exception as e:
        print(f"❌ Неизвестная ошибка: {e}")
        return None

async def get_current_admin(
    current_user: Optional[User] = Depends(get_current_user)
) -> User:
    """
    Проверка, что пользователь - администратор.
    Используется для защиты админ-эндпоинтов.
    """
    if not current_user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Требуется авторизация",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    if current_user.role != "admin":
        print(f"❌ Пользователь {current_user.username} не админ (роль: {current_user.role})")
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Доступ запрещен. Требуются права администратора"
        )
    
    print(f"✅ Администратор: {current_user.username}")
    return current_user

async def get_current_user_required(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db)
) -> User:
    """
    Получение текущего пользователя с обязательной авторизацией.
    В отличие от get_current_user, здесь возвращается ошибка если пользователь не авторизован.
    Используется для эндпоинтов, где авторизация обязательна (например, отзывы).
    """
    print(f"🔑 Обязательная проверка токена: {token[:20]}..." if token else "❌ Токен отсутствует")
    
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Требуется авторизация",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=[settings.algorithm])
        username: str = payload.get("sub")
        if username is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Неверный токен",
                headers={"WWW-Authenticate": "Bearer"},
            )
        
        print(f"👤 Имя пользователя из токена: {username}")
        user = db.query(User).filter(User.username == username).first()
        
        if user is None:
            print(f"❌ Пользователь {username} не найден в БД")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Пользователь не найден",
                headers={"WWW-Authenticate": "Bearer"},
            )
        
        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Аккаунт деактивирован"
            )
        
        print(f"✅ Пользователь найден: ID={user.id}, {user.full_name}, роль={user.role}")
        return user
        
    except JWTError as e:
        print(f"❌ Ошибка JWT: {e}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Неверный токен",
            headers={"WWW-Authenticate": "Bearer"},
        )
    except Exception as e:
        print(f"❌ Неизвестная ошибка: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Ошибка авторизации"
        )