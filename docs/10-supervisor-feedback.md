# Supervisor Feedback

**Project:** VeriTalk. Development of an Application for Assessing the Risk of Phone Conversations Using Artificial Intelligence
**Task:** VRT-23 Supervisor feedback document (continues VRT-12)
**Supervisor:** Azamat Serek, PhD, Associate Professor, School of Software Engineering
**Date:** Dec. 23, 2026
**Status:** Living document, updated after each supervisor review

## I. Purpose

This document records the supervisor's comments, the team's decision on each comment and the place where the decision is carried out. It was first written on Oct. 24, 2026 as Section 11 of the Probationary Period 1 report. This version adds the scope decisions made since then.

Labels:

- **SV-1 to SV-6** are the supervisor's comments. The Probationary Period 1 report, the Stage 1 report and the calendar plan call them S1 to S6. They are renamed here because S1 to S6 already identify interview participants in [06-requirements.md](06-requirements.md) and the [interview notes](evidence/interview-notes.md).
- **T1 to T5** are findings from the team's own review.
- **D1 to D3** are scope decisions.

Statuses:

- **Closed:** the change is merged to `main`, or the team and the supervisor agreed that no change is needed.
- **Open:** work remains. The entry names the task that covers it, or says that no task exists yet.

## II. Reviews

| Date | Format | Reviewed | Outcome |
| --- | --- | --- | --- |
| Oct. 19, 2026 | Meeting | Individual work plans of all three team members | The supervisor approved the plans |
| Oct. 24, 2026 | Messenger discussion with Abilkaiyr Ozbekbay, shared with the team | Project scope, target platform, analysis modes and the risks the application assesses | Six comments, SV-1 to SV-6 |

## III. Supervisor Comments and Decisions

