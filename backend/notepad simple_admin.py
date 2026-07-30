import sqlite3
import hashlib

# Хеширование пароля
password = "admin123"
hashed = hashlib.sha256(password.encode()).hexdigest()

# Подключение к SQLite
conn = sqlite3.connect('water_delivery.db')
cursor = conn.cursor()

try:
    # Проверка существования таблицы users
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='users'")
    if cursor.fetchone():
        # Проверка существования администратора
        cursor.execute("SELECT * FROM users WHERE username='admin'")
        if cursor.fetchone():
            print("✅ Администратор уже существует")
        else:
            # Создание администратора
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
    else:
        print("❌ Таблица users не найдена. Запустите сервер сначала.")
        print("Запустите: uvicorn main:app --reload")
except Exception as e:
    print(f"❌ Ошибка: {e}")
finally:
    conn.close()