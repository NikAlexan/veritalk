"""Connection to PostgreSQL. The API and the Alembic migrations build the engine the same way."""

from collections.abc import Iterator
from functools import cache

from sqlalchemy import Engine, create_engine
from sqlalchemy.orm import Session

from app.config import database_url


def make_engine() -> Engine:
    """A new engine for DATABASE_URL. migrations/env.py uses it too."""
    # pre_ping replaces connections that the database closed, for example after it restarted.
    return create_engine(database_url(), pool_pre_ping=True)


@cache
def get_engine() -> Engine:
    """The engine of the API process. Created on first use, so /health works without a database."""
    return make_engine()


def get_session() -> Iterator[Session]:
    """FastAPI dependency: one session per request. Tests replace it with their own."""
    with Session(get_engine()) as session:
        yield session
