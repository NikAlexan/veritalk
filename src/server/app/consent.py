"""The user's consents for analysis and for report storage (FR-1, FR-2, FR-15).

Both consents are off until the user gives them. An endpoint that analyses a text takes
`AnalysisConsent` instead of `CurrentUser`:

    from app.consent import AnalysisConsent

    @router.post("/v0/analyses")
    def analyse(user: AnalysisConsent): ...

Without analysis consent it answers 403 `consent_required`, before the text is looked at. An
endpoint that saves a report asks `has_consent(session, user.id, "storage")` and does not save
when the answer is False; that is not an error (FR-15).
"""

import uuid
from typing import Annotated, Literal

from fastapi import Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import CurrentUser
from app.db import get_session
from app.models import ConsentChange, User
from app.problems import ProblemError

Scope = Literal["analysis", "storage"]
SCOPES: tuple[Scope, ...] = ("analysis", "storage")

CONSENT_REQUIRED = ProblemError(403, "consent_required", "Consent to analysis is required")


def _newest_change(session: Session, user_id: uuid.UUID, scope: Scope) -> ConsentChange | None:
    return session.scalar(
        select(ConsentChange)
        .where(ConsentChange.user_id == user_id, ConsentChange.scope == scope)
        .order_by(ConsentChange.id.desc())
        .limit(1)
    )


def current_consents(session: Session, user_id: uuid.UUID) -> dict[str, ConsentChange | None]:
    """The newest change of each consent, or None for a consent that the user never changed."""
    return {scope: _newest_change(session, user_id, scope) for scope in SCOPES}


def has_consent(session: Session, user_id: uuid.UUID, scope: Scope) -> bool:
    newest = _newest_change(session, user_id, scope)
    return newest is not None and newest.granted


def require_analysis_consent(
    user: CurrentUser, session: Annotated[Session, Depends(get_session)]
) -> User:
    if not has_consent(session, user.id, "analysis"):
        raise CONSENT_REQUIRED
    return user


AnalysisConsent = Annotated[User, Depends(require_analysis_consent)]
