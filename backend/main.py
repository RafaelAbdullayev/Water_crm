from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.database import engine, Base
from app.api.routes import auth, products, orders, invoices, finance, reviews
from app.models import user, product, order, invoice, transaction, review

# Создание таблиц
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Green World - Water Delivery API",
    description="API для сервиса доставки воды",
    version="1.0.0"
)

# Настройка CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",
        "*"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Подключение роутеров
app.include_router(auth.router, prefix="/api")
app.include_router(products.router, prefix="/api")
app.include_router(orders.router, prefix="/api")
app.include_router(invoices.router, prefix="/api")
app.include_router(finance.router, prefix="/api")
app.include_router(reviews.router, prefix="/api")  # ← ДОБАВЛЕНО

@app.get("/")
def root():
    return {
        "message": "Green World - Water Delivery API",
        "status": "running",
        "version": "1.0.0",
        "endpoints": {
            "auth": "/api/auth",
            "products": "/api/products",
            "orders": "/api/orders",
            "invoices": "/api/invoices",
            "finance": "/api/finance",
            "reviews": "/api/reviews"
        }
    }

@app.get("/health")
def health_check():
    return {"status": "healthy"}