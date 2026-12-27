"""Settings that come from environment variables, so that no password is written in the code."""

import os


def database_url() -> str:
    url = os.environ.get("DATABASE_URL")
    if not url:
        raise RuntimeError(
            "DATABASE_URL is not set, for example postgresql+psycopg://user:password@localhost/veritalk"
        )
    return url
