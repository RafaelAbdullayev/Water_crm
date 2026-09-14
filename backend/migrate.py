"""
Лёгкая миграция для уже существующей базы.

SQLAlchemy `create_all` создаёт недостающие таблицы, но не добавляет
колонки в таблицы, которые уже есть. Этот скрипт добирает недостающее
и безопасен для повторного запуска.
"""

import os
import sys
from sqlalchemy import create_engine, inspect, text

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./water_delivery.db")

# колонка -> SQL-тип со значением по умолчанию
NEW_USER_COLUMNS = {
    "notify_sms": "BOOLEAN DEFAULT 1",
    "notify_email": "BOOLEAN DEFAULT 1",
    "notify_promo": "BOOLEAN DEFAULT 0",
    "external_id": "VARCHAR(100)",
}

# колонки для обмена с 1С
NEW_PRODUCT_COLUMNS = {
    "external_id": "VARCHAR(100)",
    "category": "VARCHAR(50)",
    # Описание товара для карточки в каталоге
    "description": "VARCHAR(500)",
    # Оптовая цена и количество, с которого она действует
    "wholesale_price": "FLOAT",
    "wholesale_min_qty": "INTEGER",
}

NEW_ORDER_COLUMNS = {
    "external_id": "VARCHAR(100)",
    "exported_at": "DATETIME",
    # Комментарий клиента курьеру: домофон, этаж, удобное время
    "notes": "VARCHAR(500)",
}


def main() -> int:
    engine = create_engine(DATABASE_URL)
    inspector = inspect(engine)

    if "users" not in inspector.get_table_names():
        print("Таблицы users нет — база создастся при запуске приложения, миграция не нужна")
        return 0

    existing = {c["name"] for c in inspector.get_columns("users")}

    def add_columns(table, columns):
        if table not in inspect(engine).get_table_names():
            print(f"Таблицы {table} нет — пропускаю")
            return []
        have = {c["name"] for c in inspect(engine).get_columns(table)}
        done = []
        with engine.begin() as conn:
            for column, ddl in columns.items():
                if column in have:
                    continue
                conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {column} {ddl}"))
                done.append(column)
        if done:
            print(f"Добавлены колонки в {table}:", ", ".join(done))
        else:
            print(f"Колонки в {table} уже на месте")
        return done

    add_columns("users", NEW_USER_COLUMNS)
    add_columns("products", NEW_PRODUCT_COLUMNS)
    add_columns("orders", NEW_ORDER_COLUMNS)

    # новые таблицы create_all создаёт сам при старте приложения
    tables = inspect(engine).get_table_names()
    for table in ("favorites", "settings"):
        if table in tables:
            print(f"Таблица {table} на месте")
        else:
            print(f"Таблица {table} появится при запуске приложения")

    return 0


if __name__ == "__main__":
    sys.exit(main())
