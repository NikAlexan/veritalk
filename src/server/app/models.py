"""Database tables. Only reports are stored: there is no column for the text of a dialogue."""

import uuid
from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, String, Text, func
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


class Base(DeclarativeBase):
    pass


class Report(Base):
    """The result of one analysis that the user chose to save."""

    __tablename__ = "reports"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    # One of: none, low, moderate, high.
    risk_level: Mapped[str] = mapped_column(String(16))
    # Which analyzer produced the report, so that results can be traced to a model version.
    model_version: Mapped[str] = mapped_column(String(64))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    evidence: Mapped[list[EvidencePhrase]] = relationship(
        back_populates="report", cascade="all, delete-orphan", order_by="EvidencePhrase.id"
    )


class EvidencePhrase(Base):
    """A short phrase from the dialogue that supports the risk level. Only phrases are kept."""

    __tablename__ = "evidence_phrases"

    id: Mapped[int] = mapped_column(primary_key=True)
    report_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("reports.id", ondelete="CASCADE"))
    phrase: Mapped[str] = mapped_column(Text)
    # Indicator from the taxonomy (VRT-26). Empty until the taxonomy and the model exist.
    indicator: Mapped[str | None] = mapped_column(String(64))

    report: Mapped[Report] = relationship(back_populates="evidence")
