import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.models.user import User
from app.core.security import get_password_hash

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./water_delivery.db")
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def create_admin():
    db = SessionLocal()
    try:
        admin = db.query(User).filter(User.role == "admin").first()
        if admin:
            print(f"✅ Администратор уже существует: {admin.username}")
            return
        
        admin = User(
            username="admin",
            phone="+70000000000",
            full_name="Администратор",
            hashed_password=get_password_hash("admin123"),
            role="admin",
            is_active=True,
            balance=0
        )
        db.add(admin)
        db.commit()
        print("✅ Администратор создан!")
        print("   Логин: admin")
        print("   Пароль: admin123")
        print("   ⚠️  Смените пароль после первого входа!")
    except Exception as e:
        print(f"❌ Ошибка: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    create_admin()