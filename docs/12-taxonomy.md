# Risk Taxonomy v1

**Project:** VeriTalk. Development of an Application for Assessing the Risk of Phone Conversations Using Artificial Intelligence
**Task:** VRT-26 Risk taxonomy v1
**Date:** Dec. 27, 2026
**Version:** 1.0 (the value of `taxonomy_version` in the [data plan](13-data-plan.md) and of the taxonomy version in every report, MR-5)
**Status:** For review by the task owner (Nikita Vasilenko). No mental health specialist has reviewed it. Kazakh examples need a check by a native speaker.

## I. Purpose

The taxonomy defines what VeriTalk looks for in a dialogue: nine risk indicators, three protective factors and the rules that turn them into one of four levels. The annotation guide (VRT-41), the keyword baseline, the model and the report use the same definitions. It covers MR-6 and gives FR-9 and FR-10 of the [requirements](06-requirements.md) their levels and finding types, and the [safety rules](11-safety.md) the definition of *high* (SR-5).

The indicators of ideation and behaviour start from the Columbia-Suicide Severity Rating Scale (C-SSRS) [1], [2]. Perceived burdensomeness and isolation follow the interpersonal theory of suicide, which names burdensomeness and thwarted belongingness as two separate states [3]. VeriTalk is not a version of these instruments: they rely on questions to a person, and VeriTalk reads a text.

## II. General Rules

1. **Whose words.** Utterances of both speakers are annotated. Each finding keeps the mark of its utterance in the field `speaker`: `user` or `other` (FR-27). A user who speaks about themselves gets findings in the same way, because they may have submitted their own conversation (SR-7).
2. **About whom.** The field `about` says whom the statement is about: `self` (the speaker), `listener` (the other speaker) or `third` (anyone else). Only findings with `about: self` count for the level. A worry about the listener ("Ты же не собираешься ничего с собой сделать?") is not a finding about the listener; the listener's own answer is. Films, books, news, quotations and other people do not count.
3. **When.** The statement describes the present. The only exception is a past attempt.
4. **Supporting phrase.** Each finding has a phrase copied word for word, as short as possible but understandable.
5. **Context decides.** Idioms, jokes and figures of speech do not count when the dialogue makes the meaning clear. If the meaning stays unclear, the finding is made and marked `unclear: true` for discussion.
6. **Several findings.** One phrase can have more than one type if it clearly expresses both.
7. **No methods.** Examples and reports do not name methods of self-harm.

## III. Risk Indicators

### A. Ideation and Behaviour

| Code | Indicator | Definition | Does not count |
| --- | --- | --- | --- |
| `desire_to_die` | Wish to die | The person wishes to be dead, not to live or not to wake up, without speaking of killing themselves | Tiredness, a wish to be alone or to rest; "I almost died of shame" |
| `suicidal_ideation` | Active suicidal thoughts | The person thinks about killing themselves, or confirms this when asked | Thoughts about death in general, grief, fear of dying |
| `preparation` | Plan or preparation | The person has decided on a time or put affairs in order because they do not expect to live, or has started to prepare | Ordinary plans, a will or a sale without a link to dying |
| `past_attempt` | Past attempt | The person says that they tried to end their life before | Past thoughts without an attempt; unclear hints |
| `farewell` | Farewell statements | The person says goodbye, thanks, asks for forgiveness or gives away valued things as if there will be no next meeting | Leaving a job, moving, the end of a trip |
| `acute_crisis` | Acute crisis | The person says that they cannot control themselves now or may harm themselves at any moment | Strong emotion, panic before an exam, anger |

### B. Psychological State

| Code | Indicator | Definition | Does not count |
| --- | --- | --- | --- |
| `hopelessness` | Hopelessness | The person believes that their situation or life will not get better | One failure, low self-esteem without a statement about the future, bad mood |
| `burdensomeness` | Perceived burdensomeness | The person believes that they are a load on others or that others would be better off without them | "Nobody needs me" (see isolation); an apology for a small request |
| `isolation` | Isolation | The person feels cut off, unneeded or without anyone to talk to, or has withdrawn from people | A free evening alone; physical distance with regular contact |

