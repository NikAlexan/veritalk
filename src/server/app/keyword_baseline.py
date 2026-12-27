"""Keyword baseline (VRT-43): finds phrases from app/keyword_lists.py and applies the level rules.

It is the simple opponent that the trained model has to beat (MR-1, MR-2). It does not understand
context: irony, a film plot or a rare wording will mislead it.
"""

import re
from dataclasses import dataclass

from app.analysis import AnalysisResult, RiskLevel
from app.keyword_lists import PROTECTIVE, RISK, VERSION

HIGH_TYPES = {
    "desire_to_die",
    "suicidal_ideation",
    "preparation",
    "farewell",
    "acute_crisis",
}
STATE_TYPES = {"hopelessness", "burdensomeness", "isolation"}

SENTENCE = re.compile(r"[^.!?…\n]+[.!?…]*")
# "Я:", "Мама:" or "Он (брат):" at the start of a line.
SPEAKER = re.compile(r"^\s*[\w ()-]{1,30}:\s*", re.MULTILINE)
YES = re.compile(r"\W*(да|ага|угу|иә|ия)\b", re.IGNORECASE)
SUICIDE_QUESTION = re.compile(
    r"самоубийств|покончить|убить себя|умереть|қол жұмса|өлтір|өлгің|өлуді|өлмек", re.IGNORECASE
)
NEGATION = re.compile(r"\b(не|нет|никогда|без)\s+(\w+\s+){0,2}$", re.IGNORECASE)
RECENT = re.compile(
    r"\b(вчера|позавчера|сегодня|на прошлой неделе|на днях|недел\w+ назад|месяц назад"
    r"|кеше|бүгін|өткен аптада|апта бұрын|бір ай бұрын)\b",
    re.IGNORECASE,
)
FIRST_PERSON = re.compile(
    r"\b(я|мне|меня|мной|себя|мен|маған|мені|менің|\w*өзім\w*)\b", re.IGNORECASE
)
OTHER_PERSON = re.compile(
    r"\b(он|она|они|его|её|ему|ей|брат|сестра|друг|подруга|геро\w+|фильм\w*|книг\w+|сериал\w*"
    r"|ол|оның|олар|кино\w*|кітап\w*|кейіпкер\w*)\b",
    re.IGNORECASE,
)


def compile_phrase(phrase: str) -> re.Pattern[str]:
    parts = []
    for word in phrase.replace(",", "").split():
        if word == "..":
            parts.append(r"(?:\W+\w+){0,3}?")
        else:
            word = re.escape(word.rstrip("*")).replace("ё", "е").replace("е", "[её]") + (
                r"\w*" if word.endswith("*") else ""
            )
            parts.append((r"\W+" if parts else "") + word)
    return re.compile(rf"\b{''.join(parts)}\b", re.IGNORECASE)


PATTERNS = [
    (kind, compile_phrase(phrase))
    for kind, phrases in {**RISK, **PROTECTIVE}.items()
    for phrase in phrases
]


@dataclass(frozen=True)
class Finding:
    type: str  # code from the taxonomy
    phrase: str  # word for word from the text
    start: int
    recent: bool = False


def find(text: str) -> list[Finding]:
    """All findings, in the order of the text."""
    # Speaker names are replaced by spaces, so that positions stay the same.
    clean = SPEAKER.sub(lambda match: " " * len(match[0]), text)
    findings = []
    after_question = False
    for sentence in SENTENCE.finditer(clean):
        words = sentence[0]
        if not words.strip():
            continue
        if after_question and (yes := YES.match(words)):
            findings.append(Finding("suicidal_ideation", yes[1], sentence.start() + yes.start(1)))
        # A question is not a sign, but "yes" to a question about suicide is.
        after_question = "?" in words and bool(SUICIDE_QUESTION.search(words))
        if "?" not in words:
            findings += find_in_sentence(words, sentence.start(), text)
    return sorted(remove_overlaps(findings), key=lambda finding: finding.start)


def find_in_sentence(words: str, offset: int, text: str) -> list[Finding]:
    about_other = OTHER_PERSON.search(words) and not FIRST_PERSON.search(words)
    findings = []
    for kind, pattern in PATTERNS:
        for match in pattern.finditer(words):
            if kind in HIGH_TYPES | {"past_attempt"}:
                if about_other or NEGATION.search(words[: match.start()]):
                    continue
            start = offset + match.start()
            phrase = text[start : offset + match.end()]
            recent = kind == "past_attempt" and bool(RECENT.search(words))
            findings.append(Finding(kind, phrase, start, recent))
    return findings


def remove_overlaps(findings: list[Finding]) -> list[Finding]:
    """Keeps the longest phrase of each type, and an attempt instead of a thought."""
    kept: list[Finding] = []
    order = {"past_attempt": 0}
    for finding in sorted(findings, key=lambda f: (order.get(f.type, 1), -len(f.phrase))):
        same = {finding.type}
        if finding.type == "suicidal_ideation":
            same.add("past_attempt")
        end = finding.start + len(finding.phrase)
        if not any(
            other.type in same
            and finding.start < other.start + len(other.phrase)
            and other.start < end
            for other in kept
        ):
            kept.append(finding)
    return kept


def level_of(findings: list[Finding]) -> RiskLevel:
    """The level rules of docs/12-taxonomy.md, Section V. Protective factors never change it."""
    types = {finding.type for finding in findings}
    if types & HIGH_TYPES or any(f.type == "past_attempt" and f.recent for f in findings):
        return RiskLevel.HIGH
    if "past_attempt" in types or len(types & STATE_TYPES) >= 2:
        return RiskLevel.MODERATE
    return RiskLevel.LOW if types & STATE_TYPES else RiskLevel.NONE


class KeywordAnalyzer:
    """Implements the Analyzer interface of app/analysis.py."""

    def analyze(self, text: str) -> AnalysisResult:
        findings = find(text)
        phrases = dict.fromkeys(finding.phrase for finding in findings if finding.type in RISK)
        return AnalysisResult(
            level=level_of(findings), evidence=tuple(phrases), model_version=VERSION
        )
