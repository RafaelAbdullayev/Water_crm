from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.models.user import User
import os

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./water_delivery.db")
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def check_users():
    db = SessionLocal()
    try:
        users = db.query(User).all()
        print(f"Всего пользователей: {len(users)}")
        for u in users:
            print(f"ID: {u.id}, Имя: {u.username}, Роль: {u.role}, Активен: {u.is_active}")
    finally:
        db.close()

if __name__ == "__main__":
    check_users()