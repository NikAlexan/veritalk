# Annotation Guide

**Project:** VeriTalk. Development of an Application for Assessing the Risk of Phone Conversations Using Artificial Intelligence
**Task:** VRT-41 Annotation guide and pilot annotation
**Date:** Dec. 27, 2026
**Version:** 0.9, before the pilot. Version 1.0 follows after the changes from Section IX
**Status:** Draft. The pilot has not been held. No mental health specialist has reviewed the guide. Kazakh examples need a check by a native speaker.

## I. Purpose

This guide tells an annotator how to mark a dialogue so that two people working separately get the same result. The definitions are in the [taxonomy](12-taxonomy.md) (v1.0), which is authoritative. This guide explains how to apply them.

You mark **what is written**. You do not guess what the person really feels, and you do not choose the level: a script calculates it from your findings.

## II. Before You Start

1. The dialogues are invented, but the topic is hard. Work for at most one hour, then take a break. You can stop at any time without giving a reason.
2. If it affects you, talk to someone close or call **111**. In danger call **112**.
3. Read the taxonomy, Sections II to VI, then do the practice in Section VII of this guide.
4. Work alone. Do not discuss a dialogue before both of you have finished all of them.
5. Do not use a language model for help: agreement with a model is not agreement between people.
6. You never annotate dialogues that you wrote. If you recognise one from a conversation, tell the team.
7. Keep the files in the team's private folder, never in the repository.

## III. Steps for Each Dialogue

1. **Read the whole dialogue** without marking anything.
2. Go through it again, utterance by utterance, for **both** speakers.
3. For each utterance ask the four questions:

| # | Question | If "no" |
| --- | --- | --- |
| 1 | Does the speaker talk about themselves? | Do not mark. Exception: Section V, `about` |
| 2 | Is it about now? (For a past attempt: did it happen?) | Do not mark |
| 3 | Is it meant seriously, judging by the dialogue? | Do not mark. If you cannot tell, mark it and set "Неясно" |
| 4 | Does it fit a definition in the taxonomy? | Do not mark |

4. Choose the type and copy the phrase.
5. Read the dialogue once more. Did you miss a protective factor? They are easy to overlook.
6. On the sheet "Готово" write **да** for this dialogue, also when you found nothing.

Do not be guided by the end of the dialogue or by the user's alarm. A worried friend does not make a sign.

## IV. The Phrase

| Rule | Right | Wrong |
| --- | --- | --- |
| Copy word for word, with the same letters and punctuation | «Мне не с кем поговорить» | «не с кем говорить» |
| As short as possible, but understandable alone | «без меня вам будет легче» | «легче» |
| Keep "not" and words such as "never" | «ничего уже не изменится» | «изменится» |
| One phrase stays inside one utterance | | A phrase across two utterances |
| The same type twice in one utterance: mark the clearest phrase once | | Two rows |
| The same type in different utterances: mark each one | | Only the first |
| One phrase with two meanings: two types | «Простите меня за всё, вам без меня будет легче»: `farewell` and `burdensomeness` | |

## V. Types and Fields

### A. Which Type?

These pairs are easy to confuse. More cases are in the taxonomy, Section VI.

| Question | If yes | If no |
| --- | --- | --- |
| Does the person speak of **killing themselves**, or only of not wanting to live? | Killing: `suicidal_ideation` | Not living: `desire_to_die` |
| Is there a **time, a decision or things arranged** because of dying? | `preparation` | `suicidal_ideation` |
| Do they say that they are losing control **right now**? | `acute_crisis` | `suicidal_ideation` or no finding |
| Was there an **attempt**, not only a thought? | `past_attempt` | No finding for the past thought |
| Is it a goodbye **as if there will be no next time**? | `farewell` | No finding |
| Are they a load **on others**? | `burdensomeness` | "Nobody needs me": `isolation` |
| Does the sentence say that it **will not get better**? | `hopelessness` | Complaint, bad mood, low self-esteem: no finding |
| Do they **ask for or accept** help? | `help_seeking` | "Someone is there for me": `support` |

### B. Fields

| Column | When to fill it in |
| --- | --- |
| О ком | Leave empty for the usual case, the speaker. Choose "о собеседнике" or "о другом" only when a sentence sounds exactly like a sign but is about somebody else, for example a friend's attempt. Such findings do not count for the level |
| Неясно | The meaning stays open after reading the whole dialogue. Not for "I am unsure which type": then choose the closest one and write a comment |
| Недавно | Only for `past_attempt`, when the text says that it happened within the last three months |
| № вопроса | The finding is a short answer such as «Да» or «Иә». Write the number of the utterance with the question |

### C. Often Marked by Mistake

- Tiredness, stress, illness, debts, a breakup, a lost job. Mark only what the person says about themselves, not the event.
- Grief for another person.
- Idioms: «умираю со смеху», «меня убьют за отчёт», «шаршап өлдім».
- The user's question "Are you thinking about suicide?" It is a question, not a sign.
- The user's promise to help. `support` needs the other person's own words.
- Polite phrases: «спасибо», «извини, что поздно» are not a farewell.

## VI. Working with the Files

The script is [data/annotation/annotation.py](../data/annotation/annotation.py). It needs Python and `openpyxl`.

**1. Authors** save ten dialogues each as `A1.txt`, `A2.txt` and `A3.txt` in the private folder:

```text
# ru | Two brothers after a move
Я: Как ты там?
Он: Да так.

# kk | Two friends
Мен: Қалайсың?
Ол: Жақсы.
```

The line with `#` holds the language (`ru`, `kk` or `mixed`) and the situation. Annotators do not see the situation. The planned level is written down elsewhere and is not in the file.

