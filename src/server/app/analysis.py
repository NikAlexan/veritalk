"""The fixed interface between the API and the risk analyzer.

The API only knows this interface: text goes in, a risk level and evidence phrases come out.
That is why the stub below can later be replaced by the keyword baseline (VRT-43) and then by the
trained model without changing the endpoint or the mobile app.
"""

from dataclasses import dataclass, field
from enum import StrEnum
from typing import Protocol

# Version of the taxonomy whose codes and level rules the analysis follows (docs/12-taxonomy.md).
TAXONOMY_VERSION = "1.0"

# Codes of taxonomy v1, as in api/openapi.yaml (RiskIndicatorType, ProtectiveFactorType).
RISK_INDICATOR_TYPES = frozenset(
    {
        "desire_to_die",
        "suicidal_ideation",
        "preparation",
        "past_attempt",
        "farewell",
        "acute_crisis",
        "hopelessness",
        "burdensomeness",
        "isolation",
    }
)
PROTECTIVE_FACTOR_TYPES = frozenset({"reasons_for_living", "help_seeking", "support"})


class RiskLevel(StrEnum):
    NONE = "none"
    LOW = "low"
    MODERATE = "moderate"
    HIGH = "high"


@dataclass(frozen=True)
class Finding:
    """A risk indicator or a protective factor with the phrase that supports it.

    POST /v0/analyses finds the phrase in the utterances to give its speaker and position, so the
    phrase must be word for word from one utterance (FR-11).
    """

    # A code from RISK_INDICATOR_TYPES or PROTECTIVE_FACTOR_TYPES.
    type: str
    phrase: str
    # The meaning stayed unclear from the context (taxonomy, General Rule 5).
    unclear: bool = False
    # Only for past_attempt: True if the attempt was within the last three months.
    recent: bool | None = None


@dataclass(frozen=True)
class AnalysisResult:
    level: RiskLevel
    # Short phrases from the text that support the level. Empty when nothing was found.
    # POST /analyze returns them.
    evidence: tuple[str, ...]
    # Which analyzer produced the result, so that a report can be traced to it.
    model_version: str
    # Findings with taxonomy codes. POST /v0/analyses returns and saves them. Empty when nothing
    # was found, and for analyzers that only give evidence phrases.
    findings: tuple[Finding, ...] = field(default=())


class Analyzer(Protocol):
    def analyze(self, text: str) -> AnalysisResult: ...


class StubAnalyzer:
    """Placeholder that finds nothing. Replace it with the keyword baseline (VRT-43)."""

    def analyze(self, text: str) -> AnalysisResult:
        return AnalysisResult(level=RiskLevel.NONE, evidence=(), model_version="stub-0")


def get_analyzer() -> Analyzer:
    """FastAPI dependency. Tests replace it with a fake analyzer."""
    return StubAnalyzer()
