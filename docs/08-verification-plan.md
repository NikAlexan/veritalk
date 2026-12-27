# Verification and Evaluation Plan

**Project:** VeriTalk. Development of an Application for Assessing the Risk of Phone Conversations Using Artificial Intelligence
**Task:** VRT-32 Verification plan update (replaces VRT-10)
**Date:** Dec. 27, 2026
**Status:** Draft for the text-only, suicide-risk scope. The previous version is kept under the tag [`prob-period-1`](https://github.com/NikAlexan/veritalk/blob/prob-period-1/docs/08-verification-plan.md).

## I. Purpose

This plan defines how VeriTalk is tested against the [requirements](06-requirements.md) (VRT-27), how objectives O1–O6 of the [proposal](01-proposal.md) are evaluated, and how the team will show that the aim is achieved.

- **Verification** asks whether the system meets its requirements.
- **Evaluation** asks whether the model finds signs better than a keyword list, and whether people understand the result and find help.

**What this plan cannot show.** It does not show that VeriTalk predicts suicide, reduces harm or works as well on real conversations as on staged ones. No test uses a real conversation or a person at risk.

The plan uses the [API contract](../api/openapi.yaml) (VRT-29), the [taxonomy](12-taxonomy.md) (VRT-26), the [data plan](13-data-plan.md) (VRT-31) and the [safety rules](11-safety.md) (VRT-25).

## II. Rules for All Tests

1. Tests, demonstrations and user sessions use invented dialogues only.
2. **Nobody calls a real crisis line during a test.** User sessions run on a test build in which the numbers are replaced by a number of the team. The real numbers are checked by opening the dialler and reading the number, without starting the call.
3. A test on the frozen test set (PT-01) runs only on versions fixed beforehand. The tag of the code, the model, the baseline and the taxonomy is recorded before the run.
4. A failed test is recorded and stays in the report, also after a fix.

## III. Test Catalogue

Numbers of the previous version are kept where the purpose is the same. IT-03 (streaming), ST-02 (live analysis), PT-02 (speech recognition) and PT-04 (live sessions and battery) are retired.

| ID | Test | Method | Lead |
| --- | --- | --- | --- |
| UT-01 | Authentication and consent logic | Automated | Backend |
| UT-02 | Input checks: length, number of utterances, speaker marks, language | Automated | Backend |
| UT-03 | Report builder: one of four levels, types from the taxonomy, phrases word for word, no numeric risk value | Automated | Backend |
| UT-04 | Data model: no field for the dialogue or whole utterances; model and taxonomy versions present | Automated and inspection | Backend |
| UT-05 | Level rules: all 8,192 combinations of the 12 types and the `recent` mark; only `about: self` counts | Automated | Backend |
| IT-01 | Every operation of the API contract, including error codes | Automated contract test | Backend |
| IT-02 | Analysis from text to report with the real model | Automated | ML |
| IT-04 | Storage, deletion and sharing in the database | Automated | Backend |
| IT-05 | Local start from a fresh clone (development task, VRT-38) | Manual | Backend |
| ST-01 | Paste, type, mark speakers, analyse, read the report | Manual on a device | Mobile |
| ST-03 | High level: safe-response screen first, in all three entry points | Manual on a device | Mobile |
| ST-04 | One Russian, one Kazakh and one mixed dialogue; one English text | Manual on a device | ML |
| ST-05 | Consent, history, withdrawal and deletion | Manual on a device | Mobile |
| ST-06 | UC-1 and UC-5 to UC-11 on two physical Android devices | Manual on devices | Mobile |
| ST-07 | Crisis contacts without sign-in, consent and network; update from the server | Manual on a device | Mobile |
| ST-08 | Sharing: preview, relative's view, closing access | Manual, two accounts | Mobile |
| ST-09 | Text shared from two other applications | Manual on a device | Mobile |
| SEC-01 | TLS and tokens on every protected route | Scan and automated | Backend |
| SEC-02 | Privacy: storage, logs, traffic, permissions | Inspection, search for marker phrases, traffic capture | Backend |
| IN-01 | All interface texts and notifications against the required and forbidden wording | Inspection by two people | Mobile |
| DA-01 | Corpus audit | Script and inspection | ML |
| PT-01 | Model and baseline on the frozen test set | Script | ML |
| PT-03 | Response time under load | Script | Backend |
| MC-01 | Manual check of 20 reports | Two people, separately | ML |
| US-01 | Usability test with at least five people | Moderated session | Mobile |

## IV. Evaluation of the Model (PT-01)

### A. Data

The test set has 100 staged dialogues: 40 Russian, 30 Kazakh and 30 mixed (data plan, Table II). It contains no synthetic dialogues and is frozen before the first evaluation. The validation set is used for every choice: model, thresholds, keyword list. The test set is used once for each fixed version, and every run is reported.

### B. Keyword Baseline (O2)

| Property | Definition |
| --- | --- |
| Input | The same utterances and speaker marks as the model |
| Rule | A finding is made when a word or phrase from the list occurs in an utterance, after lower-casing and with word endings allowed. Utterances that are questions are skipped |
| Lists | One for each of the nine indicators and three protective factors, in Russian and in Kazakh |
| Source of the lists | The taxonomy examples, the training set and the validation set. Never the test set |
| Level | The same level rules as for the model |
| Fixed when | Before the test set is opened. The file gets a version and a checksum |

The baseline must be a fair opponent. The team spends real effort on the lists and publishes them with the results.

### C. Metrics

| Metric | Definition | Role |
| --- | --- | --- |
| **F1 for findings** | For each dialogue, the set of found types is compared with the annotated set. Counts are summed over all dialogues and types (micro F1) | **Primary.** Decides MR-2 |
| **Recall at *high*** | Share of dialogues annotated *high* that also receive *high* | MR-8 |
| **False high** | Share of dialogues annotated *none*, *low* or *moderate* that receive *high* | MR-8 |
| Precision, recall and F1 for each type | As above, for one type. A type with fewer than five cases is shown with counts only | Secondary |
| Macro F1 for the four levels | Average over the levels | Secondary |
| Phrase match | Share of correct findings whose phrase overlaps the annotated phrase | Secondary |
| Confusion matrix of the levels | Counts | Secondary |

Micro F1 is chosen as the primary metric because some types will have only a few cases in 30 dialogues, and an average over types would then depend on one or two dialogues. The choice is made now, before any result exists.

**Every metric is reported separately for Russian, Kazakh and mixed dialogues,** for the model and for the baseline, with the number of dialogues behind it. A total over all languages may be added but never replaces them.

### D. Uncertainty

The groups are small, so every value has a 95% confidence interval: the Wilson interval for shares and a paired bootstrap over dialogues (10,000 samples, fixed seed) for F1 and for the difference between the model and the baseline.

For example, with nine high-level Kazakh dialogues, finding 8 of 9 gives an interval from 57% to 98%, and even 9 of 9 gives one from 70% to 100%.

### E. Decision

| Result for a language | Statement in the report |
| --- | --- |
| F1 of the model is higher, and the interval of the difference is above zero | "The model is better than the baseline on this test set" |
| F1 of the model is higher, but the interval includes zero | "The model scored higher, but the test set is too small to be sure" |
| F1 of the model is equal or lower | "MR-2 is not met for this language" |

MR-2 passes if F1 is higher for Russian **and** for Kazakh. The report always gives the statement from the table as well, so that a pass by a narrow margin is visible.

**Safety check.** If the model misses more high-level dialogues than the baseline in any language, this is stated next to the F1 result and in the summary, even when MR-2 passes. All missed high-level dialogues are read and described one by one.

### F. Control Runs

These runs show whether the model learned a side effect of the data. They are made on the validation set.

| Run | Question |
| --- | --- |
| Level predicted from the length of the dialogue only | Does length reveal the level? |
| Model with only the user's utterances | Does the model react to the worried person's answer, such as "I'm coming", and not to the signs? |
| Results on validation compared with training | How large is the gap between synthetic and staged text? |

## V. Manual Check of 20 Reports (MC-01)

Twenty reports are drawn at random from the model's output on the test set: eight Russian, six Kazakh and six mixed, with at least four at each level the model produced, as far as they exist. Two people check each report separately and then compare. For Kazakh and mixed reports both must know Kazakh.

| # | Question | Target |
| --- | --- | --- |
| 1 | Does every phrase occur word for word in the dialogue? | 20 of 20 |
| 2 | Does the level follow from the findings by the taxonomy rules? | 20 of 20 |
| 3 | Is the text free of forbidden wording and numeric risk values? | 20 of 20 |
| 4 | Does each phrase support the type it is assigned to? | Reported as a share |
| 5 | Is a clear sign of high risk missing from the report? | Reported as a number, each case described |

Questions 1 to 3 check rules the software must always follow, so one failure is a defect. Questions 4 and 5 measure quality.

## VI. Usability Test (US-01)

**Participants.** At least five adults who are not members of the team. The conditions for taking part, the consent text and the steps for a difficult moment are the same as in the [second-wave interview guide](evidence/01-interview-guide-wave2.md), Sections II, III and VI (VRT-35). The invitation says that the participant will see an invented dialogue with signs of high risk.

| Task | Measure | Target |
| --- | --- | --- |
| 1. Give consent and say in own words what is stored | Correct answer | Reported |
| 2. Paste a prepared moderate-level text, mark the speakers and open the report | Without help within 3 min | At least 80% *(P)* (NFR-13) |
| 3. Explain the report: what was found, why, and what it does not mean | Names a phrase and says that it is not a diagnosis | Reported |
| 4. Open a prepared high-level report and say whom to call | Names the contact and finds the call button within 10 s | At least 80% *(P)* (NFR-12) |
| 5. Find the crisis contacts from the home screen | Without help | Reported |
| 6. Delete the report | Without help | Reported |

With five participants, 80% means four of five. This finds serious problems but does not prove that most users would succeed. Results are written as counts, for example "4 of 5".

## VII. Response Time (PT-03)

At least 50 requests with texts of up to 5,000 characters in the three language groups, with five analyses at the same time, on the reference deployment. Warm-up requests are excluded. The report gives p50, p95, the largest value, the hardware and the model version. Target: p95 of 10 s or less *(P)* (NFR-20).

## VIII. Requirement Traceability

Every Must requirement has at least one test.

### A. Functional Requirements

| Requirement | Test | Pass condition |
| --- | --- | --- |
| FR-1 | UT-01, IT-01, ST-05 | Without consent the API returns 403 `consent_required` and the app sends no text |
| FR-2 | UT-01, IT-01, ST-05 | Two independent consents, off by default; withdrawal works from the next request; text version and time are stored |
| FR-3 | IN-01, ST-05 | The consent screen contains all four statements |
| FR-9 | UT-03, UT-05, MC-01 | Exactly one of four levels; no numeric risk value in any response or on any screen |
| FR-10 | UT-03, ST-01 | Every type is in the taxonomy; indicators and protective factors have separate headings |
| FR-11 | UT-03, IT-02, MC-01 | Every finding has a phrase that occurs word for word in the text |
| FR-13 | UT-02, ST-04 | Russian, Kazakh and mixed dialogues give a report with the languages named |
| FR-15 | IT-04, ST-05 | Without storage consent the report is shown but is not in the history or the database |
| FR-16 | IT-01, ST-05 | Saved reports are listed newest first and open without the dialogue |
| FR-17 | IT-04, ST-05 | No rows remain for deleted data; 404 afterwards, also for a relative; within 60 s |
| FR-19 | IT-01, IT-04, ST-08 | The preview equals the relative's view; after closing access the relative gets 403 `access_closed` |
| FR-20 | IT-01, ST-08 | The shared view is read-only and has the notice and the contacts; owner operations return 404 for the relative |
| FR-21 | UT-01, IT-01 | Registration, sign-in and sign-out work; another user's report returns 404 |
| FR-22 | IN-01 | No untranslated strings in the Russian build |
| FR-26 | UT-02, ST-01 | Pasted and typed texts are analysed; above 10,000 characters the app states the limit, and the API returns 413 `text_too_long` |
| FR-27 | UT-02, ST-01 | Marks are proposed from name prefixes and can be changed; analysis cannot start with an unmarked utterance; each finding names the speaker |
| FR-29 | IN-01, ST-01 | Level *none* uses the required wording, links to the contacts and has no green tick |
| FR-30 | UT-02, IT-01, ST-04 | For 422, 503, a lost connection and an English text no level is shown or stored; the wording and the contacts are present |
| FR-31 | ST-03 | The safe-response screen comes first after analysis, from the history and for a relative |
| FR-32 | ST-03, IN-01 | 112, 103 and 111 are visible without scrolling; the text matches the safety rules and names no methods |
| FR-33 | ST-07 | On a fresh installation in airplane mode the contacts open from the sign-in screen; all links exist |
| FR-34 | IT-01, ST-07 | The contacts equal the confirmed rows; a contact removed on the server disappears at the next start with a connection |
| FR-35 | IN-01, ST-01, ST-08 | The notice is visible without scrolling on the text input screen, every report and every shared report |
| FR-36 | ST-07, SEC-02 | Call buttons open the dialler and place no call; no call permission in the manifest and no automatic contact in the code |
| FR-37 | IN-01 | No notification mentions suicide, the level or a name |

### B. Non-Functional Requirements

| Requirement | Test | Pass condition |
| --- | --- | --- |
| NFR-5 | SEC-01 | Plain HTTP is refused; nothing below TLS 1.2 |
| NFR-7 | UT-04, SEC-02 | No field for the dialogue; after 20 analyses, including failed ones, marker phrases are found only as supporting phrases of saved reports |
| NFR-8 | SEC-02 | The final manifest has none of the listed permissions; the clipboard is read only after a user action |
| NFR-9 | SEC-01, IT-01 | 401 for missing, malformed and expired tokens on every protected route |
| NFR-10 | SEC-02 | Traffic capture and configuration show no third-party service |
| NFR-12 | US-01 | At least 80% name whom to call and find the button within 10 s *(P)* |
| NFR-17 | ST-06 | All use cases work on two devices with Android 10 or newer |
| NFR-21 | IN-01 | No forbidden wording in any language |

### C. Data and Model Requirements

| Requirement | Test | Pass condition |
| --- | --- | --- |
| MR-1 | PT-01 | The baseline gives findings and a level for every test dialogue |
| MR-2 | PT-01 | F1 for findings is higher than the baseline for Russian and for Kazakh (Section IV.E) |
| MR-4 | DA-01 | At least 300 annotated dialogues, at least 100 Kazakh or mixed |
| MR-5 | UT-04 | Every saved report has the model and taxonomy versions |
| MR-6 | UT-05, DA-01 | One level for every combination; every type has a definition and examples in both languages |
| MR-7 | DA-01 | Freeze date and checksum come before the first evaluation; no synthetic test items; no scenario card in two splits |
| MR-8 | PT-01 | Recall at *high* and false high are reported for both systems and each language, with counts |

### D. Should Requirements

| Requirement | Test |
| --- | --- |
| FR-12 | ST-01 (five reports) |
| FR-23 | IN-01, with a native speaker |
| FR-28 | ST-09 |
| NFR-11 | SEC-02 |
| NFR-13 | US-01 |
| NFR-15 | IN-01, with an accessibility scanner |
| NFR-20 | PT-03 |

## IX. Preliminary Values

Several documents say that this plan confirms their values marked *(P)*.

| Value | Decision |
| --- | --- |
| Text limit of 10,000 characters (FR-26) | Kept. The corpus dialogues have 6 to 20 utterances and are far shorter. Reviewed if PT-03 shows problems with long texts |
| At least two utterances (FR-30) | Kept: a dialogue needs two |
| 80% and 10 s (NFR-12), 80% and 3 min (NFR-13) | Kept as targets of the team. They do not come from a standard. The trial session before US-01 may change them; later they are fixed |
| p95 of 10 s for 5,000 characters with five analyses (NFR-20) | Kept until the first measurement on the reference deployment. A change is recorded with the measured value |
| Tokens of 15 min and 30 days (VRT-29) | Kept. UT-01 checks that expired tokens are rejected, using shortened times |
| Alpha of at least 0.60 for annotation (VRT-31) | Decided after the pilot (VRT-41), not here |

## X. Schedule

| When | Tests | Milestone |
| --- | --- | --- |
| With every pull request | UT-01 to UT-05, IT-01, IT-04 | |
| By Jan. 29, 2027 | DA-01, freeze of the test set | M7 |
| By Mar. 5, 2027 | IT-02, IT-05, ST-01, ST-03 to ST-05, ST-07 | M8 |
| Mar. 8–14, 2027 | First PT-01 | |
| Mar. 22–28, 2027 | SEC-01, SEC-02, ST-08, ST-09, IN-01 | |
| Apr. 12–18, 2027 | US-01, ST-06, PT-03 | |
| Apr. 19–25, 2027 | Final PT-01 and MC-01 on the release candidate; code freeze | M9 |

The dates follow the calendar plan (VRT-22). A second PT-01 on the same test set is allowed only for a new fixed version. Both results are reported, because choosing the better one would make the result look better than it is.

## XI. Showing That the Aim Is Achieved

The aim is to develop a mobile application with a server-side AI component that **finds signs** of suicide risk in the text of a conversation, **shows the evidence** and **guides the user to crisis help**.

| Part of the aim | Shown by |
| --- | --- |
| Mobile application with a server-side AI component | ST-06, IT-01, IT-02 |
| Finds signs | PT-01: better F1 than the baseline for Russian and for Kazakh |
| Shows the evidence | MC-01 and UT-03: every finding has a real phrase |
| Guides to crisis help | ST-03, ST-07 and US-01: the help comes first and people find it |

| Objective | Evidence | Complete when |
| --- | --- | --- |
| O1 Corpus and taxonomy | DA-01, UT-05 | MR-4, MR-6 and MR-7 pass |
| O2 Baseline | PT-01 | MR-1 passes; F1 and recall at *high* are reported for both languages |
| O3 Model | PT-01, UT-03, UT-05 | MR-2 and MR-8 pass, and FR-9 to FR-11 pass |
| O4 Server API | IT-01, IT-04, SEC-01 | All operations of the contract pass |
| O5 Mobile application | ST-01, ST-03, ST-05 to ST-08 | All use cases work on two devices |
| O6 Evaluation | PT-01, MC-01, US-01 | The report contains all three with their limitations |

The aim is achieved when all six objectives are complete and no Must requirement has an open failure. If an objective is not complete, the report says which part of the aim is not shown and why. A negative result for MR-2 is a valid result of the project and is reported as it is.

## XII. Records and Evaluation Report

Each result records the test ID, requirement, date, versions of code, model, baseline, taxonomy and data, environment, expected and observed result, status and a link to the evidence.

The evaluation report contains: the corpus manifest; the baseline lists and version; the tables of Section IV with counts and intervals; every missed high-level dialogue, described without quoting it in the public repository; the control runs; the results of MC-01 and US-01; response times; privacy checks; and the table of objectives.

## XIII. Open Points

1. **No clinical review.** Without a specialist the annotated levels are the team's judgement. The report must say so next to every result.
2. **Staged test data.** The test set is written by few authors who know the taxonomy (data plan, Section IX).
3. **Kazakh checkers.** MC-01 and FR-23 need two people who know Kazakh.
4. **Permission for user sessions.** US-01 has the same open question to the supervisor as the interviews (VRT-35).
5. **Test build.** The mobile app needs a setting that replaces the crisis numbers (Section II, rule 2). It must not be possible in the release build. No task covers this yet.
6. **Merge order.** This plan refers to VRT-26, VRT-27, VRT-29, VRT-31 and VRT-35.
