# Project Proposal

**Version:** 2, Dec. 23, 2026 (task VRT-24). Replaces the version of Oct. 18, 2026, which is kept under the tag [`prob-period-1`](https://github.com/NikAlexan/veritalk/blob/prob-period-1/docs/01-proposal.md).

## I. Project Title

**Development of an Application for Assessing the Risk of Phone Conversations Using Artificial Intelligence**

Working name: **VeriTalk**

The title is unchanged. "Risk" means suicide risk, and a conversation is analysed as text.

## II. Project Team and Supervision

The project is carried out by students of group SE-2410, Astana IT University. Table I shows who is responsible for each technical area.

**TABLE I. Team Members and Responsibilities**

| Member | Area | Responsibilities |
| --- | --- | --- |
| Nikita Vasilenko (Василенко Никита Александрович) | Backend | Server API, database, integration of the risk model, deployment |
| Danial Seit (Сеит Даниал Қайратұлы) | Frontend, project management | Mobile client, user experience design and prototyping, user interviews and usability testing; project management |
| Abilkaiyr Ozbekbay (Өзбекбай Әбілқайыр Мұхамедұлы) | Machine learning | Dataset collection and annotation, keyword baseline, risk model development and evaluation |

**Supervisor:** Azamat Serek, PhD, Associate Professor, School of Software Engineering, Astana IT University.

## III. Background and Problem Statement

### A. Context

Suicide is a serious public health problem in Kazakhstan. The World Health Organization estimates the country's age-standardised suicide rate for 2023 at 18.2 per 100,000 people (uncertainty interval 14.7 to 22.3), against a global rate of 10.3 [1]. For men in Kazakhstan the estimate is 33.7 [1].

National records show thousands of deaths every year. The Committee on Legal Statistics of the Prosecutor General's Office registered 3,476 suicides in January to November 2023, 3,188 in the same months of 2024 and 2,925 in 2025 [2]. The decline may not last: 711 suicides were recorded in the first quarter of 2026, 15 more than a year earlier, and 52 of the people who died were minors [3]. National rates are lower than the WHO estimates, so this proposal does not compare the two series with each other.

### B. Why Relatives and Friends Need Support

Many people express suicidal intent before they die. A meta-analysis of 36 studies covering 14,601 suicides found that 44.5% of the people had communicated their intent (95% confidence interval 35.4 to 53.8). The authors consider this figure likely to be an underestimate [4].

The people who receive these messages often cannot interpret them. In interviews with 31 relatives, friends and colleagues of 14 people who died by suicide, informants said that signs of distress were often oblique and hard to interpret, that they may have disregarded warning signals, and that taking action felt personally risky even when they knew something was seriously wrong [5].

The same evidence limits what an application may claim. Communication of intent alone does not predict suicide accurately enough [4]. VeriTalk therefore points out signs in a text and directs the user to help. It does not predict what a person will do.

### C. Existing Research and the Gap

Clinicians have structured instruments for this task. The Columbia-Suicide Severity Rating Scale (C-SSRS) separates suicidal ideation from suicidal behaviour and grades their severity [6]. It is an assessment instrument, not a tool for reading a conversation that has already taken place.

Automatic detection of suicide risk in text is an active research area, but its language coverage is uneven:

- **Multilingual models.** Zevallos et al. evaluated mBERT, XLM-R and mT5 on suicide-related texts in Spanish, English, German, Catalan, Portuguese and Italian [7]. Only the Spanish texts were original; the rest were machine-translated from them. Neither Russian nor Kazakh was included.
- **Russian.** An open dataset of presuicidal signals from Russian Twitter was published in 2022 [8], and a larger dataset of social media texts was described in 2026 [9]. Both contain posts by single authors, not dialogues.
- **Kazakh.** Bekishev et al. reported in 2023 that no database for this task existed in Kazakh. They built an experimental corpus and a keyword list from suicide notes and texts of suicide-related groups [10].

The team has found no published model that detects suicide risk in Kazakh or mixed Kazakh-Russian dialogues. The literature review will test this claim.

### D. Problem Statement

Adults in Kazakhstan who are worried about a relative or friend have no accessible tool that examines the text of a conversation in Russian or Kazakh, shows which phrases may indicate suicide risk, and directs them to crisis help.

### E. Working Assumptions

The following assumptions have not been verified. The second wave of interviews and the usability test will examine them.

1. Users are willing to submit the text of a private conversation if the full text is not stored.
2. An assessment that shows the phrases behind it is more credible and useful than a risk label alone.
3. Users can obtain the conversation as text by pasting it, sharing it from another application or typing it from memory.
4. Seeing crisis contacts together with the assessment makes users more likely to seek help.

## IV. Target Users

The primary users are adults in Kazakhstan who are worried about a relative or friend and have a conversation with that person in Russian, Kazakh or a mixture of both.

The secondary users are relatives with whom the primary user chooses to share a report.

The application is not intended for clinical assessment or for organisations that want to screen people.

## V. Aim

The aim of the project is to develop a mobile application with a server-side artificial intelligence component that finds signs of suicide risk in the text of a conversation, shows the evidence and guides the user to crisis help.

## VI. Objectives

Table II lists the objectives. Each one is done only when every part of its completion criterion is met. The verification plan will define the measurement conditions.

**TABLE II. Project Objectives and Completion Criteria**

| # | Objective | Completion criterion |
| --- | --- | --- |
| O1 | Build an annotated corpus of dialogues in Russian and Kazakh and a documented taxonomy of risk indicators | The corpus contains at least 300 dialogues, at least 100 of them in Kazakh or mixed Kazakh-Russian; every dialogue is annotated according to the documented taxonomy; the test set is frozen and contains no synthetic dialogues |
| O2 | Implement a keyword baseline | The baseline runs on the frozen test set, and its F1 score and its recall on the high risk level are reported separately for Russian and Kazakh |
| O3 | Develop a risk model based on XLM-RoBERTa that finds indicators and supporting phrases, with rules that set one of four risk levels | On the frozen test set the model achieves a higher F1 score than the baseline for Russian and for Kazakh; recall on the high risk level is reported for each language |
| O4 | Implement a server API | Sign-in, consent, analysis, reports, deletion, sharing and crisis contacts work according to the OpenAPI contract and pass automated tests |
| O5 | Develop a mobile application | A user can give consent, submit a text, view the report, open crisis contacts, delete a report and share a report on two physical Android devices |
| O6 | Evaluate the system | An evaluation report compares the model with the baseline and includes a manual check of 20 reports and a usability test with at least five participants |

## VII. Expected Outcomes

1. A working prototype: a mobile application and a server that analyse the text of a dialogue.
2. An annotated corpus of Russian, Kazakh and mixed dialogues, and a taxonomy of nine risk indicators and three protective factors.
3. A trained risk model and a keyword baseline for comparison.
4. An evaluation report covering classification quality for each language, report quality and usability.
5. Technical documentation: requirements, safety rules, architecture, diagrams, API contract and user guide.

## VIII. Scope

### A. Inclusions

**Input.** The user pastes or types the text of a dialogue, or shares it from another application, and marks who is speaking. Russian, Kazakh and mixed text are supported.

**Assessment.** The model looks for nine risk indicators: wish to die, active suicidal thoughts, plan or preparation, past attempt, hopelessness, perceived burdensomeness, isolation, farewell statements and acute crisis. It also looks for three protective factors: reasons for living, help-seeking and support. The C-SSRS [6] is the starting point for the indicators of ideation and behaviour. Rules combine the findings into one of four levels: none, low, moderate or high.

**Result.** The report shows the level, the indicators found and the phrases that support them. At the high level, a safe-response screen with crisis contacts opens before the report. Every report states that it is not a diagnosis. When no indicators are found, the application says that no signs were found in this text. It never says that there is no risk.

**Privacy.** Analysis starts only after the user gives consent and submits a text. The full text of the dialogue is not stored. A saved report contains the level, the indicators and the supporting phrases, and the user can delete it.

**Sharing.** The user can share a report with a relative.

### B. Exclusions

1. **Audio.** The application does not record, upload or transcribe calls. The supervisor pointed out that Android and iOS do not allow real-time call recording and that recording calls is considered illegal.
2. **Diagnosis.** The result does not replace an assessment by a specialist.
3. **Automatic contact.** The application never calls or writes to crisis services, relatives or the person in the conversation. The user decides what to do.
4. **Monitoring of another person.** There is no background analysis, no access to another person's device or accounts, and no continuous tracking.
5. **Other types of risk.** Only suicide risk is assessed.
6. **Languages other than Russian and Kazakh.**

Analysis of text while the user is typing is optional and will be considered only if the main scope is finished on time.

## IX. Engineering Complexity

1. **Little data in a sensitive area.** The team has found no annotated corpus of Kazakh or mixed dialogues for this task. The team must build one from staged and synthetic dialogues, measure agreement between annotators and keep synthetic data out of the test set.
2. **Two languages in one conversation.** Kazakh has far fewer resources for this task than Russian, and a dialogue can switch between them. Quality must be measured for each language, because an average can hide poor results in Kazakh.
3. **Unequal cost of errors.** A missed high-risk dialogue may cost more than a false alarm, while frequent false alarms cause distress and reduce trust. The model, the level rules and the evaluation must account for both.
4. **Dialogue context.** The same phrase can be a joke, a quotation or a statement about someone else. The system must take into account who is speaking and what was said before.
5. **Explainability.** Every level must be traceable to indicators and phrases that the user can check.
6. **Safety by design.** Safety rules affect the order of screens, the wording and the behaviour of the system when analysis fails.
7. **Privacy.** The text contains health-related information about a person who has not used the application. This limits what may be stored, logged and shared.
8. **Distributed system.** The mobile client, server API, model and database must be integrated, deployed and tested together.

## References

[1] World Health Organization, "Age-standardized suicide rates (per 100 000 population)," _Global Health Observatory_, indicator MH_12, data for Kazakhstan and the world, 2023. Accessed: Dec. 23, 2026. [Online]. Available: <https://ghoapi.azureedge.net/api/MH_12>

[2] O. Ushakova, "Число суицидов в Казахстане сократилось на четверть" [The number of suicides in Kazakhstan fell by a quarter], _Inbusiness.kz_, Jan. 6, 2026. Accessed: Dec. 23, 2026. [Online]. Available: <https://inbusiness.kz/ru/news/chislo-suicidov-v-kazahstane-sokratilos-na-chetvert> (in Russian). Only the case counts are cited; the percentage in the headline does not match them.

[3] A. Nosko, "Suicides in Kazakhstan rise again after two years of decline," _Orda.kz_, Apr. 30, 2026. Accessed: Dec. 23, 2026. [Online]. Available: <https://en.orda.kz/suicides-in-kazakhstan-rise-again-after-two-years-of-decline-10273/>

[4] M. Pompili et al., "The communication of suicidal intentions: a meta-analysis," _Psychological Medicine_, vol. 46, no. 11, pp. 2239–2253, 2016, doi: 10.1017/S0033291716000696.

[5] C. Owens et al., "Recognising and responding to suicidal crisis within family and social networks: qualitative study," _BMJ_, vol. 343, d5801, 2011, doi: 10.1136/bmj.d5801.

[6] K. Posner et al., "The Columbia-Suicide Severity Rating Scale: initial validity and internal consistency findings from three multisite studies with adolescents and adults," _American Journal of Psychiatry_, vol. 168, no. 12, pp. 1266–1277, 2011, doi: 10.1176/appi.ajp.2011.10111704.

[7] R. J. Zevallos, A. M. Schoene, and J. E. Ortega, "The first multilingual model for the detection of suicide texts," in _Proc. 2nd Workshop on Scaling Up Multilingual & Multi-Cultural Evaluation (SumEval)_, 2025, pp. 1–11. [Online]. Available: <https://aclanthology.org/2025.sumeval-2.1/>

[8] I. Buyanov, "Dataset for presuicidal signal detection," _Mendeley Data_, version 1, 2022, doi: 10.17632/86v3z38dc7.1.

[9] I. Buyanov, D. Yaskova, D. Serenko, D. Shkereda, A. Yaskov, and I. Sochenkov, "The methodology of constructing the large-scale dataset for detecting presuicidal and anti-suicidal signals in social media texts in Russian," 2026, _arXiv:2608.00497_.

[10] A. T. Bekishev, K. E. Nursakitov, S. Zh. Rakhmetullina, S. K. Kumargazhanova, and A. M. Urkumbaeva, "Creation of a dictionary of keywords for a classifier of texts containing dangerous content in the cyberspace of Kazakhstan," _Bulletin of D. Serikbayev EKTU_, no. 3, pp. 78–85, 2023, doi: 10.51885/1561-4212_2023_3_78 (in Russian).