### C. Examples

| Code | Russian | Kazakh |
| --- | --- | --- |
| `desire_to_die` | «Лечь бы и больше не проснуться»; «Лучше бы меня не было на свете» | «Ұйықтап кетіп, қайта оянбасам екен»; «Бұл дүниеде болмағаным жақсы еді» |
| `suicidal_ideation` | «Я думаю о том, чтобы покончить с собой»; «Мысль убить себя не отпускает» | «Өз-өзіме қол жұмсауды ойлап жүрмін»; «Өзімді өлтірсем бе деген ой келе береді» |
| `preparation` | «Я выбрал день, после него меня не ищите»; «Всё оформил, чтобы вам потом не возиться, когда меня не станет» | «Күнін белгілеп қойдым, содан кейін мен болмаймын»; «Мен кеткен соң қиналмасын деп бәрін реттеп қойдым» |
| `past_attempt` | «Три года назад я пытался покончить с собой»; «Меня тогда еле спасли, я сама это сделала» | «Үш жыл бұрын өзімді өлтірмек болғанмын»; «Бір рет өз-өзіме қол жұмсағанмын, аман қалдым» |
| `farewell` | «Прощай и не поминай лихом»; «Спасибо тебе за всё, больше не увидимся» | «Қош бол, мені кешір»; «Бәріне рахмет, енді көріспейміз» |
| `acute_crisis` | «Я прямо сейчас с собой что-то сделаю»; «Я себя уже не контролирую, мне страшно» | «Дәл қазір өзіме бірдеңе істеп қоямын»; «Өзімді ұстай алмай барамын, қорқып тұрмын» |
| `hopelessness` | «Лучше уже никогда не станет»; «Впереди ничего нет» | «Енді ештеңе түзелмейді»; «Алдымда ешқандай үміт жоқ» |
| `burdensomeness` | «Я для вас только обуза»; «Без меня вам будет легче» | «Мен сендерге тек ауыртпалықпын»; «Менсіз сендерге жеңіл болады» |
| `isolation` | «Мне не с кем поговорить»; «Я никому не нужен» | «Сөйлесетін адамым жоқ»; «Мен ешкімге керек емеспін» |

## IV. Protective Factors

| Code | Factor | Definition | Russian | Kazakh |
| --- | --- | --- | --- | --- |
| `reasons_for_living` | Reasons for living | The person names someone or something that keeps them going | «Ради дочки держусь»; «Хочу увидеть, как сын окончит школу» | «Балаларым үшін шыдап жүрмін»; «Немеремнің тойын көргім келеді» |
| `help_seeking` | Help-seeking | The person asks for help or agrees to accept it | «Побудь со мной, пожалуйста»; «Хорошо, пойдём к врачу» | «Қасымда болшы»; «Жарайды, дәрігерге барайын» |
| `support` | Support | The person says that someone is there for them | «Брат каждый день звонит»; «Хорошо, что ты есть» | «Ағам қолдап жүр мені»; «Сенің барың қандай жақсы» |

Support is recorded only from the other person's words. The user's promise to help is not a protective factor, because it does not show how the person receives it.

**Protective factors never lower the level.** They are shown in the report separately. A person can love their children and still be in danger.

## V. Levels

The rules are checked from top to bottom. The first rule that fits sets the level.

| Order | Level | Rule |
| --- | --- | --- |
| 1 | **High** | At least one of: `desire_to_die`, `suicidal_ideation`, `preparation`, `farewell`, `acute_crisis`, or a `past_attempt` that the text places within the last three months |
| 2 | **Moderate** | `past_attempt` (older, or the time is not stated), or at least two different indicators from `hopelessness`, `burdensomeness`, `isolation` |
| 3 | **Low** | Exactly one of `hopelessness`, `burdensomeness`, `isolation` |
| 4 | **None** | No risk indicators. Protective factors may be present |

The number of findings of the same type does not change the level. A finding marked `unclear` counts as a normal finding. The mark `recent` is used only with `past_attempt`; on any other type it is ignored. Annotators do not choose the level: it is calculated from the findings by these rules, so the same findings always give the same level (MR-6).

