# VeriTalk server

FastAPI server that the mobile app calls. It stores reports in PostgreSQL 18 and never stores the full text of a dialogue.

## Run with Docker Compose

From the repository root:

```bash
cp .env.example .env        # then set POSTGRES_PASSWORD and JWT_SECRET in .env
docker compose up --build
```

Compose starts PostgreSQL, applies the database migrations and starts the API on port 8000. Check it with `curl http://localhost:8000/health`, which answers `{"status":"ok"}`. The interactive API description is at <http://localhost:8000/docs>.

## API

| Endpoint | What it does |
| --- | --- |
| `GET /health` | Answers `{"status": "ok"}` when the server runs |
| `POST /analyze` | Takes `{"text": "..."}` and answers with the risk level and the evidence phrases |
| `POST /v0/auth/register` | Creates an account from an email and a password, and signs the user in |
| `POST /v0/auth/sign-in` | Signs in with the email and the password |
| `POST /v0/auth/refresh` | Exchanges the refresh token for new tokens |
| `POST /v0/auth/sign-out` | Revokes the refresh token of this session |
| `GET /v0/me` | The signed-in user |
| `DELETE /v0/me` | Deletes the account, its sessions and its consent records |
| `GET /v0/consents` | The state of the analysis consent and the storage consent |
| `PUT /v0/consents/{scope}` | Gives or withdraws one consent, `analysis` or `storage` |
| `POST /reports` | Saves the answer of `POST /analyze` and answers 201 with the saved report |
| `GET /reports` | Lists the saved reports, newest first, without their phrases |
| `GET /reports/{id}` | Opens one saved report |
| `DELETE /reports/{id}` | Deletes one report with its phrases |
| `DELETE /reports` | Deletes all reports |

Example:

```bash
curl -X POST http://localhost:8000/analyze -H "Content-Type: application/json" -d '{"text": "Привет, как дела?"}'
```

```json
{ "risk_level": "none", "evidence": [], "model_version": "stub-0" }
```

`risk_level` is one of `none`, `low`, `moderate`, `high`. An empty text or a text longer than 20,000 characters gets 422, and a failed analysis gets 503 with no level. The text of the dialogue is not stored, logged or repeated in error messages.

For now `POST /analyze` uses a stub that finds nothing (`app/analysis.py`). The keyword baseline (VRT-43) replaces it by implementing the same `Analyzer` interface.

### Reports

The `/reports` endpoints are a prototype, like `POST /analyze`: they have no sign-in and no `/v0` prefix. They are replaced by the endpoints of `api/openapi.yaml` once sign-in, consent and `POST /analyses` exist. A report keeps only the level, the evidence phrases (at most 50, each at most 300 characters), the analyzer version and the date, never the text of the dialogue.

Save the answer of `POST /analyze` as it is:

```bash
curl -X POST http://localhost:8000/reports -H "Content-Type: application/json" -d '{"risk_level": "none", "evidence": [], "model_version": "stub-0"}'
```

```json
{ "id": "8c5e2a1f-3f7b-4d0e-9a51-1b2c3d4e5f60", "risk_level": "none", "model_version": "stub-0", "created_at": "2026-12-28T10:15:00Z", "evidence": [] }
```

`GET /reports` answers `{"items": [...], "next_cursor": ...}`. Each item has `id`, `risk_level`, `model_version` and `created_at`. It takes `limit` (1 to 100, 20 by default) and `cursor`, the `next_cursor` of the previous page; `next_cursor` is `null` on the last page. A delete answers 204. A report that does not exist gets 404 with `{"type": "about:blank", "title": "Not found", "status": 404, "code": "not_found"}` (`application/problem+json`).

## Sign-in

The `/v0` endpoints follow the contract in `api/openapi.yaml` and answer errors in the Problem Details format with a stable `code`.

- Registration and sign-in answer with an access token (a JWT that lives 15 minutes), a refresh token (lives 30 days) and the user. Other requests send the access token as `Authorization: Bearer <token>`.
- `POST /v0/auth/refresh` gives new tokens and the old refresh token stops working. If an exchanged refresh token is used again, every session of that user is closed, because the token may have been copied.
- Passwords are stored only as Argon2id hashes, and the database keeps only SHA-256 hashes of refresh tokens.
- Emails are kept in lower case, so one address is one account in any letter case.
- Every account has `email_verified: false` for now. Email confirmation waits for the SR-10 decision in docs/07.
- `POST /v0/auth/register` and `/sign-in` have no limit on attempts yet, although the contract lists 429.