| # | Topic | Supervisor's comment | Decision | Addressed in | Status |
| --- | --- | --- | --- | --- | --- |
| SV-1 | Platform and functionality | The supervisor expected a web application rather than a mobile one and asked which pages the application will have. Fraud detection alone looks like too little functionality. | The client stays mobile, built with React Native. The application has 11 screens, listed in Section V. | Proposal ([VRT-24]), requirements ([VRT-27]), prototype ([VRT-28]), technology comparison ([VRT-30]) | Open |
| SV-2 | Focus | The supervisor first suggested moving the focus to SMS and bank fraud texts, so that the team can go deeper into machine learning. The application looked too broad. | Superseded by SV-3 and SV-4. In the same discussion the supervisor agreed to keep phone conversations, analysed as text. | No change needed | Closed |
| SV-3 | Call recording and real-time analysis | Android and iOS do not allow real-time call recording, uploading a recording file is not practical, and recording calls is considered illegal. Phone conversations can be analysed as text. | The only input is the text of a dialogue. Audio and speech recognition are dropped (D1). Real-time analysis stays an optional feature if time remains, as the supervisor agreed. | Proposal ([VRT-24]), requirements ([VRT-27]), architecture ([VRT-29]), technology comparison ([VRT-30]), verification plan ([VRT-32]) | Open |
| SV-4 | Types of risk | "Risk" should cover more than fraud, for example suicide risk, which would show the social significance of the project more strongly. | On Oct. 24 the team agreed to assess suicide risk in addition to fraud. The team later narrowed the scope to suicide risk only (D2, D3). The project title stays the same. | Proposal ([VRT-24]), safety rules ([VRT-25]), taxonomy ([VRT-26]), requirements ([VRT-27]) | Open |
| SV-5 | Repository content | The team does not need to change the repository for pre-defense 1 because of the new direction. The changes will come as the functionality is extended. | The pre-defense 1 materials stay as submitted and describe the original audio-based, fraud-focused design. Later changes are made on `main`. | Tag [`prob-period-1`](https://github.com/NikAlexan/veritalk/tree/prob-period-1) | Closed |
| SV-6 | Final submission | The final submission will require the thesis text in the university template, the supervisor's review, an external reviewer's review and an anti-plagiarism certificate. | The team adds these documents to the plan for the final pre-defense in May 2027. | Management plan ([VRT-33]) | Open |

## IV. Scope Decisions after Pre-defense 1

| # | Decision | Origin | Consequence | Supervisor's position |
| --- | --- | --- | --- | --- |
| D1 | Speech recognition is dropped. The application does not record, upload or process audio. | SV-3 | Whisper, word error rate, streaming audio and temporary audio storage leave the design. | Agreed on Oct. 24, 2026 that audio leaves the core scope |
| D2 | Fraud detection is dropped. | Team decision | Fraud indicators, the fraud corpus and the fraud baseline leave the design. The October interviews become material from the earlier scope ([VRT-35]). | **Confirmation not recorded.** SV-4 asked for suicide risk in addition to fraud, so this decision goes further than the comment. |
| D3 | The application assesses suicide risk only, from dialogue text the user chose to submit. | SV-4 and D2 | A new taxonomy based on C-SSRS ([VRT-26]), safety rules and crisis contacts ([VRT-25]), and a new data plan ([VRT-31]). | Suicide risk was proposed by the supervisor. Confirmation that it is the only risk type is not recorded. |

When the supervisor answers on D2 and D3, the date and the answer are added to this table.

Until the tasks above are merged, the other documents in this repository still describe the earlier scope. Where they differ from this section, this section applies.

## V. Application Screens (Answer to SV-1)

1. Consent
2. Sign-in
3. Home
4. Text input
5. Safe response, with crisis contacts, shown before the report at the high level
6. Report with highlighted evidence
7. Crisis contacts
8. History
9. Share with a relative
10. Relative's view
11. Settings

[VRT-28] rebuilds the prototype for these screens. The current [prototype](../prototype/) shows the earlier scope.

## VI. Team Self-Review

The team checked its deliverables before the Oct. 24 discussion and sent these findings to the supervisor with the report.

| # | Deliverable | Finding | Decision | Addressed in | Status |
| --- | --- | --- | --- | --- | --- |
| T1 | [09-risks-and-management.md](09-risks-and-management.md) | The plan referred to the verification plan (08) and this document (10), which did not exist yet. | Add both documents. | [08-verification-plan.md](08-verification-plan.md) in [PR #16]; this document in VRT-23 | Closed when this document is merged |
| T2 | [06-requirements.md](06-requirements.md) | Numeric targets for WER, F1 and latency were provisional and had no measurement method. | [PR #16] defined metrics, conditions and the baseline. WER no longer applies (D1). F1 and latency targets stay provisional until the first measurements. | [PR #16]; update for the new scope in [VRT-32] | Open |
| T3 | [02-relevance-evidence.md](02-relevance-evidence.md) | Five of six interview participants are university students, so older users and family members are under-represented. | Run a second wave of interviews about suicide-risk concerns, with a new guide. | Interview guide in [VRT-35]; no task yet for the interviews | Open |
| T4 | YouTrack project VRT | All tasks carried the default priority Normal. | Set priorities on new tasks. The finished pre-defense 1 tasks keep the default. | Tasks [VRT-18](https://veritalk.youtrack.cloud/issue/VRT-18) to [VRT-41](https://veritalk.youtrack.cloud/issue/VRT-41) were created with priorities | Closed |
| T5 | Merged pull requests | Each merged pull request has an approval from another member, but most reviews contain no written comments. | Discuss with the supervisor at a weekly meeting. | No task yet | Open |

## VII. Open Items

| Item | Next step |
| --- | --- |
| D2, D3 | Record the supervisor's answer on the suicide-risk-only scope |
| SV-1, SV-3, SV-4 | Merge the linked tasks, then close each comment with a link to its pull request |
| SV-6 | Add the final submission documents to the management plan ([VRT-33]) |
| T2 | Update the verification plan ([VRT-32]) |
| T3 | Write the new interview guide ([VRT-35]) and create a task for the interviews |
| T5 | Discuss review comments with the supervisor and record the outcome |

[PR #16]: https://github.com/NikAlexan/veritalk/pull/16
[VRT-24]: https://veritalk.youtrack.cloud/issue/VRT-24
[VRT-25]: https://veritalk.youtrack.cloud/issue/VRT-25
[VRT-26]: https://veritalk.youtrack.cloud/issue/VRT-26
[VRT-27]: https://veritalk.youtrack.cloud/issue/VRT-27
[VRT-28]: https://veritalk.youtrack.cloud/issue/VRT-28
[VRT-29]: https://veritalk.youtrack.cloud/issue/VRT-29
[VRT-30]: https://veritalk.youtrack.cloud/issue/VRT-30
[VRT-31]: https://veritalk.youtrack.cloud/issue/VRT-31
[VRT-32]: https://veritalk.youtrack.cloud/issue/VRT-32
[VRT-33]: https://veritalk.youtrack.cloud/issue/VRT-33
[VRT-35]: https://veritalk.youtrack.cloud/issue/VRT-35
