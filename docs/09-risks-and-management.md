# Project Management and Risks

**Project:** VeriTalk. Development of an Application for Assessing the Risk of Phone Conversations Using Artificial Intelligence
**Task:** VRT-11 Project management and risks; updated in VRT-33 Management and risk register update
**Date:** Dec. 27, 2026. Replaces the version of Oct. 21, 2026, which is kept under the tag [`prob-period-1`](https://github.com/NikAlexan/veritalk/blob/prob-period-1/docs/09-risks-and-management.md).
**Status:** Draft for M5 (Stage 1 freeze)

## What Changed in This Version

- The scope follows the scope decisions D1 to D3 in the supervisor feedback document (VRT-23): the input is the text of a dialogue, and the application assesses suicide risk only. Audio, speech recognition, streaming and fraud detection are out of scope.
- Milestones follow the calendar plan of Dec. 23, 2026 (VRT-22): M7 Jan. 29, M8 Mar. 5, feature freeze Apr. 2, M9 Apr. 25, final pre-defense in the week of May 24 and defense in the week of May 31, 2027. Every milestone has one owner.
- Roles and owners follow the current areas in the proposal v2 (VRT-24) and the assignees in YouTrack. Nikita no longer owns speech recognition, streaming or DevOps; Abilkaiyr no longer owns ASR.
- The risk register drops the audio and fraud risks and adds risks for sensitive data, ethics, missed high-risk cases, false reassurance and little Kazakh data. Section VI.E shows where each old risk went.
- The final submission documents from the supervisor's comment SV-6 are added to the plan (Section V.B).

## I. Management Approach

The team combines a phase-based plan for the whole diploma year with short iterative cycles inside each phase.

The phase structure follows the PM² methodology of the European Commission [1]. PM² divides a project into four phases (Initiating, Planning, Executing and Closing), and runs monitoring and control across all of them [1]. Three review and approval gates separate the phases: Ready for Planning at the end of Initiating, Ready for Executing at the end of Planning, and Ready for Closing at the end of Executing [1]. VeriTalk maps the gates onto the academic calendar:

- Ready for Planning: the supervisor approved the individual work plans and the team merged the proposal (VRT-2, Oct. 18, 2026).
- Ready for Executing: pre-defense 1 (Oct. 24, 2026), where the committee reviewed the analysis and design.
- Ready for Closing: the final pre-defense in the week of May 24, 2027, where the committee reviews the finished prototype and evaluation.

The scope change after pre-defense 1 sits inside the Executing phase. The team handled it as a re-planning step with its own freeze, M5 (Section V), instead of going back to the Planning phase, because the supervisor asked for the changes to come as the functionality is extended (SV-5).

Inside a phase, the team works in one-week cycles that end with the weekly report and the supervisor meeting. Each cycle takes tasks from the YouTrack backlog, delivers them through reviewed pull requests, and closes with a review of progress and risks. Dong et al. reviewed 80 papers and defined agile project management as a management approach in its own right, separate from traditional frameworks and from software-specific agile practices [2]. VeriTalk applies it to planning and control of the project. The team chose short cycles because two parts of the project have high uncertainty that a fixed plan cannot remove in advance: the size and quality of the corpus of staged Russian, Kazakh and mixed dialogues, and how well the model finds signs of risk in Kazakh and mixed text.

A systematic review of risk management in software development found that research since 2016 concentrated on agile methods and on building risk management into the development process [3]. A survey of 1,868 practitioners in agile IT projects produced a risk management model built on four factors for handling project risks [4]. Following these findings, VeriTalk reviews risks every week as part of the cycle (Section VI).

## II. Organisation and Roles

PM² separates three layers of roles: a directing layer that owns the business case, a managing layer that plans, monitors and controls the work, and a performing layer that produces the deliverables [1]. The project manager sits in the managing layer and runs risk management for project risks [1]. In VeriTalk the roles are as follows.

| Role | Person | Duties |
| --- | --- | --- |
| Supervisor (directing) | Azamat Serek, PhD | Reviews deliverables and decisions at the weekly meeting; approves the individual work plans and the scope; has access to YouTrack and the repository |
| Project manager (managing) | Danial Seit | Runs the weekly meeting, keeps the YouTrack plan current, owns the risk register, prepares supervisor reviews and submissions |
| Core team (performing) | Nikita Vasilenko, Danial Seit, Abilkaiyr Ozbekbay | Deliver the work in their technical areas and review each other's pull requests |
| Committee | School of Software Engineering | Evaluates the project at the final pre-defense and the defense |

Each member owns one technical area. The areas come from the proposal v2 (VRT-24, Table I).

**TABLE I. Technical Areas**

| Member | Area | Owns during the diploma project |
| --- | --- | --- |
| Nikita Vasilenko | Backend | Server API (FastAPI) and OpenAPI contract, database (PostgreSQL), sign-in, consent storage, reports, deletion and sharing on the server, integration of the risk model, deployment; architecture (VRT-29), technology comparison (VRT-30), risk taxonomy (VRT-26), literature review (VRT-34) |
| Danial Seit | Frontend, project management | Mobile client (React Native, Expo), UX design and prototype, safety rules and crisis contacts (VRT-25), sign-in and consent in the app (VRT-40), interviews and usability testing, supervisor meetings and submissions |
| Abilkaiyr Ozbekbay | Machine learning | Data plan and corpus (VRT-31), annotation guide and pilot (VRT-41), keyword baseline, XLM-RoBERTa risk model, evaluation; requirements (VRT-27), verification plan (VRT-32), relevance evidence and interview guide (VRT-35), existing systems (VRT-36) |

Where the calendar plan and YouTrack name different people for a task, YouTrack applies. On Dec. 23, 2026 the team assigned the taxonomy (VRT-26) to Nikita, the safety rules (VRT-25) and sign-in and consent (VRT-40) to Danial, and the requirements, the interview guide and the existing systems comparison (VRT-27, VRT-35, VRT-36) to Abilkaiyr.

Two areas share the risk model. Abilkaiyr trains and evaluates the model and reports F1 and recall on the level *high* for each language. Nikita serves the model behind the API and owns its latency (NFR-20) and the model and taxonomy version in every report (MR-5). The two agree on the model interface (input: utterances with speaker marks; output: findings with type, supporting phrase position and speaker, and the level) in the OpenAPI contract of VRT-29 before the analysis endpoint is built.

Two areas share the taxonomy. Nikita owns its definitions and level rules (VRT-26). Abilkaiyr applies them in annotation and proposes changes after the pilot (VRT-41). A change to an indicator needs both.

## III. Responsibility Assignment

The team records responsibilities in a RASCI matrix, the form of responsibility assignment matrix that PM² uses [1]:

- **R** (Responsible) does the work. Each task has one R.
- **A** (Accountable) is answerable for the correct and thorough completion of the work. Each task has one A; in a team of three the A is also the R.
- **S** (Supports) works with the R and helps complete the task.
- **C** (Consulted) gives an opinion in two-way communication but does not help complete the task. In VeriTalk this is usually the pull request reviewer or the supervisor.
- **I** (Informed) is kept informed of progress.

The matrix for pre-defense 1 is kept under the tag `prob-period-1`. Table II covers the scope reset (epics VRT-18, VRT-19 and VRT-20) and the Stage 2 groundwork (epic VRT-21). The A/R comes from the assignee in YouTrack and the due date from the task.

**TABLE II. RASCI Matrix for the Scope Reset and Stage 2 Groundwork**

| # | Deliverable | YouTrack | Nikita | Danial | Abilkaiyr | Supervisor | Due |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Scope confirmed and calendar plan | VRT-22 | C | A/R | C | C | Done Dec. 23 |
| 2 | Supervisor feedback, `docs/10-supervisor-feedback.md` | VRT-23 | C | A/R | C | C | Dec. 25 |
| 3 | Proposal v2 and README | VRT-24 | C | A/R | C | I | Dec. 28 |
| 4 | Safety rules and crisis contacts, `docs/11-safety.md` | VRT-25 | C | A/R | C | C | Dec. 28 |
| 5 | Risk taxonomy v1, `docs/12-taxonomy.md` | VRT-26 | A/R | I | S | C | Dec. 28 |
| 6 | Requirements and use-case diagram | VRT-27 | C | C | A/R | I | Dec. 30 |
| 7 | Prototype, 11 screens | VRT-28 | C | A/R | I | C | Dec. 30 |
| 8 | Architecture, diagrams and OpenAPI v0 | VRT-29 | A/R | C | C | I | Jan. 6 |
| 9 | Technology comparison update | VRT-30 | A/R | C | C | I | Jan. 6 |
| 10 | Data plan, `docs/13-data-plan.md` | VRT-31 | C | I | A/R | C | Jan. 6 |
| 11 | Verification plan update | VRT-32 | C | C | A/R | I | Jan. 8 |
| 12 | Management and risks, this document | VRT-33 | A/R | C | C | I | Jan. 8 |
| 13 | Literature review rewrite | VRT-34 | A/R | I | C | I | Jan. 13 |
| 14 | Relevance evidence and second-wave interview guide | VRT-35 | I | S | A/R | I | Jan. 13 |
| 15 | Existing systems: crisis and mental-health apps | VRT-36 | C | I | A/R | I | Jan. 13 |
| 16 | Stage 1 freeze, tag `m5` and report | VRT-37 | S | A/R | S | I | Jan. 15 |
| 17 | Backend skeleton: FastAPI, database, CI, Docker Compose | VRT-38 | A/R | C | I | I | Jan. 29 |
| 18 | Expo mobile spike | VRT-39 | C | A/R | I | I | Jan. 29 |
| 19 | Sign-in and consent | VRT-40 | S | A/R | I | I | Jan. 29 |
| 20 | Annotation guide and pilot annotation | VRT-41 | S | I | A/R | I | Jan. 29 |

Nikita supports VRT-40 with the server side of sign-in and consent (FR-1, FR-2, FR-21) and VRT-41 as the owner of the taxonomy. Abilkaiyr supports VRT-26 with the annotation fields. Danial supports VRT-35 because he runs the second-wave interviews. All members support VRT-37 by fixing their own documents before the tag.

## IV. Planning, Monitoring and Traceability

The plan lives in YouTrack project VRT (<https://veritalk.youtrack.cloud/issues/VRT>). Epics group the tasks: VRT-14 to VRT-16 for pre-defense 1, VRT-18 Scope reset: analysis, VRT-19 Scope reset: design, VRT-20 Scope reset: planning and Stage 1 report, and VRT-21 Stage 2 groundwork. Each task names its owner, expected outcome, acceptance criteria, due date and estimate, and its Stage field moves from Backlog through Develop and Review to Done.

The GitHub repository (<https://github.com/NikAlexan/veritalk>) holds the code, documents and diagrams, with `main` as the reviewed baseline. Each task follows the same path:

1. The owner creates a branch named after the task, for example `VRT-29-architecture-v2`, and starts each commit message with the branch name.
2. The owner opens a pull request that references the task and states how the work was checked.
3. Another team member reviews the pull request before it is merged. The team's self-review finding T5 (VRT-23) asks for written review comments, not only approvals.
4. The owner links the pull request in the YouTrack task and closes the task once its acceptance criteria are met.

The team tags each submitted state and does not move a tag after it is pushed: `prob-period-1` (pre-defense 1, pushed), `m5` (Stage 1 freeze, VRT-37) and `final-predefense` (final pre-defense).

At the weekly meeting the project manager checks three things in YouTrack: tasks past their due date, tasks in Review for more than two days, and changes in the risk register. A task that slips moves to a new due date with a comment that names the reason and the tasks it delays.

## V. Milestones

### A. Milestone Plan

Table III lists the milestones up to the defense and maps them to the PM² phases and gates [1]. Dates from M7 onward come from the calendar plan of Dec. 23, 2026 (VRT-22). The calendar plan has no separate pre-defense 2, so the ID M6 is not used; if the School announces one, the team adds it here with a date and an owner.

**TABLE III. Milestones**

| ID | Phase | Milestone | Date | Owner | Done when |
| --- | --- | --- | --- | --- | --- |
| M0 | Initiating | Proposal approved, gate Ready for Planning | Oct. 18, 2026 (done) | Danial | The proposal is merged (VRT-2) and the supervisor has approved the individual work plans |
| M1 | Planning | Analysis complete | Oct. 21, 2026 (done) | Danial | Interview notes and the literature review are merged (VRT-3, VRT-4) |
| M2 | Planning | Design complete | Oct. 22, 2026 (done) | Nikita | Requirements, architecture and prototype are merged (VRT-6 to VRT-9) |
| M3 | Planning | Supervisor review | Oct. 24, 2026 (done) | Danial | The supervisor's comments SV-1 to SV-6 are recorded (VRT-23) |
| M4 | Planning | Pre-defense 1, gate Ready for Executing | Oct. 24, 2026 (done) | Nikita | Tag `prob-period-1` exists and the form is submitted (VRT-13) |
| M5 | Executing | Specification frozen after the scope reset | Jan. 15, 2027 (planned for Dec. 4, 2026) | Danial | Proposal v2, safety rules, taxonomy v1, requirements, architecture and OpenAPI v0, data plan, verification plan and this document are merged; the supervisor's answer on D2 and D3 is recorded; tag `m5` is pushed and the Stage 1 report is sent (VRT-37) |
| M7 | Executing | Corpus ready | Jan. 29, 2027 | Abilkaiyr | At least 300 annotated dialogues, at least 100 of them Kazakh or mixed; the test set is frozen with checksums and contains no synthetic dialogues (O1, MR-4, MR-7) |
| M8 | Executing | Integrated prototype | Mar. 5, 2027 | Nikita | The app, the API and the model work end to end: a submitted text gives a report with level, findings and phrases, and the safe-response screen opens at the level *high* (O3 to O5) |
| FF | Executing | Feature freeze | Apr. 2, 2027 | Nikita | The release candidate is deployed to staging, the release APK is built (Danial), and the privacy and security tests pass |
| M9 | Executing | Evaluation complete | Apr. 25, 2027 | Abilkaiyr | The evaluation report compares the model with the baseline by language, reports recall on the level *high*, includes the manual check of 20 reports and the usability test with at least five participants (O6) |
| M10 | Closing | Final pre-defense, gate Ready for Closing | Week of May 24, 2027 | Danial | Tag `final-predefense` exists, and the final submission package in Table IV is complete |
| M11 | Closing | Defense | Week of May 31, 2027 | Danial | The project is defended |

M5 moved from Dec. 4, 2026 to Jan. 15, 2027 because the scope reset tasks were created on Dec. 23, 2026. The Stage 2 groundwork that the calendar plan placed in December (backend skeleton, Expo spike, sign-in and consent, pilot annotation) moved to VRT-21, due Jan. 29, 2027, the same day as M7. Risk R9 tracks this.

### B. Final Submission Package

The supervisor said that the final submission requires the thesis text in the university template, the supervisor's review, an external reviewer's review and an anti-plagiarism certificate (SV-6). Table IV adds these to the plan with the dates of the calendar plan.

**TABLE IV. Final Submission Package**

| Item | Owner | Due | Done when |
| --- | --- | --- | --- |
| Evaluation report | Abilkaiyr | Week of Apr. 26, 2027 | Merged; feeds the thesis chapters |
| Thesis text in the university template | Danial (each member writes the chapter on their own area) | Full draft in the week of May 3, 2027 | The supervisor has reviewed the full draft |
| Anti-plagiarism check and certificate | Danial | Check in the week of May 3; certificate in the week of May 17, 2027 | The certificate is received |
| Supervisor's review | Danial | Requested in the week of May 10, 2027 | The signed review is received |
| External reviewer's review | Danial | Requested in the week of May 10, 2027 | The signed review is received |
| Presentation and demo rehearsal | Nikita (demo), Danial (slides) | Week of May 17, 2027 | One full rehearsal is done on the demo devices |
| Tag `final-predefense` | Nikita | Week of May 24, 2027 | The tag points to the submitted commit |

## VI. Risk Management

### A. Process

The process follows the six steps of the PM² Manage Risks activity [1]:

1. Identify. Any member adds a risk to the register when they see it, at any point in the project. The team also reviews the register at each gate and milestone.
2. Assess. The team rates the likelihood and the impact of each risk on the scale in Table V and computes the risk level.
3. Develop a response. The risk owner picks a strategy and plans the actions. PM² lists four strategies for threats [1]: avoid (change the plan or scope so that the risk no longer applies), reduce (lower the likelihood or the impact), transfer or share (move the risk to a third party), and accept (passive, with monitoring only, or active, with a contingency plan).
4. Control. The owner checks the trigger and the progress of the response every week and updates the register.
5. Record. A response that needs work becomes a YouTrack task in the project plan.
6. Report. The project manager reports changes in the register to the supervisor at the weekly meeting.

The Orange Book groups the same work into identification and assessment, treatment, monitoring and reporting, and notes that the steps are often presented as sequential but in practice are iterative [5]. The weekly review of the register follows from that. In PM², the project manager monitors and controls the risks and the core team helps identify and respond to them [1]; in VeriTalk each risk also has one owner, the person accountable for managing and monitoring it [1].

### B. Assessment Scale

PM² rates likelihood and impact in five bands, multiplies them into a risk level from 1 to 25, and colours the level green (2 or lower), yellow (3 to 16) or red (20 or higher) [1]. Table V gives the meaning of each band for VeriTalk.

**TABLE V. Likelihood and Impact Bands**

| Band | Likelihood | Impact |
| --- | --- | --- |
| 1 Very low | Not expected during the project | No effect on any milestone |
| 2 Low | Unlikely within the current phase | Delays one task by less than a week |
| 3 Medium | May happen within the current phase | Delays a milestone by up to two weeks |
| 4 High | Likely within the current phase | Lowers the result of one objective (O1 to O6) below its completion criterion |
| 5 Very high | Expected unless the team acts | Blocks an objective or the final pre-defense, or could harm a user or the person in a conversation |

The last clause of band 5 is new in this version. VeriTalk works with signs of suicide risk, so a wrong result, a leak or a wrong phone number can harm a person even when no milestone is affected. Risks R2, R3, R4 and R11 are rated on that clause.

The team discusses red risks and yellow risks with a level of 12 or more at every weekly meeting, and the remaining risks at each milestone.

### C. Risk Register

Machine learning projects add data and model risks to the usual software risks. Paleyes et al. surveyed published case studies of ML deployment and found that practitioners meet problems at each stage of the deployment workflow: data management, model learning, model verification and model deployment [6]. In the register, R1, R5, R7 and R8 belong to data management, R2 to model verification, R12 to model learning and deployment, R3, R4 and R11 to the product and its users, and R6, R9, R10 and R13 to R16 to the team and the process.

**TABLE VI. Risk Register**

| ID | Risk | L | I | Level | Strategy | Response | Trigger | Owner |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R1 | **Little Kazakh data.** No open corpus of Kazakh or mixed dialogues exists, people must write all 85 Kazakh and mixed test and validation dialogues, and the two Kazakh-speaking annotators are not named yet, so the corpus misses 100 Kazakh or mixed dialogues (O1) or the Kazakh results rest on too few examples | 4 | 5 | 20 Red | Reduce | Section VI.D | Fewer than 50 annotated Kazakh or mixed dialogues by Jan. 15, 2027, or no named second Kazakh annotator when the pilot starts | Abilkaiyr |
| R2 | **Missed high-risk cases.** The model or the keyword baseline gives a level below *high* to a dialogue with high-risk signs, and the user does not seek help | 3 | 5 | 15 Yellow | Reduce | Section VI.D | Recall on the level *high* of the model is below that of the baseline, or below the target of the verification plan (VRT-32), in any language | Abilkaiyr |
| R3 | **False reassurance.** A user reads the level *none* or *low* as proof that the person is safe and does not act | 3 | 5 | 15 Yellow | Reduce | Section VI.D | In the usability test a participant describes a *none* report as "no risk" or "safe", or the string review finds forbidden wording | Danial |
| R4 | **Sensitive data.** A submitted dialogue contains health information about a person who has not used the application, and the full text is stored, logged or sent to a third party, or a report leaks | 2 | 5 | 10 Yellow | Reduce | Hold the text in memory only and store no field for the dialogue (NFR-7); no third-party analytics or crash reporting (NFR-10); TLS 1.2 or newer (NFR-5); token checks on every protected route (NFR-9); deletion of reports and accounts within 60 s (FR-17); repeat the NFR-7 search for marker phrases in the database, logs and temporary files before feature freeze and before each release | A marker phrase is found outside a saved supporting phrase, or the traffic capture shows a request to a third party | Nikita |
| R5 | **Ethics of data collection.** Writing and annotating dialogues about suicide distresses an author or annotator, a dialogue describes a real person or a method of self-harm, or the university later asks for ethics approval that the team decided not to request on Dec. 25, 2026 | 3 | 4 | 12 Yellow | Reduce | Apply the rules of the data plan, Section VII: invented content only, written consent, authors 18 or older, no methods, sessions of at most one hour, the right to stop, confirmed contacts for everyone; ask the supervisor in writing whether the School requires ethics approval for invented dialogues and record the answer in VRT-23 before the staged dialogues are written | The supervisor or the School says approval is needed; an author or annotator reports distress; a dialogue names a method | Abilkaiyr |
| R6 | **No clinical review.** No psychologist or psychiatrist reviews the safety rules, the taxonomy and the high-level test dialogues, so the rules and labels rest on the team's reading of the literature | 4 | 3 | 12 Yellow | Reduce, then accept (active) | Ask the supervisor to help find a specialist, together with the review of the safety rules (VRT-25, data plan open point 2); if none is found by M7, every result report and the thesis state that the labels and rules were not clinically reviewed | No specialist found by Jan. 29, 2027 | Danial |
| R7 | **Synthetic training data.** The model learns patterns of the synthetic and social-media training texts and fails on human-written dialogues | 3 | 4 | 12 Yellow | Reduce | Keep synthetic dialogues out of the test and validation sets (MR-7); a Kazakh speaker reads every synthetic Kazakh and mixed dialogue; compare training and validation quality after each training run | F1 on the validation set falls below F1 on held-out synthetic dialogues by more than 0.1 | Abilkaiyr |
| R8 | **Low annotator agreement.** Krippendorff's alpha stays below 0.60 for some indicators after the pilot, so the labels are not reliable enough to train and evaluate on | 3 | 4 | 12 Yellow | Reduce | Run the pilot of 30 dialogues before the main annotation (VRT-41); change or merge indicators below the target together with the taxonomy owner; keep the original labels and report agreement per indicator | Alpha below 0.60 for any indicator after the pilot | Abilkaiyr |
| R9 | **Schedule after the scope reset.** The scope reset tasks moved M5 from Dec. 4, 2026 to Jan. 15, 2027, and the Stage 2 groundwork now ends on the day of M7, so M7 and M8 slip | 4 | 4 | 16 Yellow | Reduce | Section VI.D | A VRT-21 task is not merged by Jan. 22, 2027, or tag `m5` is not pushed by Jan. 15, 2027 | Danial |
| R10 | **Scope not accepted.** The supervisor or the committee does not accept that the project assesses suicide risk only (D2, D3), because comment SV-4 asked for suicide risk in addition to fraud | 2 | 5 | 10 Yellow | Reduce | Record the supervisor's written answer on D2 and D3 in `docs/10-supervisor-feedback.md` (VRT-23) before tag `m5`; keep the project title and show the link to SV-4 in the proposal | The answer is not recorded by Jan. 15, 2027, or the supervisor asks to bring fraud back | Danial |
| R11 | **Wrong crisis contact.** A number shown in the app does not answer, has changed or is not meant for the user's situation | 3 | 5 | 15 Yellow | Reduce | Show only contacts marked *Confirmed* (SR-9, FR-34); confirm the city lines and line 150 by phone before use outside the team; check the sources again before usability testing and each release; remove a contact that cannot be confirmed on the same day (`docs/11-safety.md`, Section V.C) | A source changes, a phone check fails, or a check date is older than the last release | Danial |
| R12 | **Compute.** The team has no stable GPU for fine-tuning XLM-RoBERTa, or the server cannot meet the latency target on CPU | 3 | 4 | 12 Yellow | Reduce | Confirm GPU access before the first fine-tuning in the week of Jan. 18, 2027; keep a smaller model and CPU inference with ONNX Runtime as the fallback for the demo; measure latency (NFR-20) at M8, not at feature freeze | No confirmed GPU by Jan. 18, 2027, or NFR-20 missed at M8 | Nikita |
| R13 | **API drift.** The app, the server and the model drift apart because each member builds against a different contract | 3 | 3 | 9 Yellow | Reduce | Agree OpenAPI v0 in VRT-29 before the analysis endpoint is built; the member who consumes an interface reviews pull requests that change it; validate the OpenAPI file in CI | An integration test fails on a contract mismatch | Nikita |
| R14 | **Too few participants.** The second-wave interviews and the usability test do not reach older users and relatives, or the usability test has fewer than five participants (O6) | 3 | 4 | 12 Yellow | Reduce | Write the guide in VRT-35 by Jan. 13, 2027; recruit through family members and the university from February; use invented dialogues only in the test | Fewer than five confirmed participants by Apr. 5, 2027 | Danial |
| R15 | **Member unavailable.** A member is unavailable for several weeks, and tasks in their area stop | 2 | 3 | 6 Yellow | Reduce | Review every pull request by another member so that two people know each area; rebalance tasks in YouTrack at the weekly meeting | A member misses two weekly meetings in a row | Danial |
| R16 | **Committee access.** The committee cannot open YouTrack or the repository at the final pre-defense | 1 | 5 | 5 Yellow | Reduce | Grant committee access before the final pre-defense and check the links from an account outside the team | A link check fails on submission day | Nikita |

### D. Response Plans for the Top Risks

The top risks are the red risk R1 and the yellow risks with a level of 15 or more. Each action has an owner and a date, and the owner reports progress at the weekly meeting.

**R1. Little Kazakh data (20, Red), owner Abilkaiyr**

| Action | Owner | By |
| --- | --- | --- |
| Name the two Kazakh-speaking annotators for the Kazakh and mixed test and validation dialogues (data plan, open point 1); if the team has only one, find a Kazakh-speaking volunteer as the second | Abilkaiyr | Before the pilot in VRT-41 |
| Write the Kazakh and mixed test dialogues first, and reduce the synthetic part last if time runs short; the rule "no synthetic dialogues in the test set" is not relaxed | Abilkaiyr | Jan. 29, 2027 |
| Have a Kazakh speaker read every synthetic Kazakh and mixed dialogue before training | Abilkaiyr | Each training version |
| Report F1 and recall on the level *high* separately for Russian, Kazakh and mixed dialogues, with counts and confidence intervals (MR-2, MR-8) | Abilkaiyr | M9 |
| If fewer than nine high-level dialogues remain in a language after annotation, write new ones before the freeze (data plan, Section III) | Abilkaiyr | M7 |

**R9. Schedule after the scope reset (16), owner Danial**

| Action | Owner | By |
| --- | --- | --- |
| Merge all scope reset tasks and push tag `m5` | Danial | Jan. 15, 2027 |
| Start the backend skeleton (VRT-38) and the Expo spike (VRT-39) in parallel with the documents, not after them | Nikita, Danial | Jan. 5, 2027 |
| Check VRT-21 progress at every weekly meeting and move the next week's tasks if one slips | Danial | Weekly until M7 |
| If M8 is at risk, drop Should requirements first (FR-12, FR-23, FR-28) and keep the optional real-time analysis out of scope | Danial | Feb. 26, 2027 |

**R2. Missed high-risk cases (15), owner Abilkaiyr**

| Action | Owner | By |
| --- | --- | --- |
| Keep the level rules of the taxonomy deterministic and covered by unit tests, so that one strong indicator always gives the level *high* (MR-6) | Nikita | VRT-26, then the analysis endpoint |
| Keep at least 30 high-level dialogues in the test set, with at least nine in each language (data plan, Section III) | Abilkaiyr | M7 |
| Report recall on the level *high* and the share of dialogues wrongly given *high* for the model and the baseline in each language (MR-8) | Abilkaiyr | M9 |
| Review every missed high-level test dialogue in the error analysis and record its cause | Abilkaiyr | Week of Mar. 8, 2027 |
| Offer the crisis contacts on every report, including *none* (FR-29), so that a missed case still shows where to get help | Danial | M8 |
| State in the evaluation report that results on staged dialogues do not show how the application performs on real conversations | Abilkaiyr | M9 |

**R3. False reassurance (15), owner Danial**

| Action | Owner | By |
| --- | --- | --- |
| Use the required wording for the level *none* and the notice that the result is not a diagnosis on every report (SR-1, SR-2, FR-29, FR-35) | Danial | VRT-28, then M8 |
| Show no green tick or similar symbol and no percentage (SR-2, SR-3, FR-9) | Danial | VRT-28, then M8 |
| Return no numeric risk or confidence value from the API to the app (FR-9, RD-4) | Nikita | VRT-29 |
| Check all interface strings against the forbidden wording before each release (NFR-21) | Danial | Each release |
| Add a task to the usability test that asks participants what a *none* report means, and count the answers that read it as "no risk" | Danial | Week of Apr. 12, 2027 |

**R11. Wrong crisis contact (15), owner Danial**

The response in Table VI is the plan. Danial already owns the contacts table in `docs/11-safety.md`, Section V.C, which sets the checks and the same-day removal.

### E. Changes to the Register

Table VII shows where each risk of the Oct. 21, 2026 version went.

**TABLE VII. Risks from the Previous Version**

| Previous risk | Decision | Now |
| --- | --- | --- |
| R1 No 300 annotated transcripts of scam calls | Replaced: the corpus is now staged and synthetic dialogues, and the hard part is Kazakh | R1 |
| R2 Model learns patterns of synthetic dialogues | Kept | R7 |
| R3 High Kazakh WER on speakerphone audio | Retired: no speech recognition (D1) | — |
| R4 No stable GPU | Kept, without speech recognition | R12 |
| R5 Streaming mode misses the latency threshold | Retired: no streaming (D1); latency of text analysis is part of R12 | — |
| R6 Call audio and transcripts are sensitive data | Replaced: no audio, but the dialogue text holds health information about a third person | R4 |
| R7 Interview evidence comes late | Replaced by the second wave and the usability test | R14 |
| R8 Dialer does not record calls | Retired: no recording (D1) | — |
| R9 Client, server and ML service drift apart | Kept | R13 |
| R10 A member is unavailable | Kept | R15 |
| R11 Committee cannot open YouTrack or the repository | Kept | R16 |

New in this version: R2, R3, R5, R6, R8, R9, R10 and R11.

## VII. Dependencies

The scope reset tasks depend on each other as recorded in YouTrack and the calendar plan:

- VRT-22 (scope and calendar plan) and VRT-23 (supervisor feedback) feed every other scope reset task.
- VRT-24 (proposal), VRT-25 (safety rules) and VRT-26 (taxonomy) feed VRT-27 (requirements); VRT-27 feeds VRT-28 (prototype), VRT-29 (architecture) and VRT-32 (verification plan).
- VRT-26 feeds VRT-31 (data plan) and VRT-41 (annotation guide and pilot).
- VRT-37 (tag `m5`) needs all scope reset tasks.

Implementation depends on the following order and external inputs:

| Dependency | Needed by | Owner and milestone |
| --- | --- | --- |
| Taxonomy v1 and level rules | Annotation, keyword baseline, level rules on the server, report UI | Nikita, VRT-26 |
| Named Kazakh-speaking annotators | Kazakh and mixed test and validation sets | Abilkaiyr, before the pilot (VRT-41) |
| Annotated corpus and frozen test set | Model training and evaluation (O1 to O3) | Abilkaiyr, M7 |
| Model interface and OpenAPI v0 | Analysis endpoint, app integration | Nikita and Abilkaiyr, VRT-29 |
| Confirmed crisis contacts | Safe-response and contacts screens (FR-32 to FR-34) | Danial, VRT-25, then before each release |
| Supervisor's answer on D2 and D3 | M5 | Danial, VRT-23 |
| GPU access | Fine-tuning XLM-RoBERTa | Nikita, before Jan. 18, 2027 |
| Open model weights (XLM-RoBERTa) and the open Russian dataset (D-3) | Risk model | Abilkaiyr checks licence terms before use (data plan, open point 4) |
| Usability test participants (at least five) | Evaluation report (O6) | Danial, M9 |
| Mental health specialist | Review of the safety rules, taxonomy and high-level test dialogues | Danial, through the supervisor (R6) |

## VIII. Communication

| What | Who | When | Where |
| --- | --- | --- | --- |
| Progress, risks and decisions | Team and supervisor | Weekly report and meeting, in person or online | Decisions recorded in YouTrack comments |
| Review of a change | Author and reviewer | Each pull request | GitHub pull request, with written comments |
| Supervisor comments and scope decisions | Supervisor and team | After each supervisor review | `docs/10-supervisor-feedback.md` |
| Check of the crisis contacts | Danial | Before usability testing and each release | `docs/11-safety.md`, Section V |
| Stage report and submission | Supervisor, committee | M5, final pre-defense | Tag and report (VRT-37, Table IV) |

## References

[1] European Commission, Directorate-General for Digital Services, *PM² Project Management Methodology Guide 3.1*. Luxembourg: Publications Office of the European Union, 2023, doi: 10.2799/970188. [Online]. Available: <https://op.europa.eu/en/publication-detail/-/publication/97cc2f12-c648-11ee-95d9-01aa75ed71a1/language-en>

[2] H. Dong, N. Dacre, D. Baxter, and S. Ceylan, "What is agile project management? Developing a new definition following a systematic literature review," *Project Management Journal*, vol. 55, no. 6, pp. 668–688, 2024, doi: 10.1177/87569728241254095.

[3] M. Pilliang and Munawar, "Risk management in software development projects: A systematic literature review," *Khazanah Informatika*, vol. 8, no. 2, 2022, doi: 10.23917/khif.v8i2.17488.

[4] S. Singh, G. Madaan, A. Singh, K. Sood, S. Grima, and R. Rupeika-Apoga, "The AGP model for risk management in agile I.T. projects," *Journal of Risk and Financial Management*, vol. 16, no. 2, Art. no. 129, 2023, doi: 10.3390/jrfm16020129.

[5] HM Treasury, *The Orange Book: Management of Risk, Principles and Concepts*. London, U.K.: HM Treasury, 2023. [Online]. Available: <https://assets.publishing.service.gov.uk/media/6453acadc33b460012f5e6b8/HMT_Orange_Book_May_2023.pdf>

[6] A. Paleyes, R.-G. Urma, and N. D. Lawrence, "Challenges in deploying machine learning: A survey of case studies," *ACM Computing Surveys*, vol. 55, no. 6, Art. no. 114, 2022, doi: 10.1145/3533378. [Online]. Available: <https://arxiv.org/abs/2011.09926>
