from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.database import engine, Base
from app.api.routes import auth, products, orders, invoices, finance, reviews, profile, integration, admin_settings, assistant, stats, uploads, feedback, courier, courier_admin, notifications, courier_management
from app.core.config import settings

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Грин Ворлд - Water Delivery API",
    description="API для сервиса доставки воды",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api")
app.include_router(products.router, prefix="/api")
app.include_router(orders.router, prefix="/api")
app.include_router(invoices.router, prefix="/api")
app.include_router(finance.router, prefix="/api")
app.include_router(reviews.router, prefix="/api")
app.include_router(profile.router, prefix="/api")
app.include_router(integration.router, prefix="/api")
app.include_router(admin_settings.router, prefix="/api")
app.include_router(assistant.router, prefix="/api")
app.include_router(stats.router, prefix="/api")
app.include_router(uploads.router, prefix="/api")
app.include_router(feedback.router, prefix="/api")
app.include_router(courier.router, prefix="/api")
app.include_router(courier_admin.router, prefix="/api")
app.include_router(notifications.router)
app.include_router(courier_management.router, prefix="/api")

@app.get("/")
def root():
    return {
        "message": "Грин Ворлд - Water Delivery API",
        "status": "running",
        "version": "1.0.0",
        "endpoints": {
            "auth": "/api/auth",
            "products": "/api/products",
            "orders": "/api/orders",
            "invoices": "/api/invoices",
            "finance": "/api/finance",
            "reviews": "/api/reviews",
            "profile": "/api/profile",
            "integration": "/api/integration",
            "admin": "/api/admin",
            "assistant": "/api/assistant",
            "stats": "/api/stats",
            "uploads": "/api/uploads",
            "feedback": "/api/feedback"
        }
    }

@app.get("/health")
def health_check():
    return {"status": "healthy"}
