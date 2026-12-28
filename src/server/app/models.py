"""Database tables. There is no column for the text of a dialogue."""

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
    false,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


class Base(DeclarativeBase):
    pass


class Report(Base):
    """The result of one analysis, saved because the user gave storage consent (FR-15).

    It keeps the level, the findings with their phrases and speaker marks, the languages, the
    versions that produced it and the date. Not the dialogue, and not where the phrases were in it
    (RD-2).
    """

    __tablename__ = "reports"
    __table_args__ = (
        CheckConstraint("level IN ('none', 'low', 'moderate', 'high')", name="ck_reports_level"),
        # The list of a user's reports is read newest first.
        Index("ix_reports_user_created", "user_id", "created_at", "id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    # The owner. Deleting the account deletes their reports (FR-17).
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    # One of: none, low, moderate, high.
    level: Mapped[str] = mapped_column(String(16))
    # ru, kk or both, in that order.
    languages: Mapped[list[str]] = mapped_column(ARRAY(String(2)))
    # Which analyzer produced the report, so that results can be traced to a model version.
    model_version: Mapped[str] = mapped_column(String(64))
    taxonomy_version: Mapped[str] = mapped_column(String(16))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    findings: Mapped[list[ReportFinding]] = relationship(
        back_populates="report", cascade="all, delete-orphan", order_by="ReportFinding.id"
    )
    shares: Mapped[list[Share]] = relationship(
        back_populates="report", cascade="all, delete-orphan", passive_deletes=True
    )


class ReportFinding(Base):
    """A risk indicator or a protective factor of a report, with its supporting phrase."""

    __tablename__ = "report_findings"
    __table_args__ = (
        CheckConstraint("kind IN ('risk', 'protective')", name="ck_report_findings_kind"),
        CheckConstraint("speaker IN ('user', 'other')", name="ck_report_findings_speaker"),
    )

    # Grows in the order of the findings, so they are read back in that order.
    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    report_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("reports.id", ondelete="CASCADE"), index=True
    )
    # risk: a risk indicator. protective: a protective factor.
    kind: Mapped[str] = mapped_column(String(16))
    # Code from the taxonomy (docs/12-taxonomy.md).
    type: Mapped[str] = mapped_column(String(32))
    # Who said the phrase: user or other.
    speaker: Mapped[str] = mapped_column(String(8))
    # Only the phrase, at most 300 characters, never the rest of its utterance (RD-2).
    phrase: Mapped[str] = mapped_column(String(300))
    unclear: Mapped[bool] = mapped_column(Boolean)
    # Only for past_attempt.
    recent: Mapped[bool | None] = mapped_column(Boolean)

    report: Mapped[Report] = relationship(back_populates="findings")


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


class Share(Base):
    """A report shared with a relative, by the email address that the owner entered (VRT-50).

    The share keeps the email, not an account, so that sharing does not reveal whether an account
    has this email. It shows only for an account that has confirmed this email, also one registered
    later. Closing access keeps the row with `revoked_at`, so that the relative gets 403
    `access_closed` rather than 404 (FR-19). Deleting the report deletes its shares (FR-17).
    """

    __tablename__ = "shares"
    __table_args__ = (
        # One open share per report and email. A closed share does not stop sharing again.
        Index(
            "uq_shares_open",
            "report_id",
            "recipient_email",
            unique=True,
            postgresql_where=text("revoked_at IS NULL"),
        ),
        # The relative's list of shared reports, newest first.
        Index("ix_shares_recipient_created", "recipient_email", "created_at", "id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    report_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("reports.id", ondelete="CASCADE"))
    # Kept in lower case, as users.email, so that it is compared without regard to letter case.
    recipient_email: Mapped[str] = mapped_column(String(254))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    # Set when the owner closes access.
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    report: Mapped[Report] = relationship(back_populates="shares")
