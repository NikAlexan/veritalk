# VeriTalk

**Development of an Application for Assessing the Risk of Phone Conversations Using Artificial Intelligence**

VeriTalk is a mobile application with a server-side artificial intelligence component that finds signs of suicide risk in the text of a conversation, shows the evidence and guides the user to crisis help.

VeriTalk does not make a diagnosis and does not replace a specialist. If someone's life is in danger, call 112 or 103 (Kazakhstan).

## Problem Statement

The WHO estimates Kazakhstan's suicide rate for 2023 at 18.2 per 100,000 people, against 10.3 worldwide. Many people express suicidal intent before they die, but relatives and friends often find the signs hard to interpret. Adults who are worried about someone have no accessible tool that examines a conversation in Russian or Kazakh, shows which phrases may indicate risk and directs them to help. Sources are given in the [proposal](docs/01-proposal.md).

## Target Users

- Primary: adults in Kazakhstan who are worried about a relative or friend.
- Secondary: relatives with whom the user chooses to share a report.

## Expected Outcomes

- A working prototype: a mobile application and a server that analyse the text of a dialogue.
- An annotated corpus of at least 300 dialogues, at least 100 of them in Kazakh or mixed Kazakh-Russian, and a taxonomy of risk indicators.
- A trained risk model compared with a keyword baseline.
- An evaluation report covering classification quality for each language, report quality and usability.

## Team

| Member | Area | Responsibilities |
| --- | --- | --- |
| Nikita Vasilenko | Backend | Server API, database, integration of the risk model, deployment |
| Danial Seit | Frontend, project management | Mobile client, UX design and prototyping, user interviews and usability testing; project management |
| Abilkaiyr Ozbekbay | Machine learning | Dataset collection and annotation, keyword baseline, risk model development and evaluation |

**Supervisor:** Azamat Serek, PhD, Associate Professor, School of Software Engineering, Astana IT University.

Group SE-2410, Astana IT University.

## Scope

**Included:** dialogue text that the user pastes, types or shares from another application; Russian, Kazakh and mixed text; nine risk indicators and three protective factors; four risk levels (none, low, moderate, high) with supporting phrases; a safe-response screen and crisis contacts; sharing a report with a relative. The full text of the dialogue is not stored.

**Excluded:** call audio, diagnosis, automatic contact with anyone, monitoring of another person, other types of risk.

The full proposal is available in [docs/01-proposal.md](docs/01-proposal.md).

## Selected Technologies

| Layer | Technology |
| --- | --- |
| Mobile client | React Native 0.88 with TypeScript, Expo SDK 58 (Expo Router) |
| Transport | HTTPS (REST, JSON) |
| Server API | Python 3.14, FastAPI |
| Risk model | Fine-tuned XLM-RoBERTa base that finds indicators, rules that set the level, served with ONNX Runtime; keyword baseline |
| ML tooling | PyTorch, Hugging Face Transformers, MLflow (experiments), DVC (data versioning) |
| Data augmentation | Hosted large language model, offline, synthetic training dialogues only |
| Storage | PostgreSQL 18; reports only |
| Deployment | Kubernetes (k3s) with GitHub Actions CI/CD; Docker Compose for local development |

## Current Status

The scope changed after pre-defense 1: the project now covers suicide risk in dialogue text only.

- **Server** ([src/server](src/server/README.md)): FastAPI with `GET /health`, the prototype `POST /analyze`, and v0 endpoints for sign-in, consents, `POST /v0/analyses` and `/v0/reports`, which save, list and delete each user's reports in PostgreSQL; migrations and Docker Compose for local development. The analysis uses a stub analyzer that finds nothing until the keyword baseline (VRT-43) replaces it.
- **Mobile client** ([src/mobile](src/mobile/README.md)): Expo app with navigation between the 11 screens. The text input screen sends the dialogue to `POST /analyze` and opens the report, or at the level *high* the safe-response screen first. The other screens are placeholders.
- **CI:** GitHub Actions runs the server tests and lint and the mobile typecheck and tests on every pull request and on every push to main. The server image is built only when its workflow is started by hand on the Actions tab and on version tags, and is published to GitHub Container Registry as `ghcr.io/nikalexan/veritalk-server`. The Android test APK is built only when a tag is pushed, with any name, and is attached to the GitHub Release for the tag.
- **Prototype:** rebuilt for the new scope and published with GitHub Pages.
- **Documents:** the proposal, literature review, technology comparison, architecture with diagrams and the OpenAPI draft, risk register, safety rules and risk taxonomy describe the new scope. The documents listed under "Being updated" below still describe the earlier scope.

## Project Links

- YouTrack project: <https://veritalk.youtrack.cloud/issues/VRT>
- [Project proposal](docs/01-proposal.md)

Updated for the new scope:

- [Literature review](docs/03-literature-review.md)
- [Technology comparison](docs/05-technology-comparison.md)
- [Architecture description](docs/07-architecture.md), [diagrams](diagrams/) and [OpenAPI draft](api/openapi.yaml)
- [Project management and risks](docs/09-risks-and-management.md)
- [Safety rules and crisis contacts](docs/11-safety.md)
- [Risk taxonomy](docs/12-taxonomy.md)
- [Clickable prototype](https://nikalexan.github.io/veritalk/prototype/), published with GitHub Pages; it can also be opened locally from `prototype/index.html`

Being updated to the new scope:

- [Evidence of relevance](docs/02-relevance-evidence.md)
- [Existing system comparison](docs/04-existing-systems.md)
- [Requirements specification](docs/06-requirements.md)
- [Verification and evaluation plan](docs/08-verification-plan.md)
