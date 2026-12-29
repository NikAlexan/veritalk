"""Creates the FastAPI application and connects the routes."""

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.problems import V0_PREFIX, ProblemError, problem_error, validation_problem
from app.routes import account, analyses, analyze, auth, consents, health, reports, shares

app = FastAPI(title="VeriTalk API", version="0.1.0")
app.include_router(health.router)
app.include_router(analyze.router)
app.include_router(reports.router)
app.include_router(auth.router)
app.include_router(account.router)
app.include_router(consents.router)
app.include_router(analyses.router)
app.include_router(shares.router)
app.include_router(shares.shared_router)

app.add_exception_handler(ProblemError, problem_error)


@app.exception_handler(RequestValidationError)
async def validation_error(request: Request, exc: RequestValidationError) -> JSONResponse:
    # FastAPI's default answer repeats the rejected input, which here would be the dialogue text.
    # This answer keeps only where the problem is and what it is.
    if request.url.path.startswith(V0_PREFIX + "/"):
        # The v0 contract answers in the Problem Details format (api/openapi.yaml).
        return validation_problem(exc)
    errors = [{"loc": e["loc"], "type": e["type"], "msg": e["msg"]} for e in exc.errors()]
    return JSONResponse(status_code=422, content={"detail": errors})
