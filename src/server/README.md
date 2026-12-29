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
| `DELETE /v0/me` | Deletes the account, its sessions, its consent records, its reports and the shares to its email |
| `GET /v0/consents` | The state of the analysis consent and the storage consent |
| `PUT /v0/consents/{scope}` | Gives or withdraws one consent, `analysis` or `storage` |
| `POST /v0/analyses` | Analyses the utterances of a dialogue and, with storage consent, saves the report |
| `GET /v0/reports` | Lists the user's saved reports, newest first, without their findings |
| `GET /v0/reports/{id}` | Opens one of the user's reports |
| `DELETE /v0/reports/{id}` | Deletes one report with its findings |
| `DELETE /v0/reports` | Deletes all reports of the user |
| `GET /v0/reports/{id}/share-preview` | Shows exactly what a relative will see |
| `GET /v0/reports/{id}/shares` | Lists the open shares of a report |
| `POST /v0/reports/{id}/shares` | Shares a report with an email |
| `DELETE /v0/reports/{id}/shares/{shareId}` | Closes a relative's access |
| `GET /v0/shared-reports` | Lists the reports that others shared with the user's confirmed email |
| `GET /v0/shared-reports/{shareId}` | Opens a shared report, read-only |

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

### Analyses and reports

`POST /v0/analyses` needs a signed-in user with analysis consent and takes the utterances of the dialogue, each with the speaker mark that the user confirmed:

```bash
curl -X POST http://localhost:8000/v0/analyses -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"utterances": [{"speaker": "user", "text": "Как ты?"}, {"speaker": "other", "text": "Нормально."}]}'
```

```json
{
  "id": "8c5e2a1f-3f7b-4d0e-9a51-1b2c3d4e5f60", "saved": true, "level": "none", "languages": ["ru"],
  "risk_indicators": [], "protective_factors": [],
  "model_version": "stub-0", "taxonomy_version": "1.0", "created_at": "2026-12-28T10:15:00Z"
}
```

- With storage consent the report is saved under the user. Without it `saved` is `false`, `id` is `null` and nothing stays on the server (FR-15).
- Without a token the answer is 401, without analysis consent 403 `consent_required`, before the text is read.
- More than 10,000 characters in all utterances get 413 `text_too_long` with `limit`, fewer than two utterances 422 `text_too_short`, and a dialogue with no Russian or Kazakh utterance 422 `unsupported_language`. A request that does not match the schema gets 422 `validation_error`. A failed analysis gets 503 `analysis_unavailable`. No error has a level or repeats the text.
- The analysis still uses the stub of `app/analysis.py`, so the level is `none` with no findings. An analyzer gives findings with a taxonomy code and a phrase word for word from one utterance in `AnalysisResult.findings`; the server finds the phrase in the utterances and adds its speaker and its position. A finding with an unknown code or a phrase that is not in the text makes the result invalid (503).
- The languages come from a rule on letters (`app/languages.py`) until the model identifies them: an utterance with a letter of the Kazakh alphabet only (ә, ғ, қ, ң, ө, ұ, ү, һ, і) is Kazakh, any other utterance with Cyrillic letters is Russian.

A saved report keeps the level, the languages, the findings with their type, speaker and phrase, the model and taxonomy versions and the date. It keeps neither the dialogue nor the positions of the phrases (RD-2).

`GET /v0/reports` answers `{"items": [...], "next_cursor": ...}`. Each item has `id`, `level`, `languages`, `created_at` and `share_count`. It takes `limit` (1 to 100, 20 by default) and `cursor`, the `next_cursor` of the previous page; `next_cursor` is `null` on the last page. `GET /v0/reports/{id}` gives the whole report without positions. A delete answers 204. Each user sees only their own reports: a report of another user, like one that does not exist, gets 404 `not_found`. `share_count` is the number of open shares of the report.

### Sharing

The owner shares a saved report by the email of the relative's account: `POST /v0/reports/{id}/shares` with `{"recipient_email": "..."}`. The server sends nothing to the relative (SR-10, FR-37).

