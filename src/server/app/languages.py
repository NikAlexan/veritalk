"""Which of the supported languages a dialogue is in: Russian (ru), Kazakh (kk) or both.

This is a rule on letters, a placeholder until the analysis model identifies the languages:

- an utterance with a letter that only the Kazakh alphabet has (ә, ғ, қ, ң, ө, ұ, ү, һ, і) is
  Kazakh;
- any other utterance with Cyrillic letters is Russian;
- an utterance without Cyrillic letters, such as one in Latin script or only digits, counts for
  neither.

So a Kazakh utterance written without those letters counts as Russian, and a dialogue in another
Cyrillic language counts as Russian. A dialogue in which no utterance counts gets 422
`unsupported_language` from POST /v0/analyses.
"""

from collections.abc import Iterable

KAZAKH_LETTERS = frozenset("әғқңөұүһіӘҒҚҢӨҰҮҺІ")


def _is_cyrillic(char: str) -> bool:
    return "\u0400" <= char <= "\u04ff"


def utterance_language(text: str) -> str | None:
    if any(char in KAZAKH_LETTERS for char in text):
        return "kk"
    if any(_is_cyrillic(char) for char in text):
        return "ru"
    return None


def detect_languages(texts: Iterable[str]) -> list[str]:
    """The languages of the dialogue, Russian first. Empty if none of them is found."""
    found = {utterance_language(text) for text in texts}
    return [language for language in ("ru", "kk") if language in found]
