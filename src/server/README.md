# VeriTalk server

FastAPI server that the mobile app calls. It stores reports in PostgreSQL 18 and never stores the full text of a dialogue.

## Run with Docker Compose

From the repository root:

```bash
cp .env.example .env        # then set POSTGRES_PASSWORD in .env
docker compose up --build
```

Compose starts PostgreSQL, applies the database migrations and starts the API on port 8000. Check it with `curl http://localhost:8000/health`, which answers `{"status":"ok"}`. The interactive API description is at <http://localhost:8000/docs>.

## API

| Endpoint | What it does |
| --- | --- |
| `GET /health` | Answers `{"status": "ok"}` when the server runs |
| `POST /analyze` | Takes `{"text": "..."}` and answers with the risk level and the evidence phrases |

Example:

```bash
curl -X POST http://localhost:8000/analyze -H "Content-Type: application/json" -d '{"text": "Привет, как дела?"}'
```

```json
{ "risk_level": "none", "evidence": [], "model_version": "stub-0" }
```

`risk_level` is one of `none`, `low`, `moderate`, `high`. An empty text or a text longer than 20,000 characters gets 422, and a failed analysis gets 503 with no level. The text of the dialogue is not stored, logged or repeated in error messages.

For now `POST /analyze` uses a stub that finds nothing (`app/analysis.py`). The keyword baseline (VRT-43) replaces it by implementing the same `Analyzer` interface.

### Keyword baseline

`app/keyword_baseline.py` (VRT-43) implements the `Analyzer` interface with the phrase lists in `app/keyword_lists.py` and the level rules of `docs/12-taxonomy.md`, Section V. To switch it on, change `get_analyzer` in `app/analysis.py`:

```python
def get_analyzer() -> Analyzer:
    from app.keyword_baseline import KeywordAnalyzer  # imported here to avoid a circular import

    return KeywordAnalyzer()
```

`test_stub_analyzer_finds_nothing` then has to expect `keywords-1` instead of `stub-0`.

The baseline finds only the phrases on its lists, so *none* means that no listed phrase was found. It does not understand context. `find(text)` also returns the type of each phrase and the protective factors, which the evaluation needs (MR-1). Phrases from the test set must never be added to the lists.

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
| `app/analysis.py` | Analyzer interface and the stub analyzer |
| `app/keyword_baseline.py`, `app/keyword_lists.py` | Keyword baseline and its phrases |
| `app/models.py` | Database tables |
| `app/config.py` | Settings from environment variables |
| `migrations/` | Alembic database migrations |
| `tests/` | pytest tests |
