"""Liveness check that the mobile app calls to find out whether the server is reachable."""

from typing import Literal

from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter()


class HealthResponse(BaseModel):
    status: Literal["ok"]


@router.get("/health", tags=["service"])
def health() -> HealthResponse:
    # Answers without touching the database, so it only says that the API process is running.
    return HealthResponse(status="ok")
