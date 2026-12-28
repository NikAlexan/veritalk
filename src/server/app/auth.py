"""Dependency for endpoints that need a signed-in user.

    from app.auth import CurrentUser

    @router.get("/v0/something")
    def something(user: CurrentUser): ...

A missing, malformed, forged or expired token, or a token of a deleted account, gets 401
`unauthorized` (NFR-9).
"""

from typing import Annotated

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.db import get_session
from app.models import User
from app.problems import UNAUTHORIZED
from app.security import read_access_token

# auto_error=False: without a token FastAPI would answer 403 in its own format.
_bearer = HTTPBearer(auto_error=False, description="Access token from /v0/auth")


def current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
    session: Annotated[Session, Depends(get_session)],
) -> User:
    if credentials is None:
        raise UNAUTHORIZED
    user_id = read_access_token(credentials.credentials)
    if user_id is None:
        raise UNAUTHORIZED
    user = session.get(User, user_id)
    if user is None:
        raise UNAUTHORIZED
    return user


CurrentUser = Annotated[User, Depends(current_user)]
