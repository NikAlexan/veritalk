"""Errors of the v0 API in the Problem Details format (RFC 9457) with a stable `code`.

The contract (api/openapi.yaml) lists the codes. The app shows its own wording for each code, so
`title` is a short English description for developers.
"""

from fastapi import Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

PROBLEM_JSON = "application/problem+json"

# The prefix of the v0 contract. The prototype endpoint POST /analyze has none.
V0_PREFIX = "/v0"


class ProblemError(Exception):
    """Raised in a v0 endpoint to answer with a Problem Details body."""

    def __init__(
        self,
        status: int,
        code: str,
        title: str,
        headers: dict[str, str] | None = None,
        **extra: object,
    ):
        self.status = status
        self.code = code
        self.title = title
        self.headers = headers
        # Further members of the body, such as `limit` for text_too_long.
        self.extra = extra


def problem_response(
    status: int,
    code: str,
    title: str,
    headers: dict[str, str] | None = None,
    **extra: object,
) -> JSONResponse:
    content = {"type": "about:blank", "title": title, "status": status, "code": code, **extra}
    return JSONResponse(
        status_code=status, content=content, media_type=PROBLEM_JSON, headers=headers
    )


async def problem_error(request: Request, exc: ProblemError) -> JSONResponse:
    return problem_response(exc.status, exc.code, exc.title, exc.headers, **exc.extra)


def validation_problem(exc: RequestValidationError) -> JSONResponse:
    """422 `validation_error` with one entry per field. The rejected values are not repeated."""
    errors = []
    for error in exc.errors():
        # The first part says where the field is (body, query...). The app only needs the field.
        location = [str(part) for part in error["loc"][1:]] or [str(error["loc"][0])]
        errors.append({"field": ".".join(location), "message": error["msg"]})
    return problem_response(422, "validation_error", "Invalid request", errors=errors)


UNAUTHORIZED = ProblemError(
    401, "unauthorized", "Sign-in required", headers={"WWW-Authenticate": "Bearer"}
)


def problem_doc(description: str) -> dict:
    """An entry for the `responses` of a route, so that /docs shows the Problem Details body."""
    return {"description": description, "content": {PROBLEM_JSON: {}}}


NOT_FOUND = ProblemError(404, "not_found", "Not found")
