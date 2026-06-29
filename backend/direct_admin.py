import sqlite3
import hashlib
import os

# Проверяем существование базы данных
db_path = 'water_delivery.db'
if not os.path.exists(db_path):
    print(f"❌ База данных {db_path} не найдена!")
    print("Сначала запустите сервер: uvicorn main:app --reload")
    exit(1)

# Подключаемся к базе
conn = sqlite3.connect(db_path)
cursor = conn.cursor()

# Проверяем существование таблицы users
cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='users'")
if not cursor.fetchone():
    print("❌ Таблица users не найдена!")
    print("Создаем таблицу users...")
    cursor.execute('''
    CREATE TABLE users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username VARCHAR(50) UNIQUE NOT NULL,
        hashed_password VARCHAR(255) NOT NULL,
        is_active BOOLEAN DEFAULT 1
    )
    ''')
    conn.commit()
    print("✅ Таблица users создана")

# Хешируем пароль
password = "admin123"
hashed = hashlib.sha256(password.encode()).hexdigest()

# Добавляем администратора
try:
    cursor.execute("SELECT * FROM users WHERE username='admin'")
    if cursor.fetchone():
        print("=" * 50)
        print("ℹ️ Администратор уже существует")
        print("=" * 50)
        print("👤 Логин: admin")
        print("🔑 Пароль: admin123")
        print("=" * 50)
    else:
        cursor.execute(
            "INSERT INTO users (username, hashed_password, is_active) VALUES (?, ?, ?)",
            ('admin', hashed, 1)
        )
        conn.commit()
        print("=" * 50)
        print("✅ Администратор успешно создан!")
        print("=" * 50)
        print("👤 Логин: admin")
        print("🔑 Пароль: admin123")
        print("=" * 50)
except Exception as e:
    print(f"❌ Ошибка: {e}")
finally:
    conn.close()