from app.api.routes import products, orders, auth, finance

# ... внутри app
app.include_router(finance.router, prefix="/api")