# Literature Review

**Project:** VeriTalk. Development of an Application for Assessing the Risk of Phone Conversations Using Artificial Intelligence
**Task:** VRT-34 Literature review rewrite
**Version:** 2, Dec. 27, 2026. Replaces the version of Oct. 20, 2026 (VRT-4), which is kept under the tag [`prob-period-1`](https://github.com/NikAlexan/veritalk/blob/prob-period-1/docs/03-literature-review.md).
**Accessed:** Dec. 27, 2026

## I. Purpose and method

This review covers research on detecting suicide risk in text and the limitations of that research that VeriTalk has to plan for. VeriTalk reads the text of a dialogue in Russian, Kazakh or a mixture of both, finds the risk indicators and protective factors of the taxonomy ([12-taxonomy.md](12-taxonomy.md), VRT-26) and sets one of four levels. Products and services are compared separately in [04-existing-systems.md](04-existing-systems.md).

We grouped the sources by the questions the design has to answer: (A) how well risk can be detected in conversations between two people, (B) how severity levels, evidence and training data are handled in social media research, (C) what exists for Russian and Kazakh, and (D) how multilingual models behave on mixed Kazakh-Russian text. Group D does not deal with suicide risk. It is included because no suicide-risk study covers mixed Kazakh-Russian text, and the design still needs evidence about such text.

We searched the ACL Anthology, PubMed Central, arXiv, PsyArXiv and publisher sites, and ran general web searches, for combinations of "suicide risk detection", "suicidal ideation", "crisis chat", "crisis counseling", "C-SSRS", "evidence highlighting", "synthetic data", "Russian", "Kazakh", "code-switching" and "XLM-R".

A source had to meet four rules:

1. It reports original work: a new method, dataset, experiment or shared-task benchmark. Surveys, systematic reviews, textbooks, product pages and news do not qualify. One dataset publication [12] is kept because the proposal relies on it.
2. It was published in 2021 or later. One exception, [7], is kept because it is the first labelled dataset built on the C-SSRS, which the taxonomy also uses.
3. It informs a design or evaluation decision in VeriTalk.
4. It has a DOI or a stable link to a free full text or abstract.

Seventeen sources passed. Fourteen deal with suicide risk in text [1] to [14]; thirteen of them are scientific publications and one is a dataset [12]. Three [15] to [17] deal with mixed Kazakh-Russian text. Sixteen sources date from 2022 to 2026. Two sources [16], [17] are arXiv preprints, and for [6] we read the open preprint.

## II. Analysis table

**TABLE I. Reviewed sources**

| # | Source | Type | Language and data | Approach | Key findings | Limitations | Relevance to VeriTalk |
|---|---|---|---|---|---|---|---|
| [1] | Bialer et al., 2022 (COLING) | Conference paper | Hebrew; 17,564 labelled chats of the Sahar crisis service | AlephBERT with domain pre-training, combined with a lexicon of 67 explicit phrases vetted by psychologists | The ensemble reaches ROC-AUC 0.91 and F2 0.55; the lexicon alone has the highest precision but low recall; explicit phrases appear in 73% of positive chats, but in only 38% within the first 20% of the chat | Ignores counsellor turns and dialogue structure; 21% of chats truncated at 512 tokens; data cannot be shared | A low-resource language and real dialogues, like VeriTalk; a keyword list alone will miss many risk dialogues |
| [2] | Izmaylov et al., 2023 (EACL Findings) | Conference paper | Same Sahar data as [1]; 600 chats re-labelled by clinical psychologists (α = 0.766) | Hierarchical SR-BERT: message encoder, speaker-role embeddings, conversation encoder, and pre-training to predict a 25-category lexicon built from PHQ-9, the Interpersonal Needs Questionnaire, the Beck Hopelessness Scale and the C-SSRS | Recall 78.3 and F2 76.2, against 60.4 and 62.3 for the method of [1], with similar precision | Hebrew only; the lexicon is costly to build; gives no explanations | Speaker roles and the whole conversation matter; clinical constructs such as burdensomeness and hopelessness add signal beyond explicit phrases |
| [3] | Broadbent et al., 2023 (Frontiers in Psychiatry) | Journal article | English; 5,992 encounters (273,804 messages) of the SafeUT crisis text service, 14.7% higher risk | RoBERTa further pre-trained on about 120,000 encounters, against a TF-IDF logistic regression | ROC-AUC 90.4 against 88.2; sensitivity 62.0 against 39.5; the baseline keeps higher precision (75.6 against 59.5) | One service; counsellor labels; no demographic data; data not public | The neural model and the baseline trade recall for precision, so VeriTalk must report both, not one score |
| [4] | Grimland et al., 2025 (Frontiers in Medicine) | Journal article | Hebrew; 17,564 Sahar chats, 17.5% with explicit suicidal ideation | Regular-expression lexicon of 20 psychological constructs, logistic regression with odds ratios, by gender, age and part of the chat | ROC-AUC 0.847, precision 72.8%, recall 48.4%; prior attempts and hopelessness are the strongest predictors; loneliness matters only from age 41; most predictors grow stronger later in the chat | One national service; binary self-reported gender; no stemming; two authors work for the data provider | Supports the indicators `past_attempt`, `hopelessness` and `isolation`; an explainable lexicon model is a realistic baseline |
| [5] | Levi-Belz et al., 2025 (Scientific Reports) | Journal article | 3,309 Sahar chats, 312 of them imminent risk | Lexicon of 18 imminent-risk categories from the Suicide Crisis Syndrome, the interpersonal theory and the C-SSRS; logistic regression | ROC-AUC 0.688, precision 46.7%, recall 49.2%; plan and intent is the strongest predictor (OR 1.77); perceived burdensomeness is more typical of general than of imminent risk (OR 0.88) | Moderate accuracy; plan disclosures trigger escalation, which may inflate their weight; one service | Separating the high level from the moderate level is the hardest step; level rules should rest on plan and intent, not on burdensomeness alone |
| [6] | Low et al., 2026 (Journal of Psychopathology and Clinical Science) | Journal article (open preprint read) | English; about 16,000 Crisis Text Line conversations at three levels | GPT-4 Turbo drafts a lexicon of 49 risk factors, clinicians validate it, and an interpretable model uses it | Predicts risk in unseen conversations; modestly better than LIWC and close to some black-box deep models; lethal means and substance use point to imminent risk | The lexicon ignores context and misses unlisted wording; the authors say it needs human oversight and more validation | An LLM can draft indicator lexicons quickly if experts check them; useful for building the Russian and Kazakh keyword baseline (O2) |
| [7] | Gaur et al., 2019 (WWW) | Conference paper | English; 500 Reddit users, labelled by four psychiatrists from 2,181 | Five C-SSRS-based severity labels; lexicon from medical knowledge bases; CNN | Agreement 0.79 pairwise; graded recall 4.2% better and perceived risk measure 12.5% lower than earlier schemes | Older than the five-year window; social media posts, not dialogues | Shows that C-SSRS categories can be annotated in text with good agreement, which supports the taxonomy's starting point |
| [8] | Chim et al., 2024 (CLPsych) | Shared-task overview | English; 125 users of r/SuicideWatch with Low, Moderate or High risk | Open LLMs highlight the phrases that support a given level and summarise them; cloud APIs were not allowed | Top highlighting recall about 0.94 with precision 0.89 to 0.92; predicted phrases tend to be longer than the annotated ones; LLMs sometimes rewrite or invent text; precision is lower for low-risk users | One subreddit, English; evidence is not a causal explanation | Matches VeriTalk's supporting phrases; we must check that each phrase is copied from the input and measure its overlap with annotated phrases |
| [9] | Ghanadian et al., 2024 (IEEE Access) | Journal article | English; synthetic posts against the UMD Reddit test set | ChatGPT, Flan-T5 and Llama 2 prompted with 14 social risk factors; ALBERT and DistilBERT trained on the result | Synthetic data alone reaches F1 0.82 on real posts against 0.87 for real data; adding 30% real data gives 0.88; four-class generation failed | Binary only; synthetic test labels partly from the generators; English | Synthetic dialogues help training but cannot replace real ones; they stay out of the test set (O1) |
| [10] | Levkovich and Elyoseph, 2023 (JMIR Mental Health) | Journal article | Text vignettes varying burdensomeness and thwarted belongingness, against 379 mental health professionals | ChatGPT-3.5 and ChatGPT-4 rate the vignettes on 7-point scales | GPT-4 matches professionals on attempt risk (Z = 0.01) but rates ideation and psychache higher; GPT-3.5 underestimates attempt risk (Z = −0.83) | Few vignettes; one country's norms; model versions change quickly | A general LLM's judgment changes between versions, so it should not set VeriTalk's level |
| [11] | Zevallos et al., 2025 (SumEval) | Workshop paper | Spanish tweets machine-translated into English, German, Catalan, Portuguese and Italian | mBERT, XLM-R and mT5 fine-tuned on the six languages | mT5 performs best with F1 above 85% | Only Spanish texts are original; translation may change meaning; no Russian or Kazakh | The closest multilingual model; also shows that translated data can hide language-specific errors |
| [12] | Buyanov, 2022 (Mendeley Data) | Dataset | Russian Twitter | Five labels: negative events, negative emotional state, intention of suicide, suicide topic not about the author, neutral | An open Russian dataset (CC BY 4.0) for presuicidal signals | Posts, not dialogues; size not stated on the record | A possible source of Russian training texts; its "not about the author" label matches taxonomy rule 2 |
| [13] | Buyanov et al., 2025 (Proc. ISP RAS) | Journal article | Russian; 57,810 VK, X and forum texts | 33 presuicidal classes in 7 groups and 12 anti-suicidal classes; only first-person texts count; RuBERT | F1 0.65 for presuicidal groups, 0.53 for exact classes, 0.63 for anti-suicidal classes; Krippendorff's α = 0.542 | Low agreement on feelings; single-author posts; one model family reported | The largest Russian resource; its anti-suicidal signals correspond to VeriTalk's protective factors, and its agreement shows how hard the annotation will be |
| [14] | Bekishev et al., 2023 (Bulletin of EKTU) | Journal article | Kazakh and Russian; 250 texts translated from an English dataset | TF-IDF ranking of keywords with morphological variants | A first Kazakh keyword dictionary; the authors state that no Kazakh database for this task exists; Kazakh letters are often replaced with Cyrillic ones and comments mix the two languages | Small; translated rather than native text; no classifier evaluated | The only Kazakh suicide-related resource found; a starting point for the Kazakh baseline, which also needs spelling normalisation |
| [15] | Borisov et al., 2025 (NAACL SRW) | Conference paper | Kazakh-Russian; KRCS test set of 618 colloquial social media sentences | Machine translation trained on synthetic code-switched text made by replacing about 15% of Kazakh tokens with Russian ones | Best fine-tuned model 16.48 BLEU, behind Google at 24.14; only the alignment-based substitution helped | Synthetic switching may not match real switching; small test set | A tested way to generate mixed Kazakh-Russian text for augmentation, with the same caution as [9] |
| [16] | Yeshpanov, 2026 | arXiv preprint | Russian, Kazakh and code-switched; 100,502 movie reviews from kino.kz | mBERT, XLM-R and RemBERT fine-tuned for three-way sentiment | XLM-R macro-F1 0.81; for RemBERT, Russian 0.81, Kazakh 0.77, code-switched 0.76 | Sentiment, not risk; one annotator; few Kazakh and mixed reviews | Multilingual encoders lose quality on Kazakh and mixed text, so results must be reported per language |
| [17] | Savelyev, 2026 | arXiv preprint | Kazakh, Russian and mixed; 3,076 labelled messages and 331,468 documents from Telegram, Kaspi and 2GIS | Fine-tuned XLM-R for language identification, against FastText, Lingua, HeLI and n-gram models | XLM-R macro-F1 0.966 against 0.880 for the best n-gram model; 4.9% of documents are mixed; a keyword rule had 1.66% precision; most errors come from the loanword-or-switch boundary | One annotator; corpus labels are model predictions | VeriTalk can label each dialogue's language reliably with XLM-R, but must define in the annotation guide when a Russian word counts as a switch |

## III. Critical review

### A. Risk detection in conversations

Sources [1] to [6] work on conversations between a person in distress and a counsellor, which is the closest setting to VeriTalk's input. They split into lexicon models [4], [5], [6] and fine-tuned transformers [1], [2], [3]. The transformers reach higher recall and ROC-AUC. In [3] the neural model finds 62% of higher-risk encounters against 40% for TF-IDF, and in [2] adding speaker roles and conversation context raises recall from 60.4 to 78.3 at similar precision. The lexicon models are weaker but explainable: [4] and [5] can say which construct raised the risk, which none of the transformers do.

The studies agree on three points. Explicit phrases carry high precision but low recall: the lexicon in [1] has the best precision and poor recall, and explicit phrases are missing from most positive chats early on. Theory-based constructs such as hopelessness, burdensomeness and loneliness add signal beyond explicit statements [2], [4], [6]. Telling imminent from general risk is much harder than telling risk from no risk: [5] reaches only ROC-AUC 0.688 on that split, against 0.85 to 0.92 for the binary tasks in [1] to [4].

They differ on burdensomeness. [2] builds it into its lexicon, and the taxonomy keeps it as a risk indicator, but [5] finds it more typical of general than of imminent risk. Neither result rejects the indicator. Together they mean it should raise the level to moderate, not to high.

All six sources use one service each, in Hebrew [1], [2], [4], [5] or English [3], [6], with labels assigned by counsellors during the chat. None covers Russian or Kazakh, and none was tested on conversations between relatives or friends, which is VeriTalk's case.

### B. Severity levels, evidence and data

The C-SSRS can be applied to text. Four psychiatrists labelled Reddit users with five C-SSRS-based levels at a pairwise agreement of 0.79 [7], and [2] and [5] built C-SSRS items into their lexicons. This supports deriving VeriTalk's ideation and behaviour indicators from the C-SSRS. The four-level output in [7] and the Low, Moderate and High levels in [8] are close to VeriTalk's none, low, moderate and high.

Evidence extraction is now benchmarked. In [8] open LLMs highlighted the phrases behind a risk level with recall around 0.94, but they tended to select longer phrases than annotators and sometimes rewrote the user's text. VeriTalk's report shows supporting phrases copied word for word, so the system has to check that every phrase occurs in the input, and the evaluation should measure overlap with the annotated phrases. Precision in [8] was lowest for low-risk users, the same place where [13] reports the weakest agreement between annotators.

Data is scarce, and two answers appear. Synthetic posts generated from risk-factor prompts reached F1 0.82 on real posts against 0.87 for real training data, and a mix did best [9]. LLMs can also draft lexicons that experts then check [6]. Both work only with human checking and real test data. The direct use of an LLM as the judge is less convincing: [10] found that one model version matched professionals on attempt risk while another underestimated it. Taken together with the hallucinations reported in [8], these results argue for a fine-tuned encoder with rule-based levels, which the proposal plans (O3), and against letting a general LLM decide the level.

### C. Russian and Kazakh

Russian has open resources. [12] and [13] provide labelled social media texts, and [13] is large: 57,810 examples with presuicidal and anti-suicidal signals. Its first-person rule matches taxonomy rule 2, and its anti-suicidal signals cover the same ground as VeriTalk's protective factors. Its numbers also set expectations. RuBERT reaches F1 0.65 on seven groups and 0.53 on exact classes, and annotators agree at α = 0.542. VeriTalk has nine indicators and three protective factors, so per-indicator scores in Russian are unlikely to be much higher without more data.

Kazakh has almost nothing. [14] is the only suicide-related Kazakh work we found. It offers a keyword dictionary from 250 translated texts and no evaluated classifier, and it states that no Kazakh database for the task exists. The only multilingual suicide model [11] covers six European languages, five of them machine-translated, and neither Russian nor Kazakh. The proposal's claim that no published model detects suicide risk in Kazakh or mixed Kazakh-Russian dialogues holds for every source we found.

### D. Mixed Kazakh-Russian text

Because no suicide-risk study covers mixed text, we looked at other tasks on the same kind of text. The three studies agree that mixing is real and costs quality. In [17], 4.9% of documents from Kazakh platforms are mixed. [14] notes that comments mix the languages and replace Kazakh letters with Cyrillic ones. In [16] the same model scores 0.81 on Russian, 0.77 on Kazakh and 0.76 on mixed reviews. An average over all languages would therefore look better than VeriTalk's results on Kazakh and mixed dialogues.

The studies also offer tools. XLM-R identifies Russian, Kazakh and mixed messages with macro-F1 0.966, far better than keyword rules [17]. Replacing part of the Kazakh tokens with Russian ones creates synthetic mixed text that helped a translation model when aligned well [15]. The main difficulty in [17] was not the model but the rule for when a Russian loanword counts as a switch. VeriTalk's annotation guide needs that rule before annotators label the language of each dialogue.

## IV. Research gap and implications for VeriTalk

Research shows that suicide risk can be detected in crisis conversations in Hebrew and English [1] to [6] and in Russian social media posts [12], [13]. It also shows that multilingual encoders handle Kazakh and mixed Kazakh-Russian text, with lower quality than Russian [16], [17]. No reviewed work detects suicide risk in Kazakh or mixed Kazakh-Russian text, no work uses dialogues in Russian or Kazakh, and no work studies conversations between relatives or friends instead of crisis counselling.

VeriTalk takes the following findings into account:

1. **Dialogue context** [1], [2], [3]. The model receives speaker roles and the preceding turns, not single messages.
2. **Keyword baseline trade-off** [1], [3], [4]. We expect the keyword baseline to have high precision and low recall, so we report precision, recall and recall on the high level for both systems (O2, O3).
3. **Theory-based indicators** [2], [4], [5], [7]. The taxonomy keeps C-SSRS indicators and interpersonal-theory states. Plan, preparation and acute crisis can set the high level; burdensomeness alone cannot.
4. **Supporting phrases** [8]. Each phrase must be an exact substring of the input. The evaluation measures overlap with annotated phrases.
5. **Synthetic data** [9], [15]. Synthetic and augmented dialogues, including generated code-switching, are used for training only; the frozen test set contains none (O1).
6. **No LLM verdicts** [8], [10]. A fine-tuned XLM-R and fixed rules set the level. An LLM may help draft lexicons or synthetic dialogues offline, with human review [6], [9].
7. **Annotation agreement** [2], [7], [13]. We measure agreement between annotators and expect it to be lowest for feelings and protective factors (O1).
8. **Per-language results** [11], [16], [17]. Each dialogue is labelled Russian, Kazakh or mixed, and every metric is reported for each group. The annotation guide defines the loanword boundary.
9. **Kazakh spelling** [14], [17]. The keyword baseline normalises Cyrillic substitutes for Kazakh letters before matching.

## V. Limitations of this review

- We found no peer-reviewed suicide-risk study on Kazakh or mixed text. The gap is real for the sources we could search, but local journals that our tools do not index may hold such work.
- Group D comes from sentiment, translation and language identification, not from suicide risk, and two of its three sources [16], [17] are preprints.
- Four of the six dialogue studies [1], [2], [4], [5] use the same Israeli service, so they are not independent evidence.
- For [6] we read the open preprint and the university's summary, not the journal version, and they give no exact metrics. For [5] the source does not state the language of the chats.
- [7] falls outside the five-year window and is kept for its C-SSRS labels only.
- Scores in the table come from different datasets, tasks and metrics and are not comparable between rows.

## References

[1] A. Bialer, D. Izmaylov, A. Segal, O. Tsur, Y. Levi-Belz, and K. Gal, "Detecting suicide risk in online counseling services: A study in a low-resource language," in *Proc. 29th Int. Conf. Comput. Linguistics (COLING)*, 2022, pp. 4241–4250. [Online]. Available: <https://aclanthology.org/2022.coling-1.372>

[2] D. Izmaylov, A. Segal, K. Gal, M. Grimland, and Y. Levi-Belz, "Combining psychological theory with language models for suicide risk detection," in *Findings Assoc. Comput. Linguistics: EACL 2023*, 2023, pp. 2430–2438, doi: 10.18653/v1/2023.findings-eacl.184.

[3] M. Broadbent *et al.*, "A machine learning approach to identifying suicide risk among text-based crisis counseling encounters," *Front. Psychiatry*, vol. 14, Art. no. 1110527, 2023, doi: 10.3389/fpsyt.2023.1110527.

[4] M. Grimland *et al.*, "Explainable AI for suicide risk detection: gender- and age-specific patterns from real-time crisis chats," *Front. Med.*, vol. 12, Art. no. 1703755, 2025, doi: 10.3389/fmed.2025.1703755.

[5] Y. Levi-Belz *et al.*, "Predicting imminent suicide risk in a crisis hotline chat using machine learning," *Sci. Rep.*, 2025, doi: 10.1038/s41598-025-28704-0.

[6] D. M. Low, O. Rankin, D. D. L. Coppersmith, K. Bentley, M. Nock, and S. S. Ghosh, "Using large language models to create lexicons for interpretable text models with high content validity: The Suicide Risk Lexicon," *J. Psychopathol. Clin. Sci.*, 2026. Open version: PsyArXiv, doi: 10.31234/osf.io/vf2bc.

[7] M. Gaur *et al.*, "Knowledge-aware assessment of severity of suicide risk for early intervention," in *Proc. World Wide Web Conf. (WWW)*, 2019, pp. 514–525, doi: 10.1145/3308558.3313698. Dataset: <https://zenodo.org/records/2667859>

[8] J. Chim *et al.*, "Overview of the CLPsych 2024 shared task: Leveraging large language models to identify evidence of suicidality risk in online posts," in *Proc. 9th Workshop Comput. Linguistics Clin. Psychol. (CLPsych)*, 2024, pp. 177–190, doi: 10.18653/v1/2024.clpsych-1.15.

[9] H. Ghanadian, I. Nejadgholi, and H. Al Osman, "Socially aware synthetic data generation for suicidal ideation detection using large language models," *IEEE Access*, 2024, doi: 10.1109/ACCESS.2024.3358206. Open version: <https://arxiv.org/abs/2402.01712>

[10] I. Levkovich and Z. Elyoseph, "Suicide risk assessments through the eyes of ChatGPT-3.5 versus ChatGPT-4: Vignette study," *JMIR Ment. Health*, vol. 10, Art. no. e51232, 2023, doi: 10.2196/51232.

[11] R. J. Zevallos, A. M. Schoene, and J. E. Ortega, "The first multilingual model for the detection of suicide texts," in *Proc. 2nd Workshop Scaling Up Multilingual & Multi-Cultural Eval. (SumEval)*, 2025, pp. 1–11. [Online]. Available: <https://aclanthology.org/2025.sumeval-2.1/>

[12] I. Buyanov, "Dataset for presuicidal signal detection," *Mendeley Data*, version 1, 2022, doi: 10.17632/86v3z38dc7.1.

[13] I. O. Buyanov, D. V. Yaskova, D. S. Serenko, D. N. Shkereda, A. D. Yaskov, and I. V. Sochenkov, "The methodology of constructing the large-scale dataset for detecting presuicidal and anti-suicidal signals in social media texts in Russian," *Proc. Inst. Syst. Program. RAS*, vol. 37, no. 6, pt. 2, pp. 191–210, 2025, doi: 10.15514/ISPRAS-2025-37(6)-29. Open version: <https://arxiv.org/abs/2608.00497>

[14] A. T. Bekishev, K. E. Nursakitov, S. Zh. Rakhmetullina, S. K. Kumargazhanova, and A. M. Urkumbaeva, "Creation of a dictionary of keywords for a classifier of texts containing dangerous content in the cyberspace of Kazakhstan," *Bulletin of D. Serikbayev EKTU*, no. 3, pp. 78–85, 2023, doi: 10.51885/1561-4212_2023_3_78 (in Russian).

[15] M. Borisov, Z. Kozhirbayev, and V. Malykh, "Low-resource machine translation for code-switched Kazakh-Russian language pair," in *Proc. 2025 Conf. Nations Americas Chapter ACL: Student Research Workshop (NAACL SRW)*, 2025, pp. 66–76. [Online]. Available: <https://aclanthology.org/2025.naacl-srw.7>

[16] R. Yeshpanov, "100,000+ movie reviews from Kazakhstan: Russian, Kazakh, and code-switched texts," 2026, *arXiv:2605.08600*. [Online]. Available: <https://arxiv.org/abs/2605.08600>

[17] B. Savelyev, "Loanword or switch? The annotation boundary, not the model, drives Kazakh-Russian code-switching identification," 2026, *arXiv:2608.00581*. [Online]. Available: <https://arxiv.org/abs/2608.00581>
