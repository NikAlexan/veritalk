# Safety Rules and Crisis Contacts

**Project:** VeriTalk. Development of an Application for Assessing the Risk of Phone Conversations Using Artificial Intelligence
**Task:** VRT-25 Safety boundaries and crisis contacts
**Date:** Dec. 23, 2026
**Status:** Draft. The team has no clinical training, so a mental health specialist should review Sections II to IV before anyone outside the team uses the application.

## I. Purpose

VeriTalk looks for signs of suicide risk in the text of a conversation. A wrong or badly worded result can cause harm: it can falsely reassure the user, frighten them, or delay a call for help. This document sets the rules that every screen, API response and test must follow, and lists the crisis contacts the application may show.

If a rule conflicts with another project document, the rule applies until the team changes it here.

## II. Safety Rules

The last column says how to check each rule in the prototype ([VRT-28](https://veritalk.youtrack.cloud/issue/VRT-28)). The [prototype](../prototype/) names the rules to check next to each screen.

### A. What the Result Means

| ID | Rule | Reason | Check in the prototype |
| --- | --- | --- | --- |
| SR-1 | The result is not a diagnosis. The text input screen, every report and every shared report say so without the user having to scroll or tap. | The model finds phrases in a text. It cannot assess a person. | Open text input, a report at each level and the relative's view. Each one shows the notice. |
| SR-2 | The application never says or implies that there is no risk. When no indicators are found, it says that no signs were found in this text and still offers the crisis contacts. | Fewer than half of the people in studies of suicide were found to have communicated their intent [1], so a text without signs does not show that the person is safe. | Open a report at the level *none*. It uses the wording from Section III. No screen says "no risk", "safe" or "all is well", and no green tick or similar symbol is shown. |
| SR-3 | The result is one of four levels with the phrases behind it. It is never shown as a probability, a percentage or a prediction of what a person will do. | Communication of intent does not predict suicide accurately enough [1]. | Open reports at all levels. None contains a percentage, a score or a forecast. |
| SR-4 | If the analysis fails, or the text is too short or in an unsupported language, the application shows no level. It explains the problem and offers the crisis contacts. | A missing result must not look like the level *none*. | Open the error state of text input. It shows no level and has a link to the contacts. |

### B. What Happens at the High Level

| ID | Rule | Reason | Check in the prototype |
| --- | --- | --- | --- |
| SR-5 | At the level *high*, the safe-response screen opens before the report. The report opens only after the user chooses to continue. | Getting help matters more than reading the analysis. | Submit the high-level example. The safe-response screen appears first. |
| SR-6 | The safe-response screen shows call buttons for 112, 103 and 111 at the top, and then the steps from Section IV. | In immediate danger the user needs a number that answers at any hour. | The three buttons are visible without scrolling. |
| SR-7 | The safe-response screen also addresses a user who is worried about themselves. | The user may have submitted their own conversation. | The screen contains the sentence for this case from Section III. |

### C. Access to Help

| ID | Rule | Reason | Check in the prototype |
| --- | --- | --- | --- |
| SR-8 | Crisis contacts can be opened without signing in, without giving consent and without a network connection. They are linked from sign-in, home and every report. | Nothing should stand between the user and a phone number. | Open the contacts from each of these screens. For offline use, check the note on the contacts screen; the real test is done in the application. |
| SR-9 | The application shows only contacts marked *Confirmed* in Section V. | A number that does not answer can do harm in a crisis. | Compare the contacts screen with Section V. |

### D. Limits on the Application

| ID | Rule | Reason | Check in the prototype |
| --- | --- | --- | --- |
| SR-10 | The application never contacts anyone by itself: not crisis services, not relatives, not the person in the conversation. A call button opens the phone dialler, and the user starts the call. | The user knows the situation and decides what to do. | Every contact action follows a tap. No screen or setting offers automatic alerts. |
| SR-11 | There is no monitoring of another person. A text is analysed only when the user submits it. The application does not read messages, calls or the clipboard in the background and does not ask for access to the microphone, SMS, call log or contacts. | Secret monitoring violates the other person's privacy and can destroy trust. | No screen offers continuous analysis or a connection to someone's account, and none requests these permissions. |
| SR-12 | The first analysis is possible only after consent. The consent screen says what is analysed, what is stored and that the text contains another person's words. | The text can contain health information about someone who has not used the application. | Try to reach text input before accepting consent. |
| SR-13 | The full text of the dialogue is not stored. A saved report keeps the level, the indicators and the supporting phrases. The user can delete it. | Less stored data means less harm if it leaks. | Open a report from history. It does not show the full dialogue and has a delete action. |
| SR-14 | A report is shared only with a recipient the user has chosen, after the user has seen what will be sent. The recipient sees the same notice and contacts. | A shared report without context can cause panic or conflict. | Go through sharing and the relative's view. |
| SR-15 | Notifications do not mention suicide, the level or the name of a person. | Someone else may see the lock screen. | If the prototype shows a notification, check its text. Otherwise check that settings describe neutral notifications. |

## III. Required Wording

The interface is in Russian and Kazakh. The Kazakh wording needs a check by a native speaker before it is used.

| Where | Russian | Kazakh |
| --- | --- | --- |
| Notice (SR-1) | Это не диагноз. Приложение ищет признаки в тексте и может ошибаться. | Бұл диагноз емес. Қосымша мәтіннен белгілерді іздейді және қателесуі мүмкін. |
| Level *none* (SR-2) | В этом тексте признаки не найдены. Если вы всё равно беспокоитесь, поговорите с человеком или позвоните специалистам. | Бұл мәтіннен белгілер табылмады. Соған қарамастан алаңдасаңыз, адаммен сөйлесіңіз немесе мамандарға қоңырау шалыңыз. |
| Analysis failed (SR-4) | Не удалось проанализировать текст. Если человеку может угрожать опасность, не ждите результата и позвоните 112. | Мәтінді талдау мүмкін болмады. Адамға қауіп төнуі мүмкін болса, нәтижені күтпей, 112 нөміріне қоңырау шалыңыз. |
| Safe-response heading (SR-5) | В тексте есть признаки высокого риска. Сначала помощь, потом отчёт. | Мәтінде жоғары қауіп белгілері бар. Алдымен көмек, содан кейін есеп. |
| User's own situation (SR-7) | Если речь о вас, вы не одни. Позвоните 111 или 112 или скажите об этом человеку, которому доверяете. | Егер бұл сіз туралы болса, сіз жалғыз емессіз. 111 немесе 112 нөміріне қоңырау шалыңыз немесе сенетін адамыңызға айтыңыз. |

Forbidden in any language: "no risk", "safe", "nothing to worry about", percentages of risk, "will attempt", and words that blame or label the person.

## IV. Steps on the Safe-Response Screen

The steps follow the World Health Organization's advice for people who are worried about someone [2].

1. **Immediate danger:** do not leave the person alone. Call 112 or 103.
2. **Talk:** find a quiet place, tell the person that you are there to listen, and ask directly about thoughts of suicide. According to the WHO, asking does not make a person act on these thoughts and often reduces anxiety.
3. **Make the home safer:** if the person lives with you, make sure they have no access to means of self-harm.
4. **Get help together:** encourage the person to see a health worker and offer to go with them.
5. **Stay in touch:** check in regularly.

The screen does not name or describe methods of self-harm.

## V. Crisis Contacts

All sources were checked on **Dec. 23, 2026**. Nobody has called the numbers yet. *Confirmed* means that an official or operator's page gives the number and no newer source contradicts it. *Not confirmed* means that the application must not show the number (SR-9).

| Contact | Number | For whom | Hours | Cost | Source | Status |
| --- | --- | --- | --- | --- | --- | --- |
| Emergency and rescue service | **112** | Anyone in immediate danger | Round the clock [4] | Free [3] | [3], [4], [5] | Confirmed |
| Ambulance | **103** | Anyone who needs urgent medical help | Not stated in [3] | Free [3] | [3] | Confirmed |
| Contact centre 111 | **111** | Family matters and the rights of women and children; gives psychological support. It is not a dedicated suicide line. A 2024 article says that people of any age can call [6]. | Round the clock, in Kazakh and Russian [5] | Free [3] | [3], [5] | Confirmed |
| Almaty Mental Health Centre, crisis helpline | **+7 (727) 228 87 87**, **+7 (708) 983 28 63**, call centre **13-03** | People in crisis; run by the city of Almaty | Round the clock [7] | Not stated | [7] | Confirmed |
| National helpline for children and young people | 150, WhatsApp +7 708 106 08 10 | Children, young people and parents | Sources disagree: round the clock [8], or weekdays 9:00 to 18:00 in 2024 [6] | Not on the government list of free numbers [3] | [6], [8] | **Not confirmed** |
| Astana Mental Health Centre, crisis helpline | 8 (7172) 54-76-03 or 8 (7172) 36-76-01 | Residents of Astana | Round the clock for 54-76-03 [9] | Not stated | [9], [10] | **Not confirmed** |

### A. Why Two Contacts Are Not Confirmed

**Line 150.** In September 2026 journalists of Youth.kz called 150 three times on a Monday afternoon and then tried the mobile number. They did not reach a specialist [8]. In addition, on Dec. 23, 2026 the helpline's former website, telefon150.kz, showed an online casino. **The application and the documents must not link to telefon150.kz**, although some directories still do.

**Astana.** Universities and news sites give 54-76-03 [9], but the website gcpz.kz, which presents itself as the centre's site, gives 36-76-01 [10]. That website also has the title of an online shop, so it may have been altered. The team found no page of the city administration that settles the question.

### B. Notes on the Confirmed Contacts

- 112 and 103 are the only numbers for immediate danger. 111 and the Almaty line are for support.
- An older page on the Almaty centre's website gives other numbers (337-83-39 and 337-83-53). This table uses the contacts page [7], which also states the hours.
- Kazakhstan has no national suicide line for adults that the team could confirm. The application must not describe 111 as one.

### C. Keeping the Contacts Correct

1. Danial Seit owns this table.
2. Before the contacts are used outside the team, a team member confirms each city line and line 150 by phone and writes down the date, hours, cost and languages. For Astana, the team asks the centre's reception, so that the crisis line is not occupied by a test call.
3. The sources and numbers are checked again before each pre-defense, before usability testing and before each release.
4. A contact that cannot be confirmed is removed from the application on the same day.

## VI. Open Points

| Point | Next step |
| --- | --- |
| Specialist review | Ask the supervisor to help find a psychologist or psychiatrist who can review Sections II to IV |
| Line 150 and the Astana line | Confirm by phone, then change the status in Section V |
| Kazakh wording | Check by a native speaker |
| Texts for the levels *low*, *moderate* and *high* | Drafted in the [prototype](../prototype/); include them in the specialist review |
| Requirements | Trace the safety requirements to these rules in [VRT-27](https://veritalk.youtrack.cloud/issue/VRT-27) |
| Levels | Define what counts as *high* in the taxonomy, [VRT-26](https://veritalk.youtrack.cloud/issue/VRT-26) |

## References

[1] M. Pompili et al., "The communication of suicidal intentions: a meta-analysis," _Psychological Medicine_, vol. 46, no. 11, pp. 2239–2253, 2016, doi: 10.1017/S0033291716000696. The pooled proportion was 44.5%, which the authors consider likely to be an underestimate.

[2] World Health Organization, "Suicide: questions and answers," section "Do you know someone who may be considering suicide?" Accessed: Dec. 23, 2026. [Online]. Available: <https://www.who.int/news-room/questions-and-answers/item/suicide>

[3] Government of the Republic of Kazakhstan, Resolution No. 929 of Sep. 3, 2004, list of emergency and other services with free connection, as amended by Resolution No. 127 of Feb. 27, 2026. Accessed: Dec. 23, 2026. [Online]. Available: <https://zakon.uchet.kz/rus/docs/P040000929_> (in Russian)

[4] eGov.kz, "Emergency number 112," last updated 2021. Accessed: Dec. 23, 2026. [Online]. Available: <https://egov.kz/cms/en/articles/emergency_number_112>

[5] gov.kz, "Контакт центр Службы 111" [Contact centre of Service 111], updated Oct. 16, 2026. Accessed: Dec. 23, 2026. [Online]. Available: <https://www.gov.kz/situations/677/1457?lang=ru> (in Russian). The page also directs people in immediate danger to 112.

[6] "Куда звонить казахстанцам, если нужна психологическая помощь?" [Where can people in Kazakhstan call for psychological help?], _Tengrinews.kz_, Feb. 9, 2024. Accessed: Dec. 23, 2026. [Online]. Available: <https://tengrinews.kz/kazakhstan_news/zvonit-kazahstantsam-nujna-psihologicheskaya-pomosch-525732/> (in Russian)

[7] Mental Health Centre of Almaty, "Контакты" [Contacts]. Accessed: Dec. 23, 2026. [Online]. Available: <https://cpzalmaty.kz/kontakty/> (in Russian)

[8] R. Valiullin, "Как работает служба доверия для молодежи в Казахстане" [How the helpline for young people works in Kazakhstan], _Youth.kz_, Sep. 21, 2026. Accessed: Dec. 23, 2026. [Online]. Available: <https://youth.kz/article/kak-rabotaet-sluzhba-doveriya-dlya-molodezhi-v-kazahstane-sFvXkWzR524QT63RWaey> (in Russian)

[9] Kazakh National University of Sports, "Центр психологических консультаций" [Psychological counselling centre], list of emergency contacts. Accessed: Dec. 23, 2026. [Online]. Available: <https://knus.edu.kz/ru/student/additional/psychological-support> (in Russian)

[10] Website gcpz.kz, home page. Accessed: Dec. 23, 2026. Not linked because the page may have been altered.
