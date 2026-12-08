from fastapi import FastAPI

from app.api.health import router as health_router
from app.api.routes import router as log_router

app = FastAPI(title="OpsPilot")
app.include_router(health_router)
app.include_router(log_router, prefix="/logs", tags=["Log Analysis"])