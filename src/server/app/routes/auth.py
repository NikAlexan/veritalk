"""/v0/auth: registration, sign-in, new tokens and sign-out (FR-21, NFR-9, NFR-11).

Registration asks for an email and a password only. The response of every endpoint here signs the
user in, except sign-out. Nothing here logs an email address or a password, and validation errors
do not repeat the rejected values (see app/problems.py).

Not built yet: confirming the email (the question of SR-10 in docs/07 is open), so every account
has `email_verified: false` and sees no shared reports, and the 429 limit on attempts.
"""

import uuid
from datetime import UTC, datetime
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Response
from pydantic import AfterValidator, BaseModel, ConfigDict, EmailStr, Field, StringConstraints
from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.auth import CurrentUser
from app.db import get_session
from app.models import RefreshToken, User
from app.problems import V0_PREFIX, ProblemError, problem_doc
from app.security import (
    ACCESS_TOKEN_LIFETIME,
    REFRESH_TOKEN_LIFETIME,
    create_access_token,
    hash_password,
    hash_refresh_token,
    needs_rehash,
    new_refresh_token,
    verify_password,
)

router = APIRouter(prefix=V0_PREFIX + "/auth", tags=["auth"])

SessionDep = Annotated[Session, Depends(get_session)]

MAX_EMAIL_LENGTH = 254
MIN_PASSWORD_LENGTH = 10
# Argon2 hashes any length, but a limit keeps one request from costing the server a lot.
MAX_PASSWORD_LENGTH = 128
MAX_DISPLAY_NAME_LENGTH = 50


def _normalize_email(email: str) -> str:
    if len(email) > MAX_EMAIL_LENGTH:
        raise ValueError(f"Must be at most {MAX_EMAIL_LENGTH} characters")
    return email.lower()


Email = Annotated[EmailStr, AfterValidator(_normalize_email)]


class RegisterRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: Email
    password: Annotated[str, Field(min_length=MIN_PASSWORD_LENGTH, max_length=MAX_PASSWORD_LENGTH)]
    display_name: Annotated[
        str | None,
        StringConstraints(strip_whitespace=True, min_length=1, max_length=MAX_DISPLAY_NAME_LENGTH),
        Field(description="Name that a relative sees on a shared report"),
    ] = None


class SignInRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: Email
    password: Annotated[str, Field(max_length=MAX_PASSWORD_LENGTH)]


class RefreshRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    refresh_token: str


class UserOut(BaseModel):
    id: uuid.UUID
    email: str
    email_verified: bool
    display_name: str | None
    created_at: datetime

    @classmethod
    def of(cls, user: User) -> UserOut:
        return cls(
            id=user.id,
            email=user.email,
            email_verified=user.email_verified,
            display_name=user.display_name,
            created_at=user.created_at,
        )


class SessionOut(BaseModel):
    access_token: str
    refresh_token: str = Field(description="Lives 30 days. Keep it in the app's secure storage")
    token_type: Literal["bearer"] = "bearer"
    expires_in: int = Field(description="Lifetime of the access token in seconds")
    user: UserOut


def start_session(session: Session, user: User) -> SessionOut:
    """Issues an access token and a new refresh token for the user, and commits."""
    # Signed first: without JWT_SECRET this fails before anything is saved.
    access_token = create_access_token(user.id)
    refresh_token = new_refresh_token()
    session.add(
        RefreshToken(
            user_id=user.id,
            token_hash=hash_refresh_token(refresh_token),
            expires_at=datetime.now(UTC) + REFRESH_TOKEN_LIFETIME,
        )
    )
    session.commit()
    return SessionOut(
        access_token=access_token,
        refresh_token=refresh_token,
        expires_in=int(ACCESS_TOKEN_LIFETIME.total_seconds()),
        user=UserOut.of(user),
    )


INVALID_CREDENTIALS = ProblemError(401, "invalid_credentials", "Wrong email or password")
INVALID_REFRESH_TOKEN = ProblemError(401, "invalid_refresh_token", "Session expired")


@router.post(
    "/register",
    status_code=201,
    responses={
        409: problem_doc("An account with this email already exists"),
        422: problem_doc("The request does not match the schema"),
    },
)
def register(body: RegisterRequest, session: SessionDep) -> SessionOut:
    """Creates an account and signs the new user in."""
    user = User(
        email=body.email,
        password_hash=hash_password(body.password),
        display_name=body.display_name,
    )
    session.add(user)
    try:
        session.flush()
    except IntegrityError:
        session.rollback()
        raise ProblemError(409, "email_taken", "Email already registered") from None
    return start_session(session, user)


@router.post(
    "/sign-in",
    responses={
        401: problem_doc("Wrong email or password. The response does not say which one"),
        422: problem_doc("The request does not match the schema"),
    },
)
def sign_in(body: SignInRequest, session: SessionDep) -> SessionOut:
    user = session.scalar(select(User).where(User.email == body.email))
    # verify_password takes as long without an account, so the time does not reveal one.
    if not verify_password(user.password_hash if user else None, body.password):
        raise INVALID_CREDENTIALS
    assert user is not None
    if needs_rehash(user.password_hash):
        user.password_hash = hash_password(body.password)
    return start_session(session, user)


@router.post(
    "/refresh",
    responses={401: problem_doc("The refresh token is unknown, expired or revoked")},
)
def refresh(body: RefreshRequest, session: SessionDep) -> SessionOut:
    """Exchanges a refresh token for new tokens. The old refresh token stops working."""
    now = datetime.now(UTC)
    # The row is locked, so two requests with the same token cannot both get new tokens.
    token = session.scalar(
        select(RefreshToken)
        .where(RefreshToken.token_hash == hash_refresh_token(body.refresh_token))
        .with_for_update()
    )
    if token is None:
        raise INVALID_REFRESH_TOKEN
    if token.rotated_at is not None:
        # A token that was already exchanged is used again: someone may have copied it. Every
        # session of this user is closed, so the copy stops working too.
        session.execute(
            update(RefreshToken)
            .where(RefreshToken.user_id == token.user_id, RefreshToken.revoked_at.is_(None))
            .values(revoked_at=now)
        )
        session.commit()
        raise INVALID_REFRESH_TOKEN
    if token.revoked_at is not None or token.expires_at <= now:
        raise INVALID_REFRESH_TOKEN

    token.rotated_at = now
    user = session.get(User, token.user_id)
    assert user is not None  # the token row is deleted together with the user
    return start_session(session, user)


@router.post(
    "/sign-out",
    status_code=204,
    responses={401: problem_doc("The token is missing, malformed or expired")},
)
def sign_out(body: RefreshRequest, user: CurrentUser, session: SessionDep) -> Response:
    """Revokes the refresh token of this session. An unknown token changes nothing."""
    session.execute(
        update(RefreshToken)
        .where(
            RefreshToken.token_hash == hash_refresh_token(body.refresh_token),
            RefreshToken.user_id == user.id,
            RefreshToken.rotated_at.is_(None),
            RefreshToken.revoked_at.is_(None),
        )
        .values(revoked_at=datetime.now(UTC))
    )
    session.commit()
    return Response(status_code=204)
