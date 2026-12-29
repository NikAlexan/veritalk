# Technology Comparison

**Project:** VeriTalk. Development of an Application for Assessing the Risk of Phone Conversations Using Artificial Intelligence
**Task:** VRT-30 Technology comparison update (replaces VRT-6)
**Date:** Dec. 27, 2026
**Status:** Draft. The previous version, for the audio and fraud scope, is kept under the tag [`prob-period-1`](https://github.com/NikAlexan/veritalk/blob/prob-period-1/docs/05-technology-comparison.md).

## I. Purpose and Method

This document records the key technical decisions for the VeriTalk prototype after the scope change: the application takes the text of a dialogue, finds signs of suicide risk, shows the evidence and guides the user to crisis help. For each decision, two to five realistic alternatives are compared against the requirements, and one is chosen. Choices are justified by the requirements, not by team preference.

The drivers are taken from the proposal, version 2 ([01-proposal.md](01-proposal.md), VRT-24), the requirements ([06-requirements.md](06-requirements.md), VRT-27), the data plan ([13-data-plan.md](13-data-plan.md), VRT-31) and the supervisor's comments ([10-supervisor-feedback.md](10-supervisor-feedback.md), VRT-23):

| ID | Driver | Source |
| --- | --- | --- |
| D1 | Russian, Kazakh and mixed dialogues in one conversation; quality is measured for each language separately | FR-13, MR-2, F12, C-5 |
| D2 | Explainable result: every finding has a type from the taxonomy and a supporting phrase copied word for word; deterministic rules set one of four levels; no score or probability is shown | FR-9, FR-10, FR-11, MR-6, RD-4 |
| D3 | Privacy: analysis runs on servers controlled by the project; no dialogue text goes to a third party; the full text is not stored | C-6, NFR-7, NFR-10, FR-15, FR-17 |
| D4 | Text is the only input; an Android client (Android 10 or newer) receives shared text, opens crisis contacts offline, opens the dialler and requests no sensitive permissions | C-2, FR-26, FR-28, FR-33, FR-36, NFR-8, NFR-17, SV-1, SV-3 |
| D5 | Response time: a text of up to 5,000 characters is analysed within 10 s in 95% of cases, with five analyses at the same time | NFR-20 |
| D6 | Little labelled data: 300 dialogues, at least 100 of them Kazakh or mixed, plus an open Russian dataset of single posts; the model must beat the keyword baseline for each language | MR-1, MR-2, MR-4, MR-7, O1–O3 |
| D7 | Secure, documented API: TLS 1.2 or newer, token checks on every protected endpoint, an OpenAPI contract with automated tests | NFR-5, NFR-9, O4 |
| D8 | Delivery by a three-person student team within one academic year, at near-zero cost | Project constraints |

Each alternative is rated against the relevant drivers: ✔ meets, ◐ partially meets, ✘ does not meet. Claims about third-party products reflect public documentation checked on the date above and must be re-checked during implementation (Section X).

### What Changed from the Previous Version

| Previous decision | Now | Reason |
| --- | --- | --- |
| Speech recognition (Whisper, wav2vec 2.0 as fallback) | Removed | The application does not record, upload or transcribe audio (C-2, SV-3, decision D1 in the supervisor feedback) |
| WebSocket streaming of audio | Removed; HTTPS only (Decision 4) | No live audio. Optional analysis while typing, if it is built, uses the same HTTPS endpoint |
| Native Android in Kotlin | React Native with Expo (Decision 5) | Raw microphone capture and a foreground service during a call were the reasons for Kotlin, and both left the scope |
| Risk model for fraud indicators with a 0–100 score | XLM-RoBERTa tagger for the suicide-risk taxonomy, with rules that set one of four levels (Decision 1) | New taxonomy (VRT-26); FR-9 forbids a numeric score |
| Self-hosted open-weight LLM for data augmentation | Hosted large language model, offline, for synthetic training dialogues only (Decision 2) | The data plan (VRT-31, source D-2) uses a hosted model; no user text is ever sent to it |
| PostgreSQL 18 with temporary audio files | PostgreSQL 18, reports only (Decision 6) | No audio; the version stays at 18, see the version policy |
| Kubernetes justified by separate GPU and CPU services | Kubernetes kept, with a new justification (Decision 7) | Production inference needs no GPU now |

## II. Decision 1: Risk Model for Russian and Kazakh Text

The model must find indicators and protective factors in each utterance of a dialogue, attach each one to a word-for-word phrase and leave the level to the rules of the taxonomy (VRT-26, Section V). The decision is made in two steps: the kind of model, then the concrete model.

### A. Kind of Model

| Criterion | A. Fine-tuned multilingual encoder that tags phrases (token classification) | B. Hosted LLM through an API with prompting | C. Self-hosted open-weight instruction LLM (7–9B, quantised) | D. Sentence embeddings with a classifier per utterance |
| --- | --- | --- | --- | --- |
| D3 Text stays on project servers | ✔ | ✘ dialogue text is sent to the provider | ✔ | ✔ |
| D2 Phrase copied word for word | ✔ the tagged span is a substring of the input by construction | ◐ the quoted phrase may be altered or invented [1] and must be checked against the text | ◐ same risk [1] | ◐ marks a whole utterance, not a phrase |
| D2 Same input gives the same findings | ✔ deterministic inference | ✘ non-deterministic; the provider can change the model | ◐ deterministic only with fixed decoding | ✔ |
| D5 CPU latency for 5,000 characters | ✔ a base-size encoder on CPU with ONNX Runtime; to be measured | ◐ network round trip and rate limits | ✘ seconds per call even on a GPU; no GPU is planned in production | ✔ |
| D6 Training with about 300 dialogues | ◐ small data; mitigated by pre-training on the Russian D-3 dataset and synthetic dialogues | ✔ zero-shot | ◐ few-shot; Kazakh quality of small open models is not known | ◐ needs the same labels, gives less detail |
| D8 Cost | ✔ trains on one GPU | ✘ per-token billing | ◐ GPU memory for inference | ✔ |

**Choice: A.** Only a tagger satisfies D2 and D3 together: every finding is a span of the submitted text, so a report cannot cite a phrase that was not written (FR-11), and the text never leaves the project servers (NFR-10). The level is not predicted by the model. The taxonomy rules compute it from the findings, so the same findings always give the same level (MR-6). Option B is excluded by NFR-10. Option C is excluded by D5 without a production GPU.

### B. Candidate Encoders

All candidates accept at most 512 tokens per input, so a long dialogue is split into windows of whole utterances with overlap (Section X, item 3).

| Criterion | A. XLM-RoBERTa base | B. XLM-RoBERTa large | C. mDeBERTa-v3 base | D. mBERT (base, multilingual, cased) | E. Two monolingual models: ruBERT base + Kaz-RoBERTa |
| --- | --- | --- | --- | --- | --- |
| D1 Russian and Kazakh in one model | ✔ CC-100 includes Kazakh (476M tokens) and Russian (23,408M tokens) [2] | ✔ same data [2] | ✔ same CC-100 data as XLM-R [3] | ◐ Kazakh and Russian are included, but only from Wikipedia [4] | ✘ each model covers one language [5], [6]; a mixed dialogue needs both |
| D1 Evidence on Kazakh classification | ✔ F1 0.81 on Kazakh review polarity [7] | Not reported in [7] | Not reported in [7] | ◐ F1 0.80 on the same task [7] | ◐ Kaz-RoBERTa is trained on Kazakh texts and support dialogues [6]; no comparable result found |
| D6 Transfer from the Russian D-3 dataset to Kazakh | ✔ shared multilingual representation | ✔ | ✔ | ◐ | ✘ the Kazakh model does not benefit from Russian data |
| D5 Size and CPU latency | ✔ 270M parameters [2] | ◐ 550M parameters [2], roughly twice the cost per token | ✔ 86M backbone + 190M embedding [3] | ✔ base size | ◐ two models run for a mixed dialogue |
| Licence | ✔ MIT | ✔ MIT | ✔ MIT [3] | ✔ Apache 2.0 | ✔ Apache 2.0 for both, per the model cards |
| D8 Effort and consistency with the proposal | ✔ named in objective O3 | ✔ | ◐ another architecture to export and test | ✔ | ✘ two training pipelines, two exports, language routing for every utterance |

**Choice: A, XLM-RoBERTa base, as the production model; B and C are compared on the validation set only.** XLM-R covers both languages in one model, so a mixed dialogue is tagged in one pass (FR-13) and the Russian D-3 data can help the Kazakh results (D6). Its pre-training data contains Kazakh web text, not only Wikipedia, and it gave an F1 equal to the best in a published Kazakh classification task [7]. The base size keeps CPU inference inside the NFR-20 budget. XLM-R large replaces it only if it gives a clear gain on Kazakh or mixed validation dialogues and still meets NFR-20. mDeBERTa-v3 base stays the reserve if XLM-R fails to beat the baseline (MR-2). Option E is rejected because mixed dialogues are common (F12) and two pipelines double the work. Multilingual models were also used for suicide-related texts in other languages [8], but no published model covers Russian or Kazakh dialogues, so the choice must be confirmed on the project corpus.

**Model design.** Each utterance is prefixed with its speaker mark (FR-27). The tagger labels spans for the nine indicators and three protective factors; one phrase may carry more than one type (VRT-26, Section II, rule 6). The level rules run in plain Python and have unit tests for every rule (MR-6). The keyword baseline (MR-1) uses the same taxonomy and the same test set. Model confidence values stay on the server and are used only in the evaluation (RD-4). Each report stores the model and taxonomy versions (MR-5).

## III. Decision 2: Synthetic Training Dialogues

| Criterion | A. Hosted large language model, used offline | B. Self-hosted open-weight LLM | C. Written by people only |
| --- | --- | --- | --- |
| D6 150 training dialogues, 60 of them Kazakh or mixed (data plan, Table II) | ✔ | ◐ Kazakh quality of small open models is uncertain | ✘ the team cannot write 300 dialogues by hand in time |
| D3 No user text leaves the project | ✔ the model only receives scenario cards; it is never part of the application | ✔ | ✔ |
| Test set free of synthetic data (MR-7) | ✔ test and validation cards are never given to the model | ✔ | ✔ |
| D8 Cost and effort | ◐ small one-time cost; provider terms are checked and recorded | ◐ needs a GPU for generation | ✘ |

**Choice: A, as described in the data plan (source D-2).** The model writes training dialogues from separate scenario cards, outside the application. Every item records the model name and version, the prompt version and the date, and a team member reads every dialogue (data plan, Section II.B). This does not conflict with NFR-10, which concerns user text and reports.

## IV. Decision 3: Server Platform

| Criterion | A. Python + FastAPI | B. Node.js (NestJS) | C. Go |
| --- | --- | --- | --- |
| Integration with the model (Decision 1) | ✔ same language as Transformers, ONNX Runtime and the level rules | ✘ the model needs a separate Python service | ✘ same as B |
| D7 OpenAPI contract and validation | ✔ OpenAPI generated from typed models; request and response schemas validated | ◐ via decorators | ◐ via external tools |
| D2 Report schema (one of four levels, no numbers) | ✔ enforced by the response models and tested | ✔ | ✔ |
| D8 Team skills and effort | ✔ one language for backend and ML | ◐ two stacks | ◐ two stacks, less experience |

**Choice: A, Python with FastAPI.** The model and the level rules are Python code, so the server runs them in-process and avoids a second codebase and a network hop (D5, D8). The OpenAPI file for VRT-29 and the contract tests for O4 come from the same typed models. CPU-heavy inference runs in a pool of worker processes so that it does not block the request loop.

## V. Decision 4: Client–Server Communication

| Criterion | A. REST over HTTPS with JSON | B. gRPC | C. GraphQL |
| --- | --- | --- | --- |
| Fits the use cases (one request per analysis, report, share, deletion) | ✔ | ✔ | ✔ |
| D7 OpenAPI contract and tests | ✔ native | ◐ a separate contract format | ◐ its own schema language |
| D4 Mobile support | ✔ `fetch` in React Native | ◐ needs generated code and HTTP/2 support | ◐ needs a client library |
| D8 Simplicity | ✔ | ◐ | ◐ |

**Choice: A, REST over HTTPS (TLS 1.2 or newer, NFR-5) with JSON.** Every interaction is a single request and response, so a persistent connection brings nothing. The earlier WebSocket channel served live audio, which left the scope. Analysis while typing, if built, sends the same request after the user pauses.

## VI. Decision 5: Mobile Client

| Criterion | A. React Native with TypeScript and Expo | B. Native Android (Kotlin, Jetpack Compose) | C. Flutter | D. Web application installed as a PWA |
| --- | --- | --- | --- | --- |
| SV-1: the client stays mobile, 11 screens | ✔ | ✔ | ✔ | ◐ the supervisor expected a web application, but the team decided to keep a mobile client |
| D4 Android 10 or newer (NFR-17) | ✔ Expo SDK 58 supports Android 7 and newer [9] | ✔ | ✔ | ◐ depends on the browser |
| D4 Receive text shared from other apps (FR-28) | ✔ expo-sharing adds the Android intent filter through its config plugin [10]; needs a development build | ✔ direct | ◐ via a plugin | ◐ Web Share Target, only for an installed PWA in some browsers |
| D4 Crisis contacts offline (FR-33) and dialler (FR-36) | ✔ contacts bundled in the app; `tel:` links open the dialler without a call permission | ✔ | ✔ | ◐ needs a service worker; storage can be cleared by the browser |
| D4 No sensitive permissions (NFR-8) | ✔ the final manifest is checked; `android.blockedPermissions` removes any permission a library adds | ✔ | ✔ | ✔ |
| Interface in Russian and Kazakh (FR-22, FR-23) | ✔ | ✔ | ✔ | ✔ |
| D8 Team skills and existing work | ✔ the Expo spike (VRT-39) is written in TypeScript and already navigates the 11 screens and calls the server | ◐ the earlier reason for Kotlin is gone; more code for the same screens | ◐ Dart is new to the team | ◐ |

**Choice: A, React Native with TypeScript and Expo.** The previous version chose Kotlin because live analysis needed raw microphone capture and a foreground service during a call. Both left the scope (C-2), and every remaining client requirement is ordinary screens, text input, a share intent, local storage and `tel:` links, which Expo provides. TypeScript lets the client use types generated from the OpenAPI file (D7), and the team can build on the VRT-39 spike instead of starting again. Option D does not keep the mobile client agreed in SV-1, and its share and offline behaviour depend on the browser. iOS remains out of scope; React Native would allow it later.

## VII. Decision 6: Data Storage

| Criterion | A. PostgreSQL | B. MongoDB | C. SQLite |
| --- | --- | --- | --- |
| D3 Reports only, no dialogue text (NFR-7) | ✔ the schema has no column for the dialogue | ✔ | ✔ |
| Relations: users, consent versions (FR-2), reports, findings, shares (FR-19) | ✔ foreign keys | ◐ references without constraints | ✔ |
| D3 Complete deletion (FR-17) | ✔ cascading deletes in one transaction | ◐ manual cleanup of related documents | ✔ |
| Concurrent writes from API workers (D5) | ✔ | ✔ | ✘ single writer |
| D8 Familiarity and tooling | ✔ | ◐ | ✔ |

**Choice: A, PostgreSQL.** Users, consents, reports, findings and shares are relational, and foreign keys with cascading deletes make FR-17 checkable: after a deletion no row remains. The list of findings can also be kept as JSONB if VRT-29 prefers it. The dialogue text is held only in memory during an analysis and never written to the database, logs or temporary files (NFR-7). The annotated corpus is stored as versioned files outside the production database (data plan, Section V).

## VIII. Decision 7: Deployment and Delivery

| Criterion | A. Kubernetes (single-node k3s) with CI/CD in GitHub Actions | B. Docker Compose on a single server | C. Managed PaaS |
| --- | --- | --- | --- |
| D3 Servers controlled by the project (NFR-10) | ✔ | ✔ | ◐ provider-managed |
| Model updates and rollback with a recorded version (MR-5) | ✔ rolling update to a tagged image; rollback in one step | ◐ manual | ✔ |
| D7 TLS and secrets | ✔ ingress with certificates, Kubernetes secrets | ◐ configured by hand | ✔ |
| D5 Five analyses at once | ✔ more API replicas if needed | ✔ for this load | ✔ |
| D8 Effort | ◐ higher; reduced by k3s on one node | ✔ lowest | ◐ cost after the free tier |

**Choice: A, Kubernetes (single-node k3s) with a GitHub Actions pipeline; B for local development.** The previous reason, separate GPU and CPU services, no longer applies: the model runs on CPU inside the API service, and training runs on a GPU outside production. Kubernetes is kept because each model version ships as a tagged image that is rolled out and rolled back in one step, so the model version recorded in each report always matches the running model (MR-5), and because TLS and secrets are declared once (NFR-5). The same images run under Docker Compose locally. If the cluster costs more time than planned, option B on the same server also meets every driver above, and the team can switch without changing the application.

## IX. Chosen Stack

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

### Version Policy

Versions are the latest stable releases on the date of this document, except where the newest release is too recent for the dependencies or the code already runs on an earlier one:

- **Python 3.14**, not 3.15. The current ONNX Runtime release, 1.32.0 of Nov. 13, 2026, publishes wheels for Python 3.11 to 3.14 and none for 3.15 [11]. Migration to 3.15 is planned once the ML wheels are available.
- **PostgreSQL 18**, not 19. PostgreSQL 19 was released on Nov. 19, 2026 [12], but the server, Docker Compose and CI were set up on 18 (VRT-38). Moving to 19 means changing the image version in `compose.yaml` and the CI workflow and running the migration tests.
- **React Native 0.88, React 19.3, Expo SDK 58**, as in the VRT-39 spike. Expo SDK 58 is the current stable SDK and pins React Native 0.88 [9]. React Native 0.89 and Expo SDK 59, now in beta, are adopted when SDK 59 is stable.
- Library versions (FastAPI, Transformers, ONNX Runtime, Expo modules) are pinned in lock files when the code is created.

## X. Risks and Items to Verify

1. **Kazakh quality.** Kazakh has far less pre-training data than Russian in XLM-R [2], and the Kazakh test set is small. Mitigation: report F1 for each language with counts (MR-2; data plan, Section IX); compare XLM-R large and mDeBERTa-v3 on the validation set before the test set is used.
2. **CPU latency.** NFR-20 has not been measured. Mitigation: measure the exported ONNX model on the reference server during VRT-29; reduce the window overlap or use quantised weights if needed.
3. **Long dialogues.** A text of 10,000 characters (FR-26) exceeds 512 tokens. Windows of whole utterances with overlap must not lose the context of short answers ("Yes" to a direct question, VRT-26, Section VI), and findings from overlapping windows must be merged without duplicates.
4. **Share intent in Expo.** Receiving shared text needs a development build with the expo-sharing config plugin [10]; Expo Go cannot test it. FR-28 is Should, so a delay does not block the main scope.
5. **Hosted model for synthetic data.** The provider's terms must be checked and recorded before generation, and the model version recorded per item (data plan, Section II.B).
6. **New PostgreSQL major release.** Version 19 is new; the latest minor release must be checked before the reference deployment.
7. **Third-party details** (licences of model weights and datasets, Expo module behaviour) must be re-checked before the final report.

## References

[1] Z. Shen, K. Wang, Y. Zhang, G. Ngai, and E. Y. Fu, "Combating phone scams with LLM-based detection: Where do we stand?" 2024, _arXiv:2409.11643_.

[2] A. Conneau _et al._, "Unsupervised cross-lingual representation learning at scale," in _Proc. 58th Annual Meeting of the Association for Computational Linguistics_, 2020, pp. 8440–8451. [Online]. Available: <https://arxiv.org/abs/1911.02116>

[3] Microsoft, "mdeberta-v3-base," _Hugging Face_. Accessed: Dec. 27, 2026. [Online]. Available: <https://huggingface.co/microsoft/mdeberta-v3-base>

[4] Google Research, "Multilingual BERT models," _GitHub_. Accessed: Dec. 27, 2026. [Online]. Available: <https://github.com/google-research/bert/blob/master/multilingual.md>

[5] D. Zmitrovich _et al._, "A family of pretrained transformer language models for Russian," 2023, _arXiv:2309.10931_.

[6] kz-transformers, "Kaz-RoBERTa (base-sized model)," _Hugging Face_. Accessed: Dec. 27, 2026. [Online]. Available: <https://huggingface.co/kz-transformers/kaz-roberta-conversational>

[7] R. Yeshpanov and H. A. Varol, "KazSAnDRA: Kazakh sentiment analysis dataset of reviews and attitudes," in _Proc. 2024 Joint International Conference on Computational Linguistics, Language Resources and Evaluation (LREC-COLING 2024)_, 2024. [Online]. Available: <https://aclanthology.org/2024.lrec-main.844/>

[8] R. J. Zevallos, A. M. Schoene, and J. E. Ortega, "The first multilingual model for the detection of suicide texts," in _Proc. 2nd Workshop on Scaling Up Multilingual & Multi-Cultural Evaluation (SumEval)_, 2025, pp. 1–11. [Online]. Available: <https://aclanthology.org/2025.sumeval-2.1/>

[9] Expo, "SDK reference, version 58.0.0." Accessed: Dec. 27, 2026. [Online]. Available: <https://docs.expo.dev/versions/v58.0.0/>

[10] Expo, "Sharing," _Expo SDK 58 documentation_. Accessed: Dec. 27, 2026. [Online]. Available: <https://docs.expo.dev/versions/v58.0.0/sdk/sharing/>

[11] Microsoft, "onnxruntime 1.32.0," _PyPI_. Accessed: Dec. 27, 2026. [Online]. Available: <https://pypi.org/project/onnxruntime/>

[12] PostgreSQL Global Development Group, "PostgreSQL 19 released," Nov. 19, 2026. [Online]. Available: <https://www.postgresql.org/about/news/postgresql-19-released-3449/>
