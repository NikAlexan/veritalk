"""Creates the FastAPI application and connects the routes."""

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.routes import analyze, health, reports

app = FastAPI(title="VeriTalk API", version="0.1.0")
app.include_router(health.router)
app.include_router(analyze.router)
app.include_router(reports.router)


@app.exception_handler(RequestValidationError)
async def validation_error(request: Request, exc: RequestValidationError) -> JSONResponse:
    # FastAPI's default answer repeats the rejected input, which here would be the dialogue text.
    # This answer keeps only where the problem is and what it is.
    errors = [{"loc": e["loc"], "type": e["type"], "msg": e["msg"]} for e in exc.errors()]
    return JSONResponse(status_code=422, content={"detail": errors})
