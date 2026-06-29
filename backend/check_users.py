from app.core.database import SessionLocal
from app.models.user import User

db = SessionLocal()
users = db.query(User).all()

print("=" * 50)
print("📋 ВСЕ ПОЛЬЗОВАТЕЛИ В БД")
print("=" * 50)

if users:
    for u in users:
        print(f"ID: {u.id}")
        print(f"  username: {u.username}")
        print(f"  phone: {u.phone}")
        print(f"  full_name: {u.full_name}")
        print(f"  company_name: {u.company_name}")
        print(f"  role: {u.role}")
        print(f"  balance: {u.balance}")
        print("-" * 30)
else:
    print("❌ Пользователей нет!")

db.close()