import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.core.database import engine, Base, SessionLocal
from app.models import Product, Order, User
from app.core.security import get_password_hash

def init_database():
    print("Создание таблиц...")
    Base.metadata.create_all(bind=engine)
    print("Таблицы созданы")
    
    db = SessionLocal()
    try:
        admin = db.query(User).filter(User.username == "admin").first()
        if not admin:
            admin = User(
                username="admin",
                hashed_password=get_password_hash("admin123")
            )
            db.add(admin)
            db.commit()
            print("Администратор создан: admin / admin123")
        else:
            print("Администратор уже существует")
    finally:
        db.close()

if __name__ == "__main__":
    init_database()