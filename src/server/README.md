# VeriTalk server

FastAPI server that the mobile app calls. It stores reports in PostgreSQL 18 and never stores the full text of a dialogue.

## Run with Docker Compose

From the repository root:

```bash
cp .env.example .env        # then set POSTGRES_PASSWORD in .env
docker compose up --build
```

Compose starts PostgreSQL, applies the database migrations and starts the API on port 8000. Check it with `curl http://localhost:8000/health`, which answers `{"status":"ok"}`. The interactive API description is at <http://localhost:8000/docs>.

## Run without Docker

You need Python 3.14 and [uv](https://docs.astral.sh/uv/).

```bash
cd src/server
uv sync
uv run fastapi dev app/main.py --host 0.0.0.0 --port 8000
```

`--host 0.0.0.0` lets a phone on the same Wi-Fi reach the server.

## Checks

```bash
uv run ruff check .
uv run ruff format --check .
uv run pytest
```

`tests/test_migrations.py` needs a throwaway PostgreSQL database and is skipped otherwise. The test drops all tables, so never point it at a database you want to keep:

```bash
TEST_DATABASE_URL=postgresql+psycopg://veritalk:PASSWORD@localhost:5432/veritalk_test uv run pytest
```

CI (`.github/workflows/ci.yml`) runs all of these, including the migration test, on every pull request.

## Database

The tables are defined in `app/models.py` and created by the migrations in `migrations/versions`. After you change a model, write a migration:

```bash
DATABASE_URL=postgresql+psycopg://... uv run alembic revision --autogenerate -m "what changed"
```

Read the generated file before you commit it. The migration test fails if the models and the migrations differ.

## Structure

| Path | Contents |
| --- | --- |
| `app/main.py` | Creates the FastAPI application |
| `app/routes/` | One file per group of endpoints |
| `app/models.py` | Database tables |
| `app/config.py` | Settings from environment variables |
| `migrations/` | Alembic database migrations |
| `tests/` | pytest tests |
