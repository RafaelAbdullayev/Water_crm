from app.core.database import SessionLocal, engine, Base
from app.models.user import User
from app.models import product, order, transaction
import hashlib

print("=" * 50)
print("СОЗДАНИЕ АДМИНИСТРАТОРА")
print("=" * 50)

# Создаем таблицы
print("📦 Создание таблиц...")
Base.metadata.create_all(bind=engine)
print("✅ Таблицы созданы")

# Создаем админа
db = SessionLocal()

# Проверяем есть ли админ
admin = db.query(User).filter(User.username == "admin").first()
if admin:
    print(f"✅ Администратор уже существует: {admin.username}")
else:
    admin = User(
        username='admin',
        phone='admin',
        full_name='Администратор',
        hashed_password=hashlib.sha256('admin123'.encode()).hexdigest(),
        role='admin',
        is_active=True,
        balance=0.0
    )
    db.add(admin)
    db.commit()
    
    print("=" * 50)
    print("✅ АДМИНИСТРАТОР СОЗДАН!")
    print("=" * 50)
    print("👤 Логин: admin")
    print("🔑 Пароль: admin123")
    print("=" * 50)

# Проверяем
users = db.query(User).all()
print("\n📋 Все пользователи в БД:")
for u in users:
    print(f"  ID: {u.id}, username: {u.username}, role: {u.role}")

db.close()