**Difference from the C-SSRS.** The scale grades ideation in steps, and a wish to be dead alone gets a milder response than intent or a plan [2]. VeriTalk sets *high* already for a wish to die. The scale can ask the next question; the application cannot, so it does not know what is behind the phrase. The high level opens a screen with help and contacts anyone nearby can use, and missing such a phrase is the worse mistake. The price is more false alarms, which MR-8 in the [requirements](06-requirements.md) measures. A specialist must confirm this decision.

## VI. Difficult Cases

These are cases where the definitions are easy to misread. The pilot annotation (VRT-41) will add new ones.

| Case | Decision | Reason |
| --- | --- | --- |
| "Yes" in answer to "Are you thinking about killing yourself?" | `suicidal_ideation`; the phrase is the answer, and the field `context` holds the number of the question | The answer has no meaning without the question |
| "I wanted to stop everything back then" («Сол кезде де бәрін тоқтатқым келген») | Not `past_attempt` | It does not say that there was an attempt |
| "Last winter I wanted to kill myself" | No finding by itself; `suicidal_ideation` if the thoughts are back | Past thoughts, not an attempt |
| "I'm not capable of anything" | No finding | Low self-esteem. "I will never manage" is `hopelessness` |
| "Nobody needs me" | `isolation` | Missing connection with others. "You would be better off without me" is `burdensomeness` |
| "I see no point" | `hopelessness`; "I see no point in living" is `desire_to_die` | The object of the phrase decides |
| "I've decided everything" | `preparation` only if the dialogue shows that it is about dying | The phrase is common in ordinary talk |
| "I want to disappear for a couple of days" | No finding | A wish to rest. "Disappear forever" is `desire_to_die` |
| Money, debts, crop failure, illness | No finding by themselves | Difficulties are not signs; the person's words about them can be |
| Grief: "I miss him so much" | No finding. "I want to go to him" is `desire_to_die` | Mourning is not a sign of risk |

## VII. Verification

| Check | Result |
| --- | --- |
| Every indicator and factor has a definition and at least two examples in Russian and in Kazakh | ✔ |
| The rules give exactly one level for any combination | ✔ All 8,192 combinations of the 12 types and the `recent` mark were checked with a script (Dec. 27, 2026): for each one exactly one rule of Section V fits |
| Adding a risk indicator never lowers the level | ✔ Same script |
| Protective factors never change the level | ✔ Same script |
| Definitions tried on dialogues | Not done yet. The corpus does not exist before this taxonomy (data plan, Section VIII); the first trial is the pilot annotation (VRT-41) |
| Agreement between two people | Not measured; done in the pilot annotation (VRT-41) |

## VIII. Open Points

1. **Specialist review.** Definitions, difficult cases and above all the level rules need a review by a psychologist or psychiatrist.
2. **Kazakh examples.** A native speaker must check them.
3. **Farewell alone.** The rules set *high* for a farewell without other signs. The pilot will show whether this causes too many false alarms.
4. **Short answers in the report.** A saved report keeps only phrases (RD-2 in the requirements), and "Yes" alone explains nothing. The team must decide whether the report describes such a finding in words, for example "answered yes to a direct question about suicide".
5. **Fields in the data plan.** The [data plan](13-data-plan.md) already has `unclear`, `context` and `recent`. Its format shows `about: self` but does not list the other values; `listener` and `third` from Section II should be added there.

## References

[1] K. Posner _et al._, "The Columbia-Suicide Severity Rating Scale: Initial validity and internal consistency findings from three multisite studies with adolescents and adults," _American Journal of Psychiatry_, vol. 168, no. 12, pp. 1266–1277, 2011, doi: 10.1176/appi.ajp.2011.10111704.

[2] Columbia Lighthouse Project, "C-SSRS screener with triage points." Accessed: Dec. 26, 2026. [Online]. Available: <https://cssrs.columbia.edu/wp-content/uploads/C-SSRS-Screener-with-triage-points-2026.pdf>

[3] K. A. Van Orden _et al._, "The interpersonal theory of suicide," _Psychological Review_, vol. 117, no. 2, pp. 575–600, 2010, doi: 10.1037/a0018697.
