# Requirements Specification

**Project:** VeriTalk. Development of an Application for Assessing the Risk of Phone Conversations Using Artificial Intelligence
**Task:** VRT-27 Requirements and use-case diagram for text-only scope (replaces VRT-7)
**Date:** Dec. 25, 2026
**Status:** Draft. The previous version, for the audio and fraud scope, is kept under the tag [`prob-period-1`](https://github.com/NikAlexan/veritalk/blob/prob-period-1/docs/06-requirements.md). Values marked *(P)* are preliminary and are confirmed in the verification plan (VRT-32).

## I. Purpose and Sources

This document lists what VeriTalk must do (functional requirements), how well it must do it (non-functional requirements) and what the data and the model must satisfy. The application takes the text of a dialogue, looks for signs of suicide risk, shows the evidence and guides the user to crisis help.

| Source | Used for | Label in this document |
| --- | --- | --- |
| [01-proposal.md](01-proposal.md), version 2 (VRT-24) | Published evidence, objectives, scope and exclusions | P1–P5, O1–O6 |
| [evidence/interview-notes.md](evidence/interview-notes.md) (Oct. 18–21, 2026) | Findings that do not depend on the earlier fraud scope | F5–F15 |
| [11-safety.md](11-safety.md) (VRT-25) | Safety rules, required wording, crisis contacts | SR-1–SR-15 |
| [10-supervisor-feedback.md](10-supervisor-feedback.md) (VRT-23) | Supervisor's comments | SV-1, SV-3, SV-4 |
| Risk taxonomy (VRT-26, in progress) | Indicators, protective factors, levels | TX |

If a requirement conflicts with a safety rule, the safety rule applies.

## II. Findings

### A. Published Evidence

The references are in the proposal, Section III.

| ID | Finding | Proposal reference |
| --- | --- | --- |
| P1 | 44.5% of people who died by suicide had communicated their intent, so a text can contain signs, but the absence of signs proves nothing | [4] |
| P2 | Relatives and friends found signs of distress hard to interpret, and taking action felt personally risky | [5] |
| P3 | Communication of intent alone does not predict suicide accurately enough | [4] |
| P4 | Existing multilingual models were not evaluated on Russian or Kazakh, and Kazakh had no database for this task in 2023 | [7], [10] |
| P5 | The open Russian datasets contain posts by single authors, not dialogues | [8], [9] |

### B. Interviews

The six interviews were held for the earlier scope and asked about fraud calls. Only findings about privacy, explanations, language and interface are used here. They are indicative: the participants were five students and one IT operator, and nobody was asked about suicide risk. The second wave (VRT-35) must check them. The numbers are the same as in the previous version.

| ID | Finding | Participants |
| --- | --- | --- |
| F5 | Existing apps are avoided or removed because of permissions, battery drain, contact-book access or false positives | S2, S3, S4 (3/6) |
| F7 | Users want to see the words or phrases behind a result, not only a label | S1, S4, S6 (3/6) |
| F10 | An analysis that takes about 30 s is too slow | S5 (1/6) |
| F11 | Users expect deletion and anonymity; S3 cares less about privacy | S1, S5, S6 (3/6) |
| F12 | Kazakh and Russian are mixed in one conversation | S2, S6 (2/6) |
| F13 | An important message must be very simple and conspicuous | S3 (1/6) |
| F14 | A participant already helps a family member during difficult calls | S1 (1/6) |
| F15 | Processing should be local on the phone, or the data deleted immediately | S1 (1/6) |

F1–F4, F6, F8 and F9 concern fraud calls, live analysis and recordings. They are not used.

### C. Supervisor's Comments

| ID | Comment, in short |
| --- | --- |
| SV-1 | The application needs more functionality than one detector and a defined list of screens; the client stays mobile |
| SV-3 | Calls cannot be recorded or captured; conversations are analysed as text |
| SV-4 | Suicide risk would show the social significance of the project more strongly |

### D. Untested Assumptions

| ID | Assumption | How it will be checked |
| --- | --- | --- |
| A1 | Relatives want to view reports shared by the user | Second-wave interviews |
| A2 | Users are willing to submit the text of a private conversation if the full text is not stored | Second-wave interviews |
| A3 | Processing on a project server is acceptable to users (F15 points the other way) | Second-wave interviews |
| A4 | Users can obtain the conversation as text by pasting, sharing or typing it | Usability test |
| A5 | Seeing crisis contacts next to the result makes users more likely to seek help | Second-wave interviews; not proven by this project |

## III. Conventions

- **Priority (MoSCoW).** *Must*: needed to meet objectives O1–O6 or a safety rule. *Should*: important, included if time allows.
- **Trace.** Each requirement cites at least one finding (P, F, SV), safety rule (SR) or the taxonomy (TX). Objectives (O) and use cases (UC) are added where they help.
- **Acceptance criterion.** Every requirement has a criterion that can be checked by a test, a measurement or an inspection.
- **Identifiers.** A requirement that keeps its intent keeps its number, even if the wording changed. Retired numbers are listed in Section IX and are not reused. New requirements start at FR-26, NFR-20 and MR-6.
- **Test data.** Tests, demonstrations and usability sessions use invented dialogues only.

## IV. Use Cases

![Use case diagram](../diagrams/02-use-case.png)

Source: [02-use-case.puml](../diagrams/02-use-case.puml).

| ID | Use case | Primary actor | Requirements |
| --- | --- | --- | --- |
| UC-1 | Manage consent | User | FR-1, FR-2, FR-3 |
| UC-5 | View a risk report | User | FR-9–FR-12, FR-15, FR-16, FR-29, FR-35 |
| UC-6 | Delete reports and personal data | User | FR-17 |
| UC-7 | Share a report or close access to it | User | FR-19 |
| UC-8 | View a shared report | Relative | FR-20, FR-35 |
| UC-9 | Analyse the text of a dialogue | User (secondary: messaging or notes app) | FR-13, FR-26, FR-27, FR-28, FR-30, FR-35 |
| UC-10 | Get help first at the high level | None (extends UC-5 and UC-8 when the level is *high*) | FR-31, FR-32 |
| UC-11 | Open crisis contacts | User, relative (secondary: phone dialler) | FR-33, FR-34, FR-36 |

UC-2, UC-3 and UC-4 (recorded call, live call, live warning) are retired. The actor is signed in for every use case except UC-1 and UC-11. UC-9 also requires the consent given in UC-1. UC-11 has no preconditions.

## V. Functional Requirements

### A. Consent and Privacy

| ID | Requirement | Priority | Trace | Acceptance criterion |
| --- | --- | --- | --- | --- |
| FR-1 | The app shall obtain the user's explicit consent to analysis before any text is sent, and the server shall not analyse without it | Must | SR-12, F11, UC-1 | With analysis consent off, the analysis endpoint returns 403 `consent_required` and the app does not send the text; with consent on, analysis works |
| FR-2 | The app shall keep separate consents for analysis and for report storage, and the user shall be able to withdraw either at any time | Must | SR-12, SR-13, F11, UC-1 | Two independent switches exist, both off by default. After analysis consent is withdrawn, the next request is rejected; after storage consent is withdrawn, no new report is stored. The database keeps the version of the consent text and the time of each change |
| FR-3 | Before the first analysis the app shall state in plain language what is analysed, that analysis runs on the VeriTalk server, what is stored, and that the text contains another person's words | Must | SR-12, F11, F15, UC-1 | The consent screen contains all four statements |
| FR-15 | A report shall be saved only if storage consent is given; otherwise it is shown once and discarded | Must | SR-13, F11, UC-5 | With storage consent off, the report is shown but is absent from the history and the database; with it on, it is present in both |
| FR-17 | The user shall be able to delete one report, all reports, or the account with all personal data | Must | SR-13, F11, UC-6 | After each action the database holds no rows for the deleted data, including findings and shares; a later request returns 404, also for a relative; deletion completes within 60 s |

### B. Input and Analysis

| ID | Requirement | Priority | Trace | Acceptance criterion |
| --- | --- | --- | --- | --- |
| FR-26 | The user shall be able to paste or type the text of a dialogue, one utterance per line, up to 10,000 characters *(P)* | Must | SV-3, O5, UC-9 | A pasted and a typed dialogue each produce a report; a text over the limit is not sent and the app states the limit |
| FR-27 | The app shall mark each utterance as said by the user or by the other person, propose the marks from name prefixes, and let the user correct them before submission. The analysis shall take the marks into account | Must | F7, TX, O3, UC-9 | For a dialogue with name prefixes the marks are filled in; a changed mark reaches the server; analysis cannot start while an utterance is unmarked; each finding in the report names the speaker |
| FR-28 | The app shall accept text shared from other applications through the Android share function and shall not submit it automatically | Should | SV-3, SR-11, UC-9 | Text shared from two different applications opens on the text input screen; nothing is sent until the user submits it |
| FR-13 | The system shall analyse Russian, Kazakh and mixed dialogues and report the detected language or languages | Must | F12, P4, UC-9 | One dialogue of each kind produces a report that names its language or languages |
| FR-30 | If the analysis fails, or the text is too short (fewer than two utterances *(P)*) or in an unsupported language, the app shall show no level, explain the problem with the required wording and offer the crisis contacts | Must | SR-4, UC-9 | For a server error, a lost connection, a one-line text and an English text, no level is shown or stored, and the message and the link to the contacts are present |

### C. Report

| ID | Requirement | Priority | Trace | Acceptance criterion |
| --- | --- | --- | --- | --- |
| FR-9 | Each report shall contain exactly one of four levels: none, low, moderate or high. No score, percentage, probability or forecast shall be shown | Must | SR-3, P3, TX, UC-5 | Schema test on 20 reports: one valid level each. No screen and no API response for the app contains a numeric risk or confidence value |
| FR-10 | Each report shall list the risk indicators and protective factors found, named as in the taxonomy, with the two groups shown separately | Must | TX, F7, UC-5 | Schema test: every finding has a type from the taxonomy; the report screen shows the two groups under separate headings |
| FR-11 | Each finding shall be linked to at least one supporting phrase that occurs word for word in the submitted text | Must | F7, SR-3, P2, UC-5 | In a 20-report test set every finding has a phrase, and every phrase is found in its source dialogue |
| FR-12 | Right after the analysis the app shall highlight the supporting phrase inside its utterance | Should | F7, P2, UC-5 | In a manual review of five reports the highlighted phrase matches the finding |
| FR-16 | The user shall be able to list and open saved reports | Must | SV-1, SR-13, UC-5 | The history shows saved reports, newest first, and opens each one; no full dialogue is shown |
| FR-29 | At the level *none* the app shall say that no signs were found in this text, with the required wording, and shall offer the crisis contacts | Must | SR-2, P1, UC-5 | The report uses the wording from 11-safety, Section III, links to the contacts and shows no green tick or similar symbol |
| FR-35 | The text input screen, every report and every shared report shall show the notice that the result is not a diagnosis | Must | SR-1, P3, UC-5, UC-8, UC-9 | On the smallest supported screen the notice is visible on each of these screens without scrolling or tapping |

### D. Safety and Crisis Help

| ID | Requirement | Priority | Trace | Acceptance criterion |
| --- | --- | --- | --- | --- |
| FR-31 | At the level *high* the safe-response screen shall open before the report. The report opens only after the user chooses to continue | Must | SR-5, P2, F13, UC-10 | For a high-level report opened after analysis, from the history and by a relative, the safe-response screen appears first in all three cases |
| FR-32 | The safe-response screen shall show call buttons for 112, 103 and 111 at the top, then the sentence for a user worried about themselves, then the steps from 11-safety, Section IV. It shall not name methods of self-harm | Must | SR-6, SR-7, UC-10 | The three buttons are visible without scrolling; the text matches 11-safety, Sections III and IV |
| FR-33 | Crisis contacts shall open without sign-in, without consent and without a network connection, and shall be linked from the sign-in screen, the home screen and every report | Must | SR-8, UC-11 | On a fresh installation in airplane mode the contacts open from the sign-in screen; the links exist on all listed screens |
| FR-34 | The app shall show only contacts marked *Confirmed* in 11-safety, Section V. A copy is built into the app and is updated from the server when a connection is available | Must | SR-9, SR-8, UC-11 | The contacts on the screen equal the confirmed rows of the table; after a contact is removed on the server, it disappears from the app at the next start with a connection |
| FR-36 | The application shall never contact anyone by itself. A call button opens the phone dialler with the number filled in, and the user starts the call | Must | SR-10, UC-11 | Each call button opens the dialler and places no call; code review finds no automatic call or message and no call permission |
| FR-37 | Notifications, if used, shall not mention suicide, the level or a person's name | Must | SR-15 | Review of all notification texts |

### E. Accounts, Sharing and Interface

| ID | Requirement | Priority | Trace | Acceptance criterion |
| --- | --- | --- | --- | --- |
| FR-21 | The user shall be able to register, sign in and sign out | Must | SR-13, SR-14, F11 | A new user can register, sign in and sign out; one user cannot open another user's report unless it is shared (403 or 404) |
| FR-19 | The user shall be able to share a saved report with a chosen relative after seeing what will be sent, and to close the access later | Must | SR-14, F14, A1, O5, UC-7 | The preview equals what the relative sees; the relative sees the report after sharing; after access is closed the request returns 403 |
| FR-20 | The relative shall view a shared report read-only, with the notice and the crisis contacts | Must | SR-14, SR-1, F14, A1, UC-8 | The shared view has the notice and the contacts and no share, edit or delete controls; the API rejects these actions |
| FR-22 | The interface shall be available in Russian | Must | SR-1, SR-2 (11-safety, Section III) | No untranslated strings in the Russian build |
| FR-23 | The interface shall also be available in Kazakh, checked by a native speaker | Should | SR-1, SR-2 (11-safety, Section III), F12 | No untranslated strings in the Kazakh build; the check is recorded |

## VI. Non-Functional Requirements

| ID | Requirement | Priority | Trace | Acceptance criterion |
| --- | --- | --- | --- | --- |
| NFR-5 | All traffic between the app and the server shall use TLS 1.2 or newer | Must | F11, SR-13 | Plain HTTP is refused; a scan finds no protocol below TLS 1.2 |
| NFR-7 | The full text of a dialogue shall not be stored on the server or on the phone. It is held in memory while the analysis runs. A saved report keeps only the level, the findings, their supporting phrases with the speaker mark, the languages, the model version and the date | Must | SR-13, F11, F15 | The database schema has no field for the dialogue or for whole utterances; after 20 analyses, including failed ones, a search for marker phrases finds nothing in the database, logs, temporary files or app storage, except supporting phrases in saved reports |
| NFR-8 | The app shall request no access to the microphone, SMS, call log, contacts, phone state or accessibility services, and shall not read the clipboard without a user action | Must | SR-11, F5 | Check of the final Android manifest and code review |
| NFR-9 | Every protected endpoint shall reject missing, malformed and expired tokens | Must | SR-13, SR-14, F11 | An automated test over all protected routes returns 401 for each case |
| NFR-10 | The model shall run on servers controlled by the project. No dialogue text or report is sent to a third-party service, including analytics and crash reporting | Must | F15, F11, SR-13 | Configuration review and a traffic capture during one analysis show no such requests |
| NFR-11 | Registration shall not require a phone number, and the app shall not ask for the name or contact details of the person in the conversation | Should | F11, SR-12 | Review of the forms and the data model |
| NFR-12 | The safe-response screen shall be understood | Must | SR-5, SR-6, F13, O6 | In a usability test with at least five participants and an invented dialogue, at least 80% name whom to call and find the call button within 10 s *(P)* |
| NFR-13 | Core tasks shall be completable without help | Should | A4, F13, O6 | At least 80% of participants submit a prepared text and open the report unaided within 3 min *(P)* |
| NFR-15 | Text shall be readable: at least 18 sp on the safe-response heading and call buttons, at least 14 sp for body text, contrast of at least 4.5:1 | Should | F13 | Accessibility scanner report on all screens |
| NFR-17 | The app shall run on Android 10 or newer | Must | SV-1, O5 | The app installs and completes UC-1 and UC-5 to UC-11 on two physical devices |
| NFR-20 | The result of a text of up to 5,000 characters shall appear within 10 s in 95% of cases, with five analyses running at the same time *(P)* | Should | F10 | Measured over at least 50 requests on the reference deployment |
| NFR-21 | No text in the app, in any language, shall contain the wording forbidden in 11-safety, Section III | Must | SR-2, SR-3, P3 | Review of all interface strings against the list for each release |

## VII. Data and Model Requirements

| ID | Requirement | Priority | Trace | Acceptance criterion |
| --- | --- | --- | --- | --- |
| MR-6 | A documented taxonomy shall define the risk indicators, the protective factors and the rules that turn findings into one of the four levels. The same findings always give the same level | Must | TX, SR-3, SV-4, O1 | The document defines each of the nine indicators and three protective factors with examples in Russian and Kazakh; unit tests cover every level rule |
| MR-4 | The corpus shall contain at least 300 annotated dialogues, at least 100 of them Kazakh or mixed, annotated according to the taxonomy | Must | P4, P5, F12, TX, O1 | The dataset manifest shows the counts by language and source |
| MR-7 | The test set shall be frozen before the first model evaluation and shall contain no synthetic dialogues | Must | P5, O1 | The manifest records the freeze date and a checksum; every test item has a non-synthetic source |
| MR-1 | A keyword baseline shall produce indicators and a level for the same test set as the model | Must | TX, P4, O2 | Baseline output exists for every test dialogue |
| MR-2 | The model shall achieve a higher F1 score than the baseline on the test set, for Russian and for Kazakh separately | Must | P4, F12, O3 | The evaluation report shows F1 for both systems and both languages, with the model above the baseline in each; results for mixed dialogues are reported separately |
| MR-8 | Recall on the level *high* and the share of dialogues wrongly given the level *high* shall be reported for the model and the baseline, for each language | Must | P1, P3, F5, O2, O3 | The evaluation report contains both values with the number of dialogues behind them |
| MR-5 | Every report shall record the version of the model and of the taxonomy that produced it | Must | TX, SR-3 | Every saved report has both values |

## VIII. Constraints

| ID | Constraint | Source |
| --- | --- | --- |
| C-1 | The app informs the user and never acts instead of them | SR-10; Proposal, Exclusion 3 |
| C-2 | The only input is text that the user submits. The app does not record, upload or transcribe audio | SV-3; Proposal, Exclusion 1 |
| C-5 | The supported languages of a dialogue are Russian and Kazakh | Proposal, Exclusion 6; F12 |
| C-6 | Analysis runs on the server, not on the phone | Proposal, O4 |
| C-7 | The result is not a diagnosis and is not intended for clinical assessment or for screening by organisations | SR-1; Proposal, Exclusion 2 |
| C-8 | There is no monitoring of another person | SR-11; Proposal, Exclusion 4 |
| C-9 | Only suicide risk is assessed | Proposal, Exclusion 5; TX |

C-3 (synthetic voices) and C-4 (bank and operator systems) belonged to the earlier scope and are retired.

## IX. Changes from the Previous Version

| Change | Requirements |
| --- | --- |
| Retired: recordings, microphone, live analysis and live warning | FR-4, FR-5, FR-6, FR-7, FR-8, FR-18, NFR-1, NFR-2, NFR-3, NFR-14, NFR-16, NFR-18 |
| Retired: audio deletion and its confirmation | FR-14, NFR-6 |
| Retired: speech recognition quality | MR-3 |
| Retired: 0–100 score, warning threshold and sensitivity setting | FR-25, NFR-4; FR-9 now uses four levels |
| Retired: no finding, safety rule or taxonomy item supports it | FR-24 (English interface), NFR-19 (local start with Docker Compose, which stays a development task) |
| Raised from Should to Must, because O4, O5 and SR-14 now include sharing | FR-19, FR-20 |
| Added: text input, speaker marks, shared text, failed analysis | FR-26, FR-27, FR-28, FR-30 |
| Added: safety | FR-29, FR-31–FR-37, NFR-21 |
| Added: other | NFR-20, MR-6, MR-7, MR-8 |

## X. Conflicts and Decisions

| ID | Conflict | Decision | Consequence |
| --- | --- | --- | --- |
| RD-1 | F15 (local processing) versus C-6 (server) | Keep the server, because the model is developed and updated there. Compensate with FR-3, NFR-7 and NFR-10 | Some users may decline; A3 is checked in the second wave |
| RD-2 | FR-12 (phrase highlighted inside its utterance) versus SR-13 (a saved report keeps only phrases) | The utterance is shown only right after the analysis. The saved and the shared report contain the phrase without the rest of the utterance | If most utterances had findings, storing them would store most of the dialogue. The prototype (VRT-28) shows whole utterances in saved reports and needs a change |
| RD-3 | SR-8 (contacts work offline) versus the rule that an unconfirmed contact is removed on the same day | Build the contacts into the app and update them from the server (FR-34) | A phone that stays offline can show an old contact until it connects |
| RD-4 | F7 (explain the result) versus SR-3 (no probabilities) | Explain with phrases and indicator names. The model's confidence values stay on the server and are used only for evaluation | FR-10 no longer has a confidence value |

## XI. Traceability

### A. Findings

| Finding | Requirements |
| --- | --- |
| P1 | FR-29, MR-8 |
| P2 | FR-11, FR-12, FR-31 |
| P3 | FR-9, FR-35, NFR-21, MR-8 |
| P4 | FR-13, MR-1, MR-2, MR-4 |
| P5 | MR-4, MR-7 |
| F5 | NFR-8, MR-8 |
| F7 | FR-10, FR-11, FR-12, FR-27 |
| F10 | NFR-20 |
| F11 | FR-1, FR-2, FR-3, FR-15, FR-17, FR-21, NFR-5, NFR-7, NFR-9, NFR-10, NFR-11 |
| F12 | FR-13, FR-23, MR-2, MR-4 |
| F13 | FR-31, NFR-12, NFR-13, NFR-15 |
| F14 | FR-19, FR-20 |
| F15 | FR-3, NFR-7, NFR-10 |
| SV-1 | FR-16, NFR-17 |
| SV-3 | FR-26, FR-28 |
| SV-4 | MR-6, C-9 |

### B. Safety Rules

| Rule | Requirements |
| --- | --- |
| SR-1 | FR-20, FR-22, FR-23, FR-35 |
| SR-2 | FR-22, FR-23, FR-29, NFR-21 |
| SR-3 | FR-9, FR-11, NFR-21, MR-5, MR-6 |
| SR-4 | FR-30 |
| SR-5 | FR-31, NFR-12 |
| SR-6 | FR-32, NFR-12 |
| SR-7 | FR-32 |
| SR-8 | FR-33, FR-34 |
| SR-9 | FR-34 |
| SR-10 | FR-36 |
| SR-11 | FR-28, NFR-8 |
| SR-12 | FR-1, FR-2, FR-3, NFR-11 |
| SR-13 | FR-2, FR-15, FR-16, FR-17, FR-21, NFR-5, NFR-7, NFR-9, NFR-10 |
| SR-14 | FR-19, FR-20, FR-21, NFR-9 |
| SR-15 | FR-37 |

### C. Taxonomy

| Part | Requirements |
| --- | --- |
| Indicators and protective factors | FR-10, FR-27, MR-1, MR-4, MR-5, MR-6 |
| Levels | FR-9, MR-1, MR-5, MR-6 |

## XII. Verification of This Document

| Check | Result |
| --- | --- |
| Every requirement traces to a finding, a safety rule or the taxonomy | ✔ Sections V–VII, checked with a script against Section XI |
| Every Must requirement has an acceptance criterion | ✔ Should requirements have one too |
| Every used finding and every safety rule SR-1–SR-15 maps to a requirement or a constraint | ✔ Section XI |
| Every use case is covered by at least one requirement | ✔ Section IV |
| Totals | 28 functional (25 Must, 3 Should), 12 non-functional (8 Must, 4 Should), 7 data and model (7 Must) |

## XIII. Open Points

1. **Scope confirmation.** The supervisor's confirmation that suicide risk is the only risk type is not recorded (D2 and D3 in [10-supervisor-feedback.md](10-supervisor-feedback.md)). If fraud returns to the scope, C-9, FR-9, FR-10 and MR-6 change.
2. **Taxonomy (VRT-26).** The names of the indicators and the level rules are not final. FR-9, FR-10 and MR-6 refer to them and do not define them.
3. **Backend agreement (VRT-29).** Status codes, the text limit (FR-26) and the server list of contacts (FR-34) are proposals for the API contract.
4. **Prototype (VRT-28).** RD-2 requires saved and shared reports to show phrases, not whole utterances. FR-27 requires a mark on every utterance before submission.
5. **Kazakh interface.** 11-safety, Section III says that the interface is in Russian and Kazakh. FR-23 is Should because no team task covers the translation yet. The team must decide whether it becomes Must.
6. **Specialist review.** A mental health specialist has not reviewed the safety rules. Requirements that trace to them may change after the review.
7. **Dependent documents.** The architecture (VRT-29) and the verification plan (VRT-32) still refer to the retired requirements until their tasks are done.
