"""/v0/consents: the state of both consents, and giving or withdrawing one (FR-1, FR-2, FR-15).

Every change adds a row with the version of the consent text that the user saw and the time, so
the history stays. A change takes effect on the next request: app/consent.py reads the newest row
each time.
"""

from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy.orm import Session

from app.auth import CurrentUser
from app.consent import Scope, current_consents
from app.db import get_session
from app.models import ConsentChange
from app.problems import V0_PREFIX, problem_doc

router = APIRouter(prefix=V0_PREFIX + "/consents", tags=["consent"])

SessionDep = Annotated[Session, Depends(get_session)]

UNAUTHORIZED_DOC = {401: problem_doc("The token is missing, malformed or expired")}

MAX_TEXT_VERSION_LENGTH = 32


class ConsentChangeRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    granted: bool
    text_version: Annotated[
        str,
        Field(
            min_length=1,
            max_length=MAX_TEXT_VERSION_LENGTH,
            description="Version of the consent text shown to the user",
        ),
    ]


class ConsentState(BaseModel):
    granted: bool
    # Null if the user never changed this consent.
    text_version: str | None
    changed_at: datetime | None

    @classmethod
    def of(cls, change: ConsentChange | None) -> ConsentState:
        if change is None:
            return cls(granted=False, text_version=None, changed_at=None)
        return cls(
            granted=change.granted,
            text_version=change.text_version,
            changed_at=change.changed_at,
        )


class Consents(BaseModel):
    analysis: ConsentState
    storage: ConsentState


def _consents(session: Session, user: CurrentUser) -> Consents:
    current = current_consents(session, user.id)
    return Consents(
        analysis=ConsentState.of(current["analysis"]),
        storage=ConsentState.of(current["storage"]),
    )


@router.get("", responses=UNAUTHORIZED_DOC)
def get_consents(user: CurrentUser, session: SessionDep) -> Consents:
    """Both consents are off for a new user (FR-2)."""
    return _consents(session, user)


@router.put(
    "/{scope}",
    responses={**UNAUTHORIZED_DOC, 422: problem_doc("The request does not match the schema")},
)
def set_consent(
    scope: Scope, change: ConsentChangeRequest, user: CurrentUser, session: SessionDep
) -> Consents:
    """Gives or withdraws one consent and answers with both. Withdrawing analysis consent makes the
    next analysis request fail with 403. Withdrawing storage consent stops new reports from being
    saved; reports saved earlier stay until the user deletes them."""
    session.add(
        ConsentChange(
            user_id=user.id,
            scope=scope,
            granted=change.granted,
            text_version=change.text_version,
        )
    )
    session.commit()
    return _consents(session, user)
