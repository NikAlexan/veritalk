"""Settings that come from environment variables, so that no password is written in the code."""

import os


def database_url() -> str:
    url = os.environ.get("DATABASE_URL")
    if not url:
        raise RuntimeError(
            "DATABASE_URL is not set, for example postgresql+psycopg://user:password@localhost/veritalk"
        )
    return url


# The secret must be long enough that it cannot be guessed (RFC 7518 asks for 256 bits for HS256).
MIN_JWT_SECRET_LENGTH = 32


def jwt_secret() -> str:
    """The key that signs access tokens. Anyone who has it can sign in as any user."""
    secret = os.environ.get("JWT_SECRET", "")
    if len(secret) < MIN_JWT_SECRET_LENGTH:
        raise RuntimeError(
            f"JWT_SECRET must be set to at least {MIN_JWT_SECRET_LENGTH} random characters, "
            "for example the output of: openssl rand -hex 32"
        )
    return secret