- The answer is 201 with the share, `{"id", "recipient_email", "created_at"}`, whether or not an account has this email, so that it does not reveal it (VRT-50). The share is stored by the email in lower case, not by an account, and the owner's list of shares shows the email they entered. `share_count` counts every open share for the same reason.
- 409 `already_shared` comes when the report already has an open share with this email, and 422 `cannot_share_with_self` when the email is the owner's own. Both depend only on the owner's own shares and email.
- A share shows under `GET /v0/shared-reports` only for an account that has confirmed this email (`email_verified: true`), also one registered later. Until then the list is empty and `GET /v0/shared-reports/{shareId}` gets 404. Email confirmation is not built yet (SR-10, open point 7 of docs/07), so for now no account sees shared reports.
- `DELETE /v0/reports/{id}/shares/{shareId}` closes access: the relative then gets 403 `access_closed`, and the share leaves both lists. The report can be shared with the same email again.
- Deleting a report deletes its shares, and the relative gets 404. Deleting an account deletes its reports with their shares and the shares addressed to its email.
- The relative sees the level, the languages, the findings without positions, the versions, the dates and the owner's email and display name. `GET /v0/reports/{id}/share-preview` gives the owner the same object with `share_id` and `shared_at` set to `null`.

Migration 0004 deletes the reports that the prototype `/reports` endpoints (VRT-48) saved, because they have no owner.

## Sign-in

The `/v0` endpoints follow the contract in `api/openapi.yaml` and answer errors in the Problem Details format with a stable `code`.

- Registration and sign-in answer with an access token (a JWT that lives 15 minutes), a refresh token (lives 30 days) and the user. Other requests send the access token as `Authorization: Bearer <token>`.
- `POST /v0/auth/refresh` gives new tokens and the old refresh token stops working. If an exchanged refresh token is used again, every session of that user is closed, because the token may have been copied.
- Passwords are stored only as Argon2id hashes, and the database keeps only SHA-256 hashes of refresh tokens.
- Emails are kept in lower case, so one address is one account in any letter case.
- Every account has `email_verified: false` for now, so it sees no shared reports. Email confirmation, `POST /v0/auth/email-verification` and `/confirm`, waits for the SR-10 decision and the choice of a mail provider (open point 7 of docs/07).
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

An endpoint that analyses a text takes `AnalysisConsent` from `app/consent.py` instead of `CurrentUser`. Without analysis consent it answers 403 with the code `consent_required`, before it reads the text. An endpoint that saves a report asks `has_consent(session, user.id, "storage")` and does not save the report when it is off, which is not an error. `POST /analyze` is a prototype without sign-in, so it has no consent check, as the contract says; `POST /v0/analyses` uses `AnalysisConsent`.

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

`tests/test_migrations.py`, `tests/test_analyses.py`, `tests/test_reports.py`, `tests/test_shares.py`, `tests/test_auth.py` and `tests/test_consents.py` need a throwaway PostgreSQL database and are skipped otherwise. They drop all tables and delete all reports and users, so never point them at a database you want to keep:

```bash
TEST_DATABASE_URL=postgresql+psycopg://veritalk:PASSWORD@localhost:5432/veritalk_test uv run pytest
```

CI (`.github/workflows/ci.yml`) runs all of these, including the database tests against PostgreSQL 18, on every pull request.

The server Docker image is built and published to GitHub Container Registry by a separate workflow, `.github/workflows/server-image.yml`. It runs only when started by hand on the Actions tab and on version tags such as `v0.1.0`.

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

A status code, media type or body that the contract does not describe fails the test that got it, and `tests/test_contract.py` fails when a route of the server is missing from the contract. When you add or change an endpoint, update `api/openapi.yaml` in the same pull request.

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
| `app/keyword_baseline.py`, `app/keyword_lists.py` | Keyword baseline and its phrases |
| `app/models.py` | Database tables |
| `app/db.py` | Database engine and session, shared with the migrations |
| `app/config.py` | Settings from environment variables |
| `migrations/` | Alembic database migrations |
| `tests/` | pytest tests. `tests/contract.py` checks responses against `api/openapi.yaml` |
