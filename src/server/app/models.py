"""Database tables. There is no column for the text of a dialogue.

Reports are not linked to users yet: the prototype /reports endpoints work without sign-in.
"""

import uuid
from datetime import datetime

from sqlalchemy import (
    BigInteger,
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    String,
    Text,
    false,
    func,
)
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


class User(Base):
    """A VeriTalk account. Registration asks for an email and a password only (NFR-11)."""

    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    # Kept in lower case, so that one address cannot be registered twice in different cases.
    email: Mapped[str] = mapped_column(String(254), unique=True)
    # Argon2id hash with its own salt and parameters. The password itself is never stored.
    password_hash: Mapped[str] = mapped_column(String(255))
    # The name that a relative sees on a shared report. Optional.
    display_name: Mapped[str | None] = mapped_column(String(50))
    # False until the user confirms the email with a code. Confirmation is not built yet (SR-10).
    email_verified: Mapped[bool] = mapped_column(Boolean, server_default=false())
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class RefreshToken(Base):
    """One signed-in session. Only a SHA-256 hash of the token is stored, never the token."""

    __tablename__ = "refresh_tokens"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    # Set when the token was exchanged for a new one by POST /v0/auth/refresh.
    rotated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # Set on sign-out, and for every session when an exchanged token is used again.
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class ConsentChange(Base):
    """One change of one consent: given or withdrawn, with the version of the consent text that the
    user saw and the time (FR-2). Rows are only added, so the history of every change stays. The
    current state of a consent is its newest row; without rows the consent is off.
    """

    __tablename__ = "consent_changes"
    __table_args__ = (
        CheckConstraint("scope IN ('analysis', 'storage')", name="ck_consent_changes_scope"),
        Index("ix_consent_changes_user_scope", "user_id", "scope", "id"),
    )

    # Grows with every change, so the newest row of a consent is the one with the largest id even
    # when two changes have the same time.
    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    # analysis: the server may analyse texts. storage: the server may save reports.
    scope: Mapped[str] = mapped_column(String(16))
    granted: Mapped[bool] = mapped_column(Boolean)
    text_version: Mapped[str] = mapped_column(String(32))
    changed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
