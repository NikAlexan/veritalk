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
from sqlalchemy import create_engine, inspect, text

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
        for table in ("reports", "report_findings", "shares")
    }
    assert columns == {
        "reports": {
            "id",
            "user_id",
            "level",
            "languages",
            "model_version",
            "taxonomy_version",
            "created_at",
        },
        # Only the phrase of a finding, without its utterance or its position (RD-2).
        "report_findings": {
            "id",
            "report_id",
            "kind",
            "type",
            "speaker",
            "phrase",
            "unclear",
            "recent",
        },
        # A share keeps the email that the owner entered, not the report or a name (VRT-50).
        "shares": {"id", "report_id", "recipient_email", "created_at", "revoked_at"},
    }
    assert "evidence_phrases" not in inspect(engine).get_table_names()


def test_reports_without_an_owner_are_removed(engine):
    # The prototype reports of migration 0001 have no user, so 0004 deletes them.
    config = Config("alembic.ini")
    command.downgrade(config, "0003")
    with engine.begin() as connection:
        report_id = connection.scalar(
            text(
                "INSERT INTO reports (id, risk_level, model_version) "
                "VALUES (gen_random_uuid(), 'high', 'stub-0') RETURNING id"
            )
        )
        connection.execute(
            text("INSERT INTO evidence_phrases (report_id, phrase) VALUES (:id, 'x')"),
            {"id": report_id},
        )

    command.upgrade(config, "head")

    with engine.connect() as connection:
        assert connection.scalar(text("SELECT count(*) FROM reports")) == 0