The server reads the signing key from `JWT_SECRET`, at least 32 random characters (`openssl rand -hex 32`). Without it the `/v0` endpoints answer 500. A new key signs everyone out.

An endpoint that needs a signed-in user takes `CurrentUser` from `app/auth.py`:

```python
from app.auth import CurrentUser


@router.get("/v0/something")
def something(user: CurrentUser): ...
```

## Consents

The user gives two separate consents: `analysis`, to have texts analysed, and `storage`, to have reports saved (FR-1, FR-2, FR-15). Both are off for a new user. `PUT /v0/consents/{scope}` takes `{"granted": true, "text_version": "1.0"}`, where `text_version` is the version of the consent text that the app showed, and answers with the state of both:

```json
{
  "analysis": { "granted": true, "text_version": "1.0", "changed_at": "2026-12-28T10:15:00Z" },
  "storage": { "granted": false, "text_version": null, "changed_at": null }
}
```

Every change is kept as a new row of `consent_changes`, and the newest row of a consent is its state. A change takes effect on the next request. Deleting the account deletes the rows.

An endpoint that analyses a text takes `AnalysisConsent` from `app/consent.py` instead of `CurrentUser`. Without analysis consent it answers 403 with the code `consent_required`, before it reads the text. An endpoint that saves a report asks `has_consent(session, user.id, "storage")` and does not save the report when it is off, which is not an error. `POST /analyze` is a prototype without sign-in, so it has no consent check, as the contract says; `POST /analyses` (VRT-55) will use `AnalysisConsent`.

## Run without Docker

You need Python 3.14 and [uv](https://docs.astral.sh/uv/).

```bash
cd src/server
uv sync
JWT_SECRET=$(openssl rand -hex 32) DATABASE_URL=postgresql+psycopg://... uv run fastapi dev app/main.py --host 0.0.0.0 --port 8000
```

`--host 0.0.0.0` lets a phone on the same Wi-Fi reach the server.

## Checks

```bash
uv run ruff check .
uv run ruff format --check .
uv run pytest
```

`tests/test_migrations.py`, `tests/test_reports.py`, `tests/test_auth.py` and `tests/test_consents.py` need a throwaway PostgreSQL database and are skipped otherwise. They drop all tables and delete all reports and users, so never point them at a database you want to keep:

```bash
TEST_DATABASE_URL=postgresql+psycopg://veritalk:PASSWORD@localhost:5432/veritalk_test uv run pytest
```

CI (`.github/workflows/ci.yml`) runs all of these, including the database tests against PostgreSQL 18, on every pull request.

## Database

The tables are defined in `app/models.py` and created by the migrations in `migrations/versions`. After you change a model, write a migration:

```bash
DATABASE_URL=postgresql+psycopg://... uv run alembic revision --autogenerate -m "what changed"
```

Read the generated file before you commit it. The migration test fails if the models and the migrations differ.

## API contract check

CI runs pytest with `--check-contract`, which checks every response the tests get against `api/openapi.yaml`:

```bash
uv run pytest --check-contract
```

A status code, media type or body that the contract does not describe fails the test that got it, and `tests/test_contract.py` fails when a route of the server is missing from the contract. When you add or change an endpoint, update `api/openapi.yaml` in the same pull request. The prototype `/reports` endpoints (VRT-48) are not checked yet, because they differ from the v0 contract on purpose; `PROTOTYPE_ROUTES` in `tests/contract.py` lists them.

## Structure

| Path | Contents |
| --- | --- |
| `app/main.py` | Creates the FastAPI application |
| `app/routes/` | One file per group of endpoints |
| `app/auth.py` | `CurrentUser`, the dependency for endpoints that need a signed-in user |
| `app/consent.py` | The state of the consents and `AnalysisConsent`, the check before analysis |
| `app/security.py` | Password hashing and tokens |
| `app/problems.py` | Errors of the `/v0` endpoints in the Problem Details format |
| `app/analysis.py` | Analyzer interface and the stub analyzer |
| `app/models.py` | Database tables |
| `app/db.py` | Database engine and session, shared with the migrations |
| `app/config.py` | Settings from environment variables |
| `migrations/` | Alembic database migrations |
| `tests/` | pytest tests. `tests/contract.py` checks responses against `api/openapi.yaml` |
