"""Runs the migrations against a real PostgreSQL. Skipped when TEST_DATABASE_URL is not set.

The tests drop and recreate all tables, so TEST_DATABASE_URL must point to a throwaway database,
never to one with reports that you want to keep.
"""

import os

import pytest
from alembic import command
from alembic.autogenerate import compare_metadata
from alembic.config import Config
from alembic.migration import MigrationContext
from sqlalchemy import create_engine, inspect

from app.models import Base

TEST_DATABASE_URL = os.environ.get("TEST_DATABASE_URL")

pytestmark = pytest.mark.skipif(
    not TEST_DATABASE_URL, reason="needs a throwaway PostgreSQL in TEST_DATABASE_URL"
)


@pytest.fixture
def engine(monkeypatch):
    # migrations/env.py reads DATABASE_URL, so point it at the test database.
    monkeypatch.setenv("DATABASE_URL", TEST_DATABASE_URL)
    config = Config("alembic.ini")
    command.downgrade(config, "base")
    command.upgrade(config, "head")
    engine = create_engine(TEST_DATABASE_URL)
    yield engine
    engine.dispose()


def test_migrations_match_the_models(engine):
    # If someone changes app/models.py without writing a migration, this list is not empty.
    with engine.connect() as connection:
        differences = compare_metadata(MigrationContext.configure(connection), Base.metadata)
    assert differences == []


def test_no_table_can_hold_the_dialogue_text(engine):
    columns = {
        table: {column["name"] for column in inspect(engine).get_columns(table)}
        for table in ("reports", "evidence_phrases")
    }
    assert columns == {
        "reports": {"id", "risk_level", "model_version", "created_at"},
        "evidence_phrases": {"id", "report_id", "phrase", "indicator"},
    }
