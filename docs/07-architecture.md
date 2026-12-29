# Architecture Description

**Project:** VeriTalk. Development of an Application for Assessing the Risk of Phone Conversations Using Artificial Intelligence
**Task:** VRT-29 Architecture, diagrams and OpenAPI v0 (replaces VRT-8)
**Date:** Dec. 27, 2026
**Status:** Draft for the text-only, suicide-risk scope. The previous version, for the audio and fraud scope, is kept under the tag [`prob-period-1`](https://github.com/NikAlexan/veritalk/blob/prob-period-1/docs/07-architecture.md). Values marked *(P)* are preliminary and are confirmed in the verification plan (VRT-32).

## I. Overview

VeriTalk is a client–server system. A React Native application takes the text of a dialogue that the user pastes, types or shares, lets the user mark who said each utterance and sends it over HTTPS to a FastAPI server. The server finds risk indicators and protective factors with an XLM-RoBERTa indicator model, sets one of four levels with the rules of the taxonomy, and returns the report. PostgreSQL stores reports only: the level, the findings with their supporting phrases and the versions that produced them. No dialogue text and no audio is stored anywhere.

```
React Native app ──HTTPS──▶ FastAPI ──▶ XLM-R indicator model + level rules ──▶ PostgreSQL (reports only)
```

Speech recognition, WebSocket streaming and temporary audio storage are removed (supervisor's comment SV-3, decision D1 in [10-supervisor-feedback.md](10-supervisor-feedback.md)).

Four architectural principles follow from the [proposal](01-proposal.md), the [requirements](06-requirements.md) and the [safety rules](11-safety.md):

1. **Explainable levels, no scores.** A report has one of four levels, the indicators and protective factors in separate groups, and a phrase from the text behind each finding (FR-9 to FR-11). The model's confidence values stay on the server and are used only for evaluation (RD-4). The level is set by documented rules, so the same findings always give the same level (MR-6).
2. **Text lives in memory only.** The server holds the submitted text while the analysis runs, never logs it and stores only the phrases of a saved report (NFR-7, SR-13). A report is saved only with storage consent (FR-15).
3. **Help does not depend on the system.** Crisis contacts are built into the app and open without sign-in, consent or network (FR-33, SR-8). The server only updates them. If the analysis fails, the app shows no level and offers the contacts (FR-30, SR-4).
4. **The app informs and never acts.** No component calls, writes to or notifies anyone by itself (FR-36, SR-10). A call button opens the phone dialler.

## II. Diagrams and Conventions

| # | Diagram | Notation | Scope | Source | Exports |
| --- | --- | --- | --- | --- | --- |
| 1 | System context | C4 level 1 | VeriTalk as one system | [01-system-context.puml](../diagrams/01-system-context.puml) | [SVG](../diagrams/01-system-context.svg), [PNG](../diagrams/01-system-context.png) |
| 2 | Use case | UML | User goals | [02-use-case.puml](../diagrams/02-use-case.puml) (VRT-27) | [SVG](../diagrams/02-use-case.svg), [PNG](../diagrams/02-use-case.png) |
| 3 | Component | C4 level 3 | API server container | [03-component.puml](../diagrams/03-component.puml) | [SVG](../diagrams/03-component.svg), [PNG](../diagrams/03-component.png) |
| 4 | Container (supporting) | C4 level 2 | Containers of VeriTalk | [04-container.puml](../diagrams/04-container.puml) | [SVG](../diagrams/04-container.svg), [PNG](../diagrams/04-container.png) |

The use case diagram is maintained with the requirements in VRT-27. This document uses it as it is and checks the other diagrams against it (Section XI).

The diagrams follow these conventions, taken from the C4 model notation guidance [1]–[3] and use case modelling guidance [4]–[6]:

- Every diagram has a title stating its type and scope, and a legend.
- Every element has a type and a short description; containers and components also state their technology.
- Every relationship is one-way and labelled with its intent; relationships between containers also state the protocol.
- The system context diagram contains no technologies, so that it can be read by non-technical stakeholders [2].
- A component diagram covers a single container [3]. The container diagram (4) is added to connect the context view with the component view.
- The use case diagram shows user-goal use cases only. Authentication is a precondition, not a user goal, and is not shown as a use case [5], [6]. `<<extend>>` is used only for conditional behaviour, with the condition stated, and points from the extension to the base use case [4]. Primary actors are on the left; secondary actors, which respond to a use case, are on the right [6].

Exports are regenerated with `java -jar plantuml.jar -tsvg -tpng diagrams/*.puml` (PlantUML 1.2024 or newer with Graphviz; the C4 library is bundled).

## III. System Context

![System context diagram](../diagrams/01-system-context.png)

**People.** The *user* submits the text of a conversation with a relative or friend, reads the report, manages consent and shares or deletes reports (proposal, Section IV). The *relative* views a report that the user shared with them. The *person in the conversation* is the other party of the dialogue: their words are analysed, but they never interact with VeriTalk and are not monitored (SR-11, Exclusion 4).

**External systems.** The *messaging or notes app* passes text that the user shares with VeriTalk (FR-28). The *phone dialler* opens with a crisis number filled in, and the user starts the call (FR-36). *Crisis and emergency services* are the confirmed contacts of [11-safety.md](11-safety.md), Section V. VeriTalk never contacts them by itself (SR-10).

VeriTalk records, uploads and transcribes no audio (Exclusion 1, C-2) and does not read messages, calls or the clipboard in the background (SR-11, NFR-8).

## IV. Use Cases

![Use case diagram](../diagrams/02-use-case.png)

The use cases and their numbers are defined in [06-requirements.md](06-requirements.md), Section IV. The last column lists the API operations of [api/openapi.yaml](../api/openapi.yaml) that realise each one.

| ID | Use case | Primary actor | Requirements | API operations |
| --- | --- | --- | --- | --- |
| UC-1 | Manage consent | User | FR-1, FR-2, FR-3 | `GET /consents`, `PUT /consents/{scope}` |
| UC-5 | View a risk report | User | FR-9–FR-12, FR-15, FR-16, FR-29, FR-35 | `GET /reports`, `GET /reports/{reportId}` |
| UC-6 | Delete reports and personal data | User | FR-17 | `DELETE /reports/{reportId}`, `DELETE /reports`, `DELETE /me` |
| UC-7 | Share a report or close access to it | User | FR-19 | `GET /reports/{reportId}/share-preview`, `GET` and `POST /reports/{reportId}/shares`, `DELETE /reports/{reportId}/shares/{shareId}` |
| UC-8 | View a shared report | Relative | FR-20, FR-35 | `GET /shared-reports`, `GET /shared-reports/{shareId}` |
| UC-9 | Analyse the text of a dialogue | User (secondary: messaging or notes app) | FR-13, FR-26, FR-27, FR-28, FR-30, FR-35 | `POST /analyses` |
| UC-10 | Get help first at the high level | None (extends UC-5 and UC-8 when the level is *high*) | FR-31, FR-32 | None: the app decides from `level` |
| UC-11 | Open crisis contacts | User, relative (secondary: phone dialler) | FR-33, FR-34, FR-36 | `GET /crisis-contacts` (update only; the built-in copy works offline) |

The actor is signed in for every use case except UC-1 and UC-11 (`/auth/register`, `/auth/sign-in`, `/auth/refresh`, `/auth/sign-out`, FR-21). UC-9 also requires the analysis consent given in UC-1. The consent screen is shown before sign-in, and the app sends the user's choices to `PUT /consents/{scope}` once the user is signed in; no analysis is possible before that.

## V. Containers

![Container diagram](../diagrams/04-container.png)

| Container | Technology | Responsibility |
| --- | --- | --- |
| Mobile app | React Native, Expo, TypeScript, Android 10+ | Text input with speaker marks, report, safe-response screen, history, sharing, settings; built-in copy of the crisis contacts. The 11 screens are listed in [10-supervisor-feedback.md](10-supervisor-feedback.md), Section V. The spike in `src/mobile` (VRT-39) already calls `GET /health` |
| API server | Python 3.14, FastAPI | Authentication, consent, analysis with the indicator model and level rules, report storage and sharing, crisis contacts |
| Report database | PostgreSQL 18 | Users, consent changes, reports, findings with supporting phrases, shares. No dialogue text, no audio |
| ML training pipeline | PyTorch, Transformers, MLflow, DVC | Offline training of the indicator model and evaluation against the keyword baseline (MR-1, MR-2). Exports a versioned model. Not part of the request path |
| Training corpus | DVC, private storage | Staged and synthetic dialogues with annotations ([13-data-plan.md](13-data-plan.md), Section V). User texts never reach it |

The app talks to the server only over HTTPS/JSON with TLS 1.2 or newer (NFR-5). There is no WebSocket and no other channel. The technology choices are justified in [05-technology-comparison.md](05-technology-comparison.md), which VRT-30 updates for this scope.

## VI. Components of the API Server

![Component diagram](../diagrams/03-component.png)

| Component | Technology | Responsibility | Use cases |
| --- | --- | --- | --- |
| REST API | FastAPI routers, Pydantic | Implements [api/openapi.yaml](../api/openapi.yaml); returns errors as Problem Details [7] with a stable `code`; never logs request bodies | all |
| Auth and consent | JWT, Argon2, SQLAlchemy | Registration by email and password (NFR-11), email confirmation with a one-time code that the user requests, access and refresh tokens, 401 for missing, malformed or expired tokens (NFR-9); stores every consent change with the text version and time (FR-2); rejects analysis without consent (FR-1) | UC-1, all signed-in use cases |
| Analysis service | Python | Checks the length and the speaker marks (FR-26, FR-27), identifies the languages and rejects others (FR-13), runs the model and the rules, and discards the text when the response is sent (NFR-7) | UC-9 |
| Indicator model | XLM-RoBERTa, ONNX Runtime | Finds the nine risk indicators and three protective factors of the taxonomy with their phrase spans, using the speaker marks and the surrounding utterances. Loaded at start with its version | UC-9 |
| Level rules | Python, taxonomy v1 | Applies [12-taxonomy.md](12-taxonomy.md), Section V, top to bottom; protective factors never lower the level. Covered by unit tests for every rule (MR-6) | UC-9, UC-10 |
| Report builder | Python | Checks that every phrase occurs word for word in its utterance (FR-11), removes confidence values (RD-4), keeps positions only for the immediate response (RD-2), adds the model and taxonomy versions (MR-5) | UC-5, UC-9 |
| Report repository | SQLAlchemy | Saves, lists and deletes reports and findings; creates and closes shares; deletion cascades to findings and shares (FR-17) | UC-5–UC-8 |
| Crisis contacts | Versioned JSON file in the server repository | The confirmed rows of [11-safety.md](11-safety.md), Section V, in Russian and Kazakh, served with an `ETag` (FR-34). A change goes through a pull request, so the list is reviewed like code | UC-11 |

The analysis runs inside the request. The target is a result within 10 s for 95% of texts up to 5,000 characters with five analyses at the same time *(P)* (NFR-20). A separate job queue is added only if load testing shows that it is needed.

## VII. API Contract

The contract is [api/openapi.yaml](../api/openapi.yaml) (OpenAPI 3.1, version 0.1.0). It validates with `openapi-spec-validator` and `@redocly/cli lint`. The decisions below answer open point 3 of the requirements.

The server implements only part of the contract so far: `GET /health`, sign-in, consents, `POST /analyses`, the report and sharing endpoints, and the prototype endpoint `POST /analyze` (VRT-44), which takes the plain text without sign-in, consent or speaker marks and saves nothing. `POST /analyses` checks sign-in, consent, length and language as the contract says, but still analyses with the stub analyzer, which finds nothing, until the indicator model exists (VRT-55). Sharing follows the contract (VRT-56), but no account sees shared reports until email confirmation is built after the decision on open point 7. Email confirmation and crisis contacts are not built yet; [src/server/README.md](../src/server/README.md) describes what exists. The scenarios below describe the full contract.

| Topic | Decision | Requirements |
| --- | --- | --- |
| Base path | `/v0`. A breaking change gets a new prefix | O4 |
| Sign-in | Email and password; short-lived JWT access token (15 min *(P)*) and a rotating refresh token (30 days *(P)*) | FR-21, NFR-9, NFR-11 |
| Errors | `application/problem+json` (RFC 9457) with `code`. The app shows its own wording and never the server's `title` | FR-30, NFR-21 |
| Access to another user's data | 404, so that its existence is not revealed | FR-21 |
| Analysis without consent | 403 `consent_required` | FR-1 |
| Text over 10,000 characters *(P)* | 413 `text_too_long` with `limit` | FR-26 |
| Fewer than two utterances *(P)*, unsupported language | 422 `text_too_short`, `unsupported_language`; no level | FR-30 |
| Model unavailable | 503 `analysis_unavailable`; no level | FR-30 |
| Report not saved | `saved: false`, `id: null`; nothing remains on the server | FR-15 |
| Phrase positions | Only in the response of `POST /analyses`; a saved or shared report has phrases without positions | FR-12, RD-2 |
| Numeric values | No score, probability or confidence in any response | FR-9, RD-4 |
| Share preview | `GET /reports/{reportId}/share-preview` returns the same schema as the relative's view | FR-19, SR-14 |
| Relative | Identified by the email of their VeriTalk account; the server sends no email or notification to the relative | FR-19, FR-37, SR-10, A1 |
| Sharing with an email | `POST /reports/{reportId}/shares` answers 201 with the same body whether or not an account has the email, and the owner's view of a share shows only the email that was entered. The share is stored by the email and appears only for an account that has confirmed this email, also one registered later. 409 `already_shared` and 422 `cannot_share_with_self` depend only on the owner's own shares and email (VRT-50) | FR-19, FR-21 |
| Email confirmation | A new account has `email_verified: false`. The user taps "confirm email", `POST /auth/email-verification` sends a six-digit code to the account's own email, valid for 15 min *(P)*, and `POST /auth/email-verification/confirm` checks it; five wrong codes *(P)* end it. Registration sends nothing. This is the only email the server sends; its text is neutral (SR-15). See open point 7 for SR-10 | FR-19, FR-21, SR-10, SR-15 |
| Closed access | 403 `access_closed` for the relative; deleted report: 404 | FR-17, FR-19 |
| Crisis contacts | `GET /crisis-contacts` without a token, with `ETag` and 304 | FR-33, FR-34 |
| Health | `GET /health` returns `{"status": "ok"}`, as the mobile spike expects | VRT-39 |

## VIII. Data

The central entity is the **report**. No table has a field for the dialogue or for whole utterances (NFR-7).

| Entity | Main fields |
| --- | --- |
| User | id, email (unique), email_verified_at (null until confirmed), password_hash (Argon2), display_name (optional), created_at |
| Email verification code | user_id, code_hash, expires_at, failed_attempts, used_at. One open code per user; a new request replaces it |
| Refresh token | id, user_id, token_hash, expires_at, revoked_at |
| Consent change | user_id, scope (`analysis` / `storage`), granted, text_version, changed_at. The latest row per scope is the current state; all rows are kept as the record required by FR-2 |
| Report | id, user_id, level (`none` / `low` / `moderate` / `high`), languages (`ru`, `kk`), model_version, taxonomy_version, created_at |
| Finding | report_id, kind (`risk_indicator` / `protective_factor`), type (code from the taxonomy), speaker (`user` / `other`), phrase (at most 300 characters), unclear, recent (only for `past_attempt`) |
| Share | id, report_id, recipient_email (compared without regard to letter case), created_at, revoked_at |

Deleting a report deletes its findings and shares. Deleting an account deletes the user, the refresh tokens, the email verification code, the consent changes, the reports, the shares of these reports and the shares addressed to the account's email (FR-17). A closed share keeps `revoked_at`, so that the relative gets 403 rather than 404 (FR-19).

The length limit on `phrase` keeps a saved report from turning into a copy of the dialogue (RD-2). `model_version` and `taxonomy_version` make every report traceable to what produced it (MR-5), which the verification plan relies on.

## IX. Key Scenarios

**A. Analysis (UC-9, UC-5).**
1. The user pastes, types or shares the text; the app splits it into utterances and proposes speaker marks from name prefixes; the user confirms every mark (FR-27, FR-28).
2. The app sends `POST /analyses`. The REST API checks the token and the analysis consent.
3. The analysis service checks the length and the marks and identifies the languages. The indicator model finds the findings, the level rules set the level and the report builder checks the phrases.
4. If storage consent is given, the report is saved without positions. The response contains the report with positions; the text is discarded.
5. The app highlights the phrases in their utterances and shows the notice that the result is not a diagnosis (FR-12, FR-35).

**B. High level (UC-10).** When `level` is `high`, the app opens the safe-response screen with 112, 103 and 111 before the report: right after the analysis, from the history and in the relative's view (FR-31, FR-32). The app decides this from the field, so no endpoint can skip it.

**C. Failed analysis (FR-30).** For 413, 422, 503 or a lost connection, the app shows no level, uses the required wording of [11-safety.md](11-safety.md), Section III, and links to the crisis contacts. Nothing is stored.

**D. Sharing (UC-7, UC-8).** The user opens the preview, which returns exactly what the relative will see, and shares the report with the email of the relative's account. The relative finds it under `GET /shared-reports` and opens it read-only. When the user closes access, the relative gets 403; when the user deletes the report, 404.

**E. Deletion (UC-6).** One report, all reports or the whole account are deleted in one transaction within 60 s (FR-17). Withdrawing analysis consent blocks the next analysis at once; withdrawing storage consent stops new reports from being saved.

**F. Crisis contacts (UC-11).** The app opens its built-in list without sign-in or network. When a connection is available, it calls `GET /crisis-contacts` with the last `ETag`; on 200 it replaces the list, so that a removed contact disappears (FR-33, FR-34, RD-3).

## X. Deployment

The server runs as one container image with the model loaded into memory at start, on a single-node Kubernetes cluster (k3s); CPU inference is the default and a GPU is added only if NFR-20 requires it. PostgreSQL runs on the same node with a persistent volume. GitHub Actions builds the image, runs the tests and the contract check against [api/openapi.yaml](../api/openapi.yaml), and deploys. Developers run the same image locally with Docker Compose. All traffic between the app and the server uses TLS 1.2 or newer (NFR-5).

No dialogue text or report leaves the project's servers: there is no third-party analytics, crash reporting or model service (NFR-10). The confirmation code email carries only the user's email address and the code; the mail provider is chosen with open point 7. Access logs contain the method, path, status and duration only.

## XI. Consistency Check

| Check | Result |
| --- | --- |
| People and external systems match between the context and container diagrams | ✔ user, relative, messaging or notes app, phone dialler. The person in the conversation and the crisis services appear only in the context diagram, because they do not interact with any container |
| Use case actors match the context diagram | ✔ user, relative, messaging or notes app, phone dialler. The person in the conversation is intentionally not an actor |
| Every use case is realised by at least one component and API operation | ✔ Sections IV and VI. UC-10 is realised in the app from the `level` field |
| Every component serves at least one use case | ✔ Section VI |
| Component diagram supporting elements match the container diagram | ✔ mobile app, report database, ML training pipeline. The training corpus does not interact with the API server |
| The request path is React Native → HTTPS → FastAPI → indicator model and level rules → PostgreSQL | ✔ container and component diagrams |
| No speech recognition, WebSocket or audio storage | ✔ no such element in any diagram or in the API |
| No element stores the dialogue text | ✔ the data model and the API have no field for it; positions are returned once and not stored |
| No numeric risk value is shown | ✔ no score or confidence in any schema of the API |
| The levels, indicator codes and protective factor codes match the taxonomy | ✔ the enums `Level`, `RiskIndicatorType` and `ProtectiveFactorType` equal [12-taxonomy.md](12-taxonomy.md), Sections III–V |
| Crisis contacts are reachable without the server | ✔ built-in copy in the mobile app; the endpoint only updates it |
| No component contacts anyone by itself | ✔ only the mobile app opens the dialler, after a tap; the server sends a confirmation code only to the user's own email, after a tap (open point 7) |
| The API covers sign-in, consent, analysis, reports, deletion, sharing and crisis contacts | ✔ objective O4; tags of [api/openapi.yaml](../api/openapi.yaml) |
| Technologies match the stack | ✔ React Native and Expo (VRT-39), Python 3.14, FastAPI, XLM-RoBERTa, PostgreSQL 18. VRT-30 updates the comparison |

## XII. Open Points

1. **Merge order.** This document refers to the requirements (VRT-27), the safety rules (VRT-25), the taxonomy (VRT-26) and the data plan (VRT-31), which are not merged to `main` yet. Until VRT-27 is merged, the use case diagram on `main` shows the earlier scope.
2. **Relative's account.** The API assumes that the relative has a VeriTalk account and is found by email (assumption A1). Sharing no longer reveals whether an account exists (VRT-50): a share to an email without an account waits until someone registers with that email. A share is shown only after the account confirms the email with a code, so that a person who registers with the relative's email cannot see the report. The second-wave interviews (VRT-35) and the prototype (VRT-28), which shows recipients by name and relation, must confirm the approach before sharing is implemented.
3. **Short answers.** Taxonomy open point 4: a saved finding with the phrase "Yes" explains nothing. If the team adds a description of the question, `Finding` gets an optional field and the API a minor version.
4. **Model runtime and language identification.** ONNX Runtime and the library for language identification are confirmed in the technology comparison (VRT-30).
5. **Preliminary values.** The text limit, the minimum number of utterances, the token lifetimes and the latency target are confirmed in the verification plan (VRT-32).
6. **Optional live analysis.** Analysis while the user is typing (proposal, Section VIII) is not part of v0. If it is added, it uses the same endpoint with a rate limit, not a new channel.
7. **Confirmation email and SR-10 (decision for the team).** SR-10 says that the application never contacts anyone by itself, and Section VII so far said that the server sends no email. The confirmation code is an email from the server. The contract treats it as allowed under SR-10, because it goes only to the user's own address and only after the user's tap, which is what the check of SR-10 asks for ("every contact action follows a tap"). It is still a new outgoing channel and needs a mail provider, which is a third party that sees the user's email address. Before sharing is implemented, the team confirms this reading of SR-10 and chooses the provider, then adds it to the context and container diagrams. If the team rejects it, the share response stays the same and shares stay hidden until another way to prove ownership of the email exists.

## References

[1] S. Brown, "Notation," *The C4 model for visualising software architecture*. Accessed: Oct. 20, 2026. [Online]. Available: <https://c4model.com/diagrams/notation>

[2] S. Brown, "System context diagram," *The C4 model for visualising software architecture*. Accessed: Oct. 20, 2026. [Online]. Available: <https://c4model.com/diagrams/system-context>

[3] S. Brown, "Component diagram," *The C4 model for visualising software architecture*. Accessed: Oct. 20, 2026. [Online]. Available: <https://c4model.com/diagrams/component>

[4] "Extending and including use cases effectively," *Visual Paradigm*. Accessed: Oct. 20, 2026. [Online]. Available: <https://skills.visual-paradigm.com/?p=1686>

[5] A. Cockburn, *Writing Effective Use Cases*. Boston, MA, USA: Addison-Wesley, 2001.

[6] J. Pearce, "Identifying use cases," San José State University. Accessed: Oct. 20, 2026. [Online]. Available: <https://www.cs.sjsu.edu/~pearce/modules/lectures/ooa/requirements/IdentifyingUseCases.htm>

[7] M. Nottingham, E. Wilde and S. Dalal, "Problem Details for HTTP APIs," RFC 9457, Internet Engineering Task Force, Jul. 2023. [Online]. Available: <https://www.rfc-editor.org/rfc/rfc9457>
