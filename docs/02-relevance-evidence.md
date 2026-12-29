# Evidence of Relevance

**Project:** VeriTalk. Development of an Application for Assessing the Risk of Phone Conversations Using Artificial Intelligence
**Task:** VRT-35 Relevance evidence and second-wave interview guide (replaces VRT-3)
**Date:** Dec. 26, 2026
**Status:** Draft. The previous version, about fraud calls, is kept under the tag [`prob-period-1`](https://github.com/NikAlexan/veritalk/blob/prob-period-1/docs/02-relevance-evidence.md).

## I. Overview

This document shows why VeriTalk is needed: how large the problem is in Kazakhstan, why relatives and friends need support, and what is still unknown. The argument rests on statistics and published research. The interviews of October 2026 were held for the earlier scope and are used only where the scope does not matter.

**Labels**

- **Verified (source):** stated in a published source that is cited. The label means that the source says it, not that it holds for every person in Kazakhstan.
- **Verified (October interviews):** said by participants. The number of participants is given as n/6.
- **Assumption:** not confirmed by a source or an interview. The second wave or a test must check it.

## II. Scale of the Problem in Kazakhstan

| ID | Finding | Label |
| --- | --- | --- |
| E1 | 3,694 people died by suicide in 2023 and 3,408 in 2024; the rate fell from 18.6 to 17.2 per 100,000 [1] | Verified (source) |
| E2 | From 2012 to 2024, 46,546 suicides were registered, 79.9% of them among men [2]. In 2023–2024 the age-standardised rate was 29.9 per 100,000 for men and 7.4 for women [2] | Verified (source) |
| E3 | The rate has no steady downward trend: 14.9 in 2020, 18.7 in 2023, 17.0 in 2024 [2] | Verified (source) |
| E4 | 8,376 suicide attempts were registered in 2023–2024 [1] | Verified (source) |
| E5 | Among episodes in 2023–2024, the share that ended in death grew with age, from 26.4% at ages 15–24 to 67.7% at 75 and older [1] | Verified (source) |
| E6 | In the first quarter of 2026, 711 suicides were registered, 15 more than a year earlier [3] | Verified (source) |
| E7 | WHO estimates the age-standardised rate for 2023 at 18.2 per 100,000 in Kazakhstan and 10.3 in the world [4] | Verified (source) |

**How to read the numbers**

- E1 and E2 come from scientific papers based on official registration. They round and standardise differently, so the rates differ slightly (17.2 and 17.0 for 2024).
- The paper [2] gives an age-standardised rate of 19.2 for 2023, and WHO estimates 18.2 (E7). The values are close but were calculated by different methods.
- One quarter (E6) does not show a trend.
- A news report gives 3,188 suicides for January–November 2024 and 2,925 for the same months of 2025 [5]. It calls this a fall of 24.4%, but the counts give 8.2%. This document uses only the counts.

## III. Why Relatives and Friends Need Support

| ID | Finding | Label |
| --- | --- | --- |
| E8 | In a meta-analysis of 36 studies with 14,601 suicides, 44.5% of the people had communicated their intent (95% confidence interval 35.4 to 53.8). The studies differ strongly, and there is publication bias [6] | Verified (source) |
| E9 | Relatives, friends and colleagues of 14 people who died by suicide said that signs were often indirect and hard to interpret, that they may have overlooked warnings, and that acting felt risky even when they knew that something was wrong [7] | Verified (source) |
| E10 | Reviewed studies found no significant increase in suicidal thoughts after people were asked about them [8] | Verified (source) |
| E11 | Communication of intent does not predict suicide accurately enough [6] | Verified (source) |
| E12 | Adults in Kazakhstan meet the same difficulties as the participants in E9 | **Assumption.** The study was done in England and Wales, and the people who died were 18 to 34 years old |
| E13 | A tool that shows phrases in a conversation helps a worried person decide to act | **Assumption.** No source or test confirms it |

E8 and E9 together give the main argument: signs are often present, and the people closest to them often cannot read them. E11 sets the limit: VeriTalk may point to signs and to help, but it must not predict. E10 supports the advice to ask directly, which the safe-response screen gives (SR-6).

## IV. Gap in Tools and Data

| ID | Finding | Label |
| --- | --- | --- |
| E14 | The multilingual models of Zevallos et al. were evaluated in six languages; Russian and Kazakh were not among them [9] | Verified (source) |
| E15 | In 2023 the authors of a Kazakhstan study reported that no database for this task existed in Kazakh [10] | Verified (source), as of 2023 |
| E16 | None of the five tools reviewed by the team analyses a single dialogue in Russian or Kazakh submitted by an adult | Verified (source): [04-existing-systems.md](04-existing-systems.md). It covers five tools, not the whole market |
| E17 | There is no published model for Kazakh or mixed Kazakh-Russian dialogues | **Assumption** until the literature review (VRT-34) checks it |

## V. Interviews of October 2026 (Earlier Scope)

**These interviews are earlier-scope material.** Six people (five students and one IT operator) were asked about fraud calls. Nobody was asked about suicide risk. The findings below do not depend on the type of risk. The numbering is unchanged.

| ID | Finding | Participants | Label |
| --- | --- | --- | --- |
| F5 | Apps are avoided or removed because of permissions, battery drain, contact-book access or false positives | S2, S3, S4 (3/6) | Verified (October interviews) |
| F7 | Users want to see the words or phrases behind a result | S1, S4, S6 (3/6) | Verified (October interviews) |
| F10 | An analysis of about 30 s is too slow. The reason given was a call in progress, so this matters less now | S5 (1/6) | Verified (October interviews) |
| F11 | Users expect deletion and anonymity; S3 cares less about privacy | S1, S5, S6 (3/6) | Verified (October interviews) |
| F12 | Kazakh and Russian are mixed in one conversation. The examples were calls from scammers | S2, S6 (2/6) | Verified (October interviews) |
| F13 | An important message must be simple and conspicuous | S3 (1/6) | Verified (October interviews) |
| F14 | A participant helps his parents during difficult calls | S1 (1/6) | Verified (October interviews) |
| F15 | Processing should be local on the phone, or the data deleted immediately | S1 (1/6) | Verified (October interviews) |

F1–F4, F6, F8 and F9 concern fraud, live analysis and recordings. They no longer support any claim of the project. All fifteen findings are in the [previous version](https://github.com/NikAlexan/veritalk/blob/prob-period-1/docs/02-relevance-evidence.md).

Whether F7 and F11 also hold for a conversation about suicide risk is an assumption (A2, A6 below).

## VI. Assumptions for the Second Wave

A1–A5 have the same numbers as in the [requirements](06-requirements.md).

| ID | Assumption | Label | Checked by |
| --- | --- | --- | --- |
| A1 | Relatives want to view reports shared by the user | Assumption | Guide, questions 11 and 12 |
| A2 | Users are willing to submit the text of a private conversation if the full text is not stored | Assumption | Guide, questions 8 and 9 |
| A3 | Processing on a project server is acceptable | Assumption; F15 points the other way | Guide, question 9 |
| A4 | Users can obtain the conversation as text | Assumption | Guide, question 7; usability test |
| A5 | Crisis contacts next to the result make users more likely to seek help | Assumption | Guide, question 10. An interview shows only what people say they would do |
| A6 | Phrases make the result more credible than a level alone | Assumption; F7 supports it for fraud | Guide, question 6 |
| E12 | Adults in Kazakhstan find signs hard to interpret and acting risky | Assumption | Guide, questions 1 to 4 |

The guide is in [evidence/01-interview-guide-wave2.md](evidence/01-interview-guide-wave2.md).

## VII. Limitations

1. Registered numbers can miss cases. They do not show how many people had thoughts of suicide.
2. The main study about relatives and friends (E9) is qualitative, from 2011 and from another country.
3. No potential user has been interviewed about the current scope yet. **The need for VeriTalk among users in Kazakhstan is therefore supported by the literature but not confirmed directly.**
4. The October participants were chosen by convenience, and none was an older adult.

## References

[1] G. Altynbekova, B. Iskakova, G. Sattarov, K. Altynbekov, A. Izdenov, and N. Yessimov, "Suicidal behavior in the Republic of Kazakhstan, 2023–2024: Trends in suicide deaths and attempts, regional and age-related differences, and factors associated with fatal outcomes," _Psychiatry International_, vol. 7, no. 3, art. 114, 2026, doi: 10.3390/psychiatryint7030114.

[2] A. Kossumov _et al._, "Suicide mortality in Kazakhstan from 2012 to 2024: Temporal trends, demographic inequalities, and regional variation," _Frontiers in Public Health_, vol. 14, art. 1972530, 2026, doi: 10.3389/fpubh.2026.1972530.

[3] "Количество самоубийств в Казахстане выросло на 2,2%" [The number of suicides in Kazakhstan rose by 2.2%], _Ranking.kz_, Apr. 30, 2026. Accessed: Dec. 26, 2026. [Online]. Available: <https://ranking.kz/reviews/socium/kolichestvo-samoubiystv-v-kazahstane-vyroslo-na-2-2.html> (in Russian)

[4] World Health Organization, "Age-standardized suicide rates (per 100 000 population)," _Global Health Observatory_, indicator MH_12, data for 2023. Accessed by the team: Dec. 23, 2026 (VRT-24). [Online]. Available: <https://ghoapi.azureedge.net/api/MH_12>

[5] O. Ushakova, "Число суицидов в Казахстане сократилось на четверть" [The number of suicides in Kazakhstan fell by a quarter], _Inbusiness.kz_, Jan. 6, 2026. Accessed: Dec. 26, 2026. [Online]. Available: <https://inbusiness.kz/ru/news/chislo-suicidov-v-kazahstane-sokratilos-na-chetvert> (in Russian)

[6] M. Pompili _et al._, "The communication of suicidal intentions: a meta-analysis," _Psychological Medicine_, vol. 46, no. 11, pp. 2239–2253, 2016, doi: 10.1017/S0033291716000696.

[7] C. Owens _et al._, "Recognising and responding to suicidal crisis within family and social networks: qualitative study," _BMJ_, vol. 343, d5801, 2011, doi: 10.1136/bmj.d5801.

[8] T. Dazzi, R. Gribble, S. Wessely, and N. T. Fear, "Does asking about suicide and related behaviours induce suicidal ideation? What is the evidence?" _Psychological Medicine_, vol. 44, no. 16, pp. 3361–3363, 2014, doi: 10.1017/S0033291714001299.

[9] R. J. Zevallos, A. M. Schoene, and J. E. Ortega, "The first multilingual model for the detection of suicide texts," in _Proc. 2nd Workshop on Scaling Up Multilingual & Multi-Cultural Evaluation (SumEval)_, 2025, pp. 1–11. [Online]. Available: <https://aclanthology.org/2025.sumeval-2.1/>

[10] A. T. Bekishev, K. E. Nursakitov, S. Zh. Rakhmetullina, S. K. Kumargazhanova, and A. M. Urkumbaeva, "Creation of a dictionary of keywords for a classifier of texts containing dangerous content in the cyberspace of Kazakhstan," _Bulletin of D. Serikbayev EKTU_, no. 3, pp. 78–85, 2023, doi: 10.51885/1561-4212_2023_3_78 (in Russian).
