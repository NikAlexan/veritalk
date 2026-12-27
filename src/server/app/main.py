"""Creates the FastAPI application and connects the routes."""

from fastapi import FastAPI

from app.routes import health

app = FastAPI(title="VeriTalk API", version="0.1.0")
app.include_router(health.router)
