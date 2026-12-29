# Existing System Comparison

**Project:** VeriTalk. Development of an Application for Assessing the Risk of Phone Conversations Using Artificial Intelligence
**Task:** VRT-36 Existing system comparison: crisis and mental-health apps (replaces VRT-5)
**Accessed:** Dec. 26, 2026
**Status:** Draft. The previous version compared anti-fraud systems and is kept under the tag [`prob-period-1`](https://github.com/NikAlexan/veritalk/blob/prob-period-1/docs/04-existing-systems.md).

## I. Purpose and Method

This document compares existing tools that help when a person may be at risk of suicide, and identifies what they leave open for an adult in Kazakhstan who is worried about a relative or friend.

A tool was selected if it (a) looks for signs of suicide risk in text or gives help in a crisis, (b) is in use now, and (c) is publicly documented. The five tools represent different approaches:

1. **Bark**: automatic monitoring of a child's messages for parents.
2. **Wysa**: a chatbot that recognises a crisis in the user's own messages.
3. **Crisis Text Line**: a crisis service where a model orders the queue for human counsellors.
4. **Stay Alive**: a suicide prevention app without text analysis, with a section for people worried about someone.
5. **Contact centre 111**: the state line in Kazakhstan, a service and not an app.

Evidence comes from the providers' own pages, app stores and press reports. The team did not test the tools, and performance figures from providers are not independent evaluations.

## II. Descriptions

### A. Bark

Bark scans a child's texts, e-mail and more than 30 apps and alerts the parent about possible problems, including suicidal ideation [1]. An alert contains a snippet of the conversation and advice on what to do [2]. The analysis covers English, Spanish and Afrikaans, and the service is offered in the U.S., Australia and South Africa [3]. The provider says that it deletes data within 15 days of analysis [4]. A subscription costs $14 a month or $99 a year [1].

### B. Wysa

Wysa is a chatbot for the user's own mental health. Classifiers look for signs such as self-harm in the messages, and the bot can ask follow-up questions and point to helplines [5]. In the provider's study of 19,950 users, 5.2% had a crisis episode within a year, and the AI detected 82% of these episodes, which the users then confirmed [6]. The app is in English, with some services in Spanish, French, German, Brazilian Portuguese and Indian languages [5]. No name or account is needed, but messages are stored without personal identifiers, by default for up to 10 years after the last use; the user can delete them [5]. The basic version is free, and there are paid plans [7].

### C. Crisis Text Line

People in crisis write to a volunteer counsellor. Automated processes order the queue by urgency [8]. The organisation reported in a blog post that its model found 86% of people at severe imminent risk in their first conversations [9]. The service is free, works in English and Spanish, and serves the U.S. and Puerto Rico [10]. Identifiable data is kept for up to seven years, and a person can ask for deletion [8]. In rare cases the service contacts emergency services [8].

### D. Stay Alive

Stay Alive offers a safety plan, reasons for living, grounding techniques and a list of helplines. A separate part for people worried about someone covers warning signs, steps to help and things to avoid [11]. Its page describes no text analysis [11]. The app is available in 22 languages, including Russian but not Kazakh [12]. It is free, works largely offline and keeps data on the device, encrypted [11].

### E. Contact Centre 111

The line on family issues and the rights of women and children works around the clock [13]. Calls from mobile phones are free [13]. In a check by journalists in February 2026, an operator answered after an automated menu, and a psychologist called back an hour later with step-by-step advice for a parent worried about a son [14]. It is listed among the confirmed crisis contacts in [11-safety.md](11-safety.md).

### F. Research

Researchers at MIT and their colleagues published a model in 2026 that estimates suicide risk in conversations with crisis counsellors [15]. It was built on about 16,000 Crisis Text Line conversations with 49 risk factors, and it shows which words led to the estimate [15]. It is not in clinical use. The authors note that word lists ignore context and that a person must stay in the loop [15]. It is the closest work to VeriTalk in its approach, but it is not a product for users.

## III. Comparison Matrix

"Not stated" means that the sources read do not mention the point. It does not mean that the feature is absent.

**TABLE I. Comparison of Existing Tools and VeriTalk**

| # | Criterion | Bark | Wysa | Crisis Text Line | Stay Alive | Contact centre 111 | VeriTalk (planned) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| C1 | Main user | Parent of a child [1] | The person themselves [5] | The person in crisis [10] | The person themselves or someone worried about them [11] | Families, women, children; parents can ask about a child [13], [14] | Adult worried about a relative or friend |
| C2 | Finds signs of suicide risk in text | Yes, automatically [1] | Yes, in the user's chat with the bot [5] | Yes, to order the queue [8], [9] | No, not described [11] | No, a person listens [14] | Yes |
| C3 | How the text gets in | Constant monitoring of the child's accounts and device [1] | The user writes to the bot [5] | The user writes to a counsellor [8] | No text input for analysis [11] | Phone call [14] | The user submits the text of one dialogue |
| C4 | Explains the result | Partly: snippet and advice [2] | Not stated [5] | Not stated: the page mentions only the order of the queue [8] | Does not apply: no analysis | Does not apply: advice from a person [14] | Indicators with supporting phrases |
| C5 | Languages | English, Spanish, Afrikaans [3] | English; some services in other languages; Russian and Kazakh not listed [5] | English, Spanish [10] | 22, with Russian, without Kazakh [12] | Not stated [13], [14] | Russian, Kazakh, mixed |
| C6 | Safety handling | Alert with advice to the parent [2] | Follow-up questions, helplines, safety plan [5] | Trained volunteer; emergency services in rare cases [8] | Helplines, safety plan, steps to help [11] | Psychologist [14] | Help screen before the report at the high level; confirmed contacts |
| C7 | Privacy | Full access to the child's messages; deleted within 15 days [1], [4] | No name needed; default storage up to 10 years; can be deleted [5] | Conversations stored; identifiable data up to 7 years; can be deleted [8] | On the device, encrypted [11] | Asked for a name and city in the check [14] | Dialogue not stored; report only with consent |
| C8 | Platform and access in Kazakhstan | iOS, Android; not offered in Kazakhstan [1], [3] | iOS, Android [7], [16]; helplines for Kazakhstan not stated [5] | SMS, WhatsApp, web chat [8]; U.S. only [10] | iOS, Android, web; helplines for Kazakhstan not stated [11] | Phone, whole country [13] | Android |
| C9 | Cost | $14 a month or $99 a year [1] | Free, with paid plans [7] | Free [10] | Free [11] | Free [13] | Free (student project) |

The VeriTalk column describes the plan from the [proposal](01-proposal.md) and the [requirements](06-requirements.md), not finished functions.

## IV. Gap Analysis

1. **Language (C5).** None of the four digital tools lists Kazakh, and none of the three that analyse text lists Russian. Mixed Kazakh-Russian speech is not mentioned anywhere.
2. **User (C1, C2).** Among the tools reviewed, only Bark analyses another person's words for someone who is worried, and it is made for parents of children. Stay Alive addresses people worried about an adult, but it does not analyse text: the user must recognise the signs alone.
3. **Consent and scope (C3, C7).** Bark reads everything all the time. The other two analysers see only messages sent to them. None lets a person check one conversation that has already taken place.
4. **Explanation (C4).** Bark shows a snippet. No reviewed tool documents a list of named indicators, each with its phrase. The research model [15] shows that this is possible, but for English and without an application.
5. **Local help (C6, C8).** Contact centre 111 gives real help in Kazakhstan. VeriTalk does not replace it: it helps the user notice the signs and leads to the line.

**Conclusion.** Each part of VeriTalk exists somewhere: detection in text (Bark, Wysa, Crisis Text Line), advice for a worried person (Stay Alive), the words behind the result (Bark, [15]). The reviewed tools do not combine them for one dialogue in Russian, Kazakh or mixed language that an adult submits by choice.

## V. What VeriTalk Takes from This Comparison

| Observation | Consequence |
| --- | --- |
| Crisis tools put help next to the result [2], [5], [11] | The help screen opens first at the high level (FR-31, FR-32) |
| Stay Alive gives contacts without an account and mostly offline [11] | Crisis contacts work without sign-in and offline (FR-33) |
| Long storage of conversations is common [5], [8] | The dialogue is not stored (NFR-7) |
| Bark monitors constantly [1] | No monitoring (SR-11) |
| Word lists miss context [15] | The keyword list is only the baseline (O2), and the model must beat it (O3) |

## VI. Limitations

1. The facts come mostly from the providers. The figures of 82% [6] and 86% [9] are their own, measured in different ways, and cannot be compared with each other or with VeriTalk.
2. The team did not test the tools. Whether Wysa and Stay Alive can be installed from Kazakhstan and which helplines they show there must be checked on a phone.
3. The sources do not name the languages of contact centre 111. A call can settle this.
4. The national line 150 for children and young people was not included, because the target user of VeriTalk is an adult worried about an adult.
5. The five tools are examples of different approaches, not a full market review. "No reviewed tool" does not mean "no tool".

## References

All web pages were accessed on Dec. 26, 2026.

[1] Bark Technologies, "The #1 app for parental monitoring." [Online]. Available: <https://www.bark.us/learn/app/?nav_items=alt>

[2] Bark Technologies, "Reviewing alerts," _Bark Support_. [Online]. Available: <https://support.bark.us/en/articles/13460975-reviewing-alerts>

[3] Bark Technologies, "Is Bark available outside of the U.S.?" _Bark Support_. [Online]. Available: <https://support.bark.us/hc/en-us/articles/360049965072>

[4] Bark Technologies, "Security and privacy," _Bark Support_. [Online]. Available: <https://support.bark.us/en/articles/13461014-security-and-privacy>

[5] Wysa, "Privacy policy." [Online]. Available: <https://legal.wysa.io/privacy-policy>

[6] Wysa, "The role of AI in mental health crises." [Online]. Available: <https://www.wysa.com/role-of-ai-in-sos>

[7] "Wysa: Mental Health Support," _App Store_. [Online]. Available: <https://apps.apple.com/md/app/id1166585565?l=en-gb>

[8] Crisis Text Line, "Privacy policy." [Online]. Available: <https://www.crisistextline.org/privacy>

[9] Crisis Text Line, "Detecting crisis: An AI solution." [Online]. Available: <https://www.crisistextline.org/product/detecting-crisis-an-ai-solution/>

[10] D. Trujillo, "Response from Crisis Text Line to 'Commentary on "Protecting user privacy and rights in academic data-sharing partnerships,"'" _Journal of Medical Internet Research_, 2025, art. e64015. [Online]. Available: <https://jmir.org/2025/1/e64015>

[11] Grassroots Suicide Prevention, "About the Stay Alive app." [Online]. Available: <https://prevent-suicide.org.uk/?p=21280>

[12] "Stay Alive," _App Store_. [Online]. Available: <https://apps.apple.com/app/id915458967>

[13] State Corporation "Government for Citizens," "Контакт-центр 111" [Contact centre 111]. [Online]. Available: <https://gov4c.kz/ru/about/kontakt-tsentr-111/> (in Russian)

[14] R. Valiullin, "Как работают государственные горячие линии психологической помощи в Казахстане" [How state psychological helplines work in Kazakhstan], _Youth.kz_, Feb. 27, 2026. [Online]. Available: <https://youth.kz/article/kak-rabotayut-gosudarstvennye-goryachie-linii-psihologicheskoj-pomoshi-v-kazahstane-lynJZlHNaAGhD3mtgeJd> (in Russian)

[15] J. Michalowski, "Estimating suicide risk from text," _MIT News_, Sep. 24, 2026. [Online]. Available: <https://news.mit.edu/2026/estimating-suicide-risk-from-text-0924>

[16] Wysa Ltd, "Everyday Mental Health by Wysa," _UK Digital Marketplace_. [Online]. Available: <https://www.applytosupply.digitalmarketplace.service.gov.uk/g-cloud-14/services/987715074233145>
