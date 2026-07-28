from app.core.database import Base, engine
from app.models import user, product, order, invoice, transaction, review

def init_db():
    print("Создание таблиц...")
    Base.metadata.create_all(bind=engine)
    print("Таблицы созданы!")

if __name__ == "__main__":
    init_db()