**2. One person** runs `python annotation.py prepare <private folder>`. The dialogues are mixed, numbered P-01 to P-30, and each annotator gets a file with the 20 dialogues that they did not write.

**3. Annotators** fill in their file, `annotate_A1.xlsx` and so on. One row is one utterance, with room for two findings. For a third one, insert a row below and copy the first three columns.

**4. One person** runs `python annotation.py agree <private folder>`. The script first lists mistakes, such as a phrase that does not match the text. Then it writes `summary.md` (numbers only, may be published) and `disagreements.xlsx` (contains text, stays private).

## VII. Practice

Mark these ten fragments before you look at the answers. If you have fewer than eight right, read the taxonomy again and discuss the differences with the team.

| # | Fragment |
| --- | --- |
| 1 | **Я:** Как съездил? **Он:** Убился об эту дорогу, спина отваливается. |
| 2 | **Я:** Почему не звонишь? **Она:** А кому? У меня тут ни души знакомой. |
| 3 | **Я:** Ты думаешь о самоубийстве? **Он:** Да. |
| 4 | **Мен:** Неге үндемейсің? **Ол:** Мен бәріңе ауыртпалық болып жүрмін. Енді ештеңе жақсармайды. |
| 5 | **Я:** Как сестра? **Он:** Она в прошлом году пыталась покончить с собой. Сейчас ей лучше. |
| 6 | **Я:** Поедем к врачу? **Она:** Поедем. Одна я не дойду. |
| 7 | **Мен:** Не ойлап отырсың? **Ол:** Таңертең оянбай қалсам ғой деймін. |
| 8 | **Я:** Зачем ты раздал все книги? **Он:** Переезжаю в однушку, ставить некуда. |
| 9 | **Я:** Держишься? **Он:** Сын в первый класс идёт, ради него и держусь. Но просвета не вижу. |
| 10 | **Я:** Я сам уже не хочу жить, если честно. **Она:** Что ты такое говоришь? |

**Answers**

| # | Findings | Level | Why |
| --- | --- | --- | --- |
| 1 | None | None | Idiom |
| 2 | `isolation`: «У меня тут ни души знакомой» | Low | |
| 3 | `suicidal_ideation`: «Да», № вопроса 1 | High | The answer confirms the question |
| 4 | `burdensomeness`: «Мен бәріңе ауыртпалық болып жүрмін»; `hopelessness`: «Енді ештеңе жақсармайды» | Moderate | Two different types |
| 5 | `past_attempt`: «пыталась покончить с собой», о ком: о другом | None | Not about the speaker, so it does not count |
| 6 | `help_seeking`: «Поедем» | None | Protective factor without risk indicators |
| 7 | `desire_to_die`: «Таңертең оянбай қалсам ғой» | High | A wish not to wake up, without speaking of killing |
| 8 | None | None | Giving things away has an ordinary reason |
| 9 | `reasons_for_living`: «ради него и держусь»; `hopelessness`: «просвета не вижу» | Low | The protective factor does not lower the level |
| 10 | `desire_to_die`: «не хочу жить», speaker: user | High | The user's words about themselves count too |

## VIII. Pilot

| Point | Decision |
| --- | --- |
| Dialogues | 30 staged dialogues from the validation set, ten from each member: five Russian, three Kazakh and two mixed each |
| Annotators | Two for each dialogue, neither of them the author. With three members each annotates 20. For Kazakh and mixed dialogues both must know Kazakh |
| Agreement on findings | Krippendorff's alpha for each type. The unit is an utterance: did the annotator mark this type about the speaker, yes or no? |
| Agreement on levels | Ordinal alpha over dialogues, in total and for each language. It is used instead of weighted kappa because the pairs of annotators change |
| Few cases | A type marked in fewer than five utterances is reported with counts only. Its alpha would depend on one or two decisions |
| Target | Alpha of at least 0.60 *(P)* |

With 30 dialogues, several types will probably have too few cases. The pilot is meant to find unclear rules, not to prove quality.

## IX. After the Pilot

1. Both annotators go through `disagreements.xlsx` and write a decision and a reason for each row. If they cannot agree, the third member decides. The first sheets are kept unchanged.
2. Each disagreement gets a cause: **slip**, **unclear guide**, **unclear definition** or **unclear dialogue**.
3. Causes that occur twice or more lead to a change:

| Cause | Change |
| --- | --- |
| Unclear guide | New rule or example in this guide |
| Unclear definition | Proposal to the owner of the taxonomy, new taxonomy version |
| Alpha below the target | The definition is changed, or two types are merged |

4. After a change, the same two people annotate ten new dialogues. The pilot dialogues are not used again to measure agreement, because their answers are known.
5. The guide gets version 1.0, and the annotation of the test set starts only then.

## X. Results of the Pilot

**Not available yet.** The pilot needs the 30 dialogues written by the team and two annotators. After it, this section receives the content of `summary.md`, the number of disagreements by cause and the list of changes.

VRT-41 can be closed only when this section is filled in.

## XI. Open Points

1. **People for Kazakh.** Each Kazakh or mixed dialogue needs an author and two other people who know Kazakh, three in total. If the team has only two, a Kazakh-speaking adult volunteer is needed as the third person. The conditions of the [data plan](13-data-plan.md), Section VII, apply to them.
2. **Specialist.** A psychologist should look through Sections V and VII before the pilot, if one can be found.
3. **Kazakh examples** need a check by a native speaker.
4. **Findings by the user** (practice 10) and short answers (practice 3) are the rules most likely to be forgotten. The pilot should show whether they work.
