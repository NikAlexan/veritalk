"""Password hashing and the tokens of a signed-in session.

- Passwords are hashed with Argon2id (argon2-cffi defaults, RFC 9106). Only the hash is stored.
- The access token is a JWT signed with HS256 that lives 15 minutes (P). It names the user and
  nothing else, so it holds no personal data.
- The refresh token is a random string that lives 30 days (P). The database keeps only its SHA-256
  hash, so a copy of the database cannot be used to sign in.
"""

import hashlib
import secrets
import uuid
from datetime import UTC, datetime, timedelta
from functools import cache

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError

from app.config import jwt_secret

ACCESS_TOKEN_LIFETIME = timedelta(minutes=15)
REFRESH_TOKEN_LIFETIME = timedelta(days=30)

JWT_ALGORITHM = "HS256"
JWT_ISSUER = "veritalk"
ACCESS_TOKEN_TYPE = "access"

_hasher = PasswordHasher()


def hash_password(password: str) -> str:
    return _hasher.hash(password)


@cache
def _dummy_hash() -> str:
    return _hasher.hash(secrets.token_urlsafe(16))


def verify_password(password_hash: str | None, password: str) -> bool:
    """Checks a password. With no hash it still spends the same time, so that the response time
    does not tell whether an account exists."""
    try:
        _hasher.verify(password_hash or _dummy_hash(), password)
    except VerificationError, InvalidHashError:
        return False
    return password_hash is not None


def needs_rehash(password_hash: str) -> bool:
    """True when the hash was made with weaker parameters than the current ones."""
    return _hasher.check_needs_rehash(password_hash)


def create_access_token(user_id: uuid.UUID, now: datetime | None = None) -> str:
    now = now or datetime.now(UTC)
    claims = {
        "sub": str(user_id),
        "iss": JWT_ISSUER,
        "typ": ACCESS_TOKEN_TYPE,
        "iat": now,
        "exp": now + ACCESS_TOKEN_LIFETIME,
    }
    return jwt.encode(claims, jwt_secret(), algorithm=JWT_ALGORITHM)


def read_access_token(token: str) -> uuid.UUID | None:
    """The user id of a valid access token, or None if it is malformed, forged or expired."""
    try:
        claims = jwt.decode(
            token,
            jwt_secret(),
            algorithms=[JWT_ALGORITHM],
            issuer=JWT_ISSUER,
            options={"require": ["sub", "iss", "exp", "iat"]},
        )
        if claims.get("typ") != ACCESS_TOKEN_TYPE:
            return None
        return uuid.UUID(claims["sub"])
    except jwt.InvalidTokenError, ValueError, TypeError:
        return None


def new_refresh_token() -> str:
    return secrets.token_urlsafe(32)


def hash_refresh_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()
