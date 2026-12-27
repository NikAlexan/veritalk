"""The fixed interface between the API and the risk analyzer.

The API only knows this interface: text goes in, a risk level and evidence phrases come out.
That is why the stub below can later be replaced by the keyword baseline (VRT-43) and then by the
trained model without changing the endpoint or the mobile app.
"""

from dataclasses import dataclass
from enum import StrEnum
from typing import Protocol


class RiskLevel(StrEnum):
    NONE = "none"
    LOW = "low"
    MODERATE = "moderate"
    HIGH = "high"


@dataclass(frozen=True)
class AnalysisResult:
    level: RiskLevel
    # Short phrases from the text that support the level. Empty when nothing was found.
    evidence: tuple[str, ...]
    # Which analyzer produced the result, so that a report can be traced to it.
    model_version: str


class Analyzer(Protocol):
    def analyze(self, text: str) -> AnalysisResult: ...


class StubAnalyzer:
    """Placeholder that finds nothing. Replace it with the keyword baseline (VRT-43)."""

    def analyze(self, text: str) -> AnalysisResult:
        return AnalysisResult(level=RiskLevel.NONE, evidence=(), model_version="stub-0")


def get_analyzer() -> Analyzer:
    """FastAPI dependency. Tests replace it with a fake analyzer."""
    return StubAnalyzer()
