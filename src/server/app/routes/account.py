"""/v0/me: the signed-in user and deletion of the account (FR-17)."""

from typing import Annotated

from fastapi import APIRouter, Depends, Response
from sqlalchemy import delete
from sqlalchemy.orm import Session

from app.auth import CurrentUser
from app.db import get_session
from app.models import User
from app.problems import V0_PREFIX, problem_doc
from app.routes.auth import UserOut

router = APIRouter(prefix=V0_PREFIX + "/me", tags=["account"])

UNAUTHORIZED_DOC = {401: problem_doc("The token is missing, malformed or expired")}


@router.get("", responses=UNAUTHORIZED_DOC)
def get_me(user: CurrentUser) -> UserOut:
    return UserOut.of(user)


@router.delete("", status_code=204, responses=UNAUTHORIZED_DOC)
def delete_account(
    user: CurrentUser, session: Annotated[Session, Depends(get_session)]
) -> Response:
    """Deletes the user. The database deletes their sessions and every consent record with them,
    so every refresh token stops working, and an access token of a deleted account gets 401.

    Reports are not linked to users yet. Reports and shares are deleted here when they are
    (VRT-55, VRT-56).
    """
    session.execute(delete(User).where(User.id == user.id))
    session.commit()
    return Response(status_code=204)
