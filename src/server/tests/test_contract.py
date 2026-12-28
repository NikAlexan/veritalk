"""Tests of the contract check (VRT-49): the server's routes are all in api/openapi.yaml, and the
check fails on a response that the contract does not describe."""

import json

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.main import app
from tests.contract import (
    ContractError,
    check_response,
    check_routes,
    is_prototype_route,
    load_contract,
)

# A small contract in the same shape as api/openapi.yaml.
SAMPLE = load_contract(
    """
openapi: 3.1.0
info: {title: Sample, version: "0"}
servers:
  - url: https://api.example/v0
paths:
  /things/{thingId}:
    get:
      responses:
        '200':
          description: The thing
          content:
            application/json:
              schema: {$ref: '#/components/schemas/Thing'}
        '404': {$ref: '#/components/responses/NotFound'}
    delete:
      responses:
        '204': {description: Deleted}
  /things/latest:
    get:
      responses:
        '200':
          description: The latest thing, given as a name only
          content:
            application/json:
              schema: {type: object, required: [name], properties: {name: {type: string}}}
components:
  responses:
    NotFound:
      description: Not found
      content:
        application/problem+json:
          schema: {$ref: '#/components/schemas/Problem'}
  schemas:
    Thing:
      type: object
      required: [id, size]
      properties:
        id: {type: string, format: uuid}
        size: {type: integer, minimum: 0}
        created_at: {type: string, format: date-time}
    Problem:
      type: object
      required: [code]
      properties:
        code: {type: string, enum: [not_found]}
"""
)

THING_ID = "6f1c1d2e-8a8b-4c2d-9e7f-0a1b2c3d4e5f"
JSON = "application/json"


def check(method, path, status, body, content_type=JSON):
    raw = b"" if body is None else json.dumps(body).encode()
    check_response(method, path, status, content_type, raw, contract=SAMPLE)


def test_every_server_route_is_in_the_contract():
    assert check_routes(app.openapi()) == []


def test_a_route_missing_from_the_contract_is_found():
    extra = FastAPI()

    @extra.get("/reports/{report_id}/export")
    def export(report_id: str) -> dict:
        return {}

    assert check_routes(extra.openapi()) == ["GET /reports/{report_id}/export"]


@pytest.mark.parametrize(
    ("method", "path", "skipped"),
    [
        ("post", "/reports", True),
        ("get", "/reports", True),
        ("delete", "/reports", True),
        ("get", f"/reports/{THING_ID}", True),
        ("delete", "/reports/{report_id}", True),
        # Everything else under /reports, and the v0 paths, are still checked.
        ("put", f"/reports/{THING_ID}", False),
        ("get", f"/reports/{THING_ID}/shares", False),
        ("get", "/v0/reports", False),
        ("get", "/shared-reports", False),
    ],
)
def test_only_the_prototype_reports_routes_are_skipped(method, path, skipped):
    assert is_prototype_route(method, path) is skipped


def test_a_matching_response_passes():
    check("get", f"/things/{THING_ID}", 200, {"id": THING_ID, "size": 3})
    check("get", f"/v0/things/{THING_ID}", 200, {"id": THING_ID, "size": 3})
    check(
        "get",
        f"/things/{THING_ID}",
        200,
        {"id": THING_ID, "size": 3, "created_at": "2026-12-28T06:43:40Z"},
    )
    check("get", f"/things/{THING_ID}", 404, {"code": "not_found"}, "application/problem+json")
    check("delete", f"/things/{THING_ID}", 204, None)
    check("get", "/things/latest", 200, {"name": "newest"})


@pytest.mark.parametrize(
    ("method", "path", "status", "body", "content_type", "message"),
    [
        ("get", f"/things/{THING_ID}", 200, {"id": THING_ID}, JSON, "rule 'required'"),
        ("get", f"/things/{THING_ID}", 200, {"id": THING_ID, "size": -1}, JSON, "at size"),
        ("get", f"/things/{THING_ID}", 200, {"id": "nope", "size": 1}, JSON, "rule 'format'"),
        # date-time is only checked when rfc3339-validator is installed (a dev dependency).
        (
            "get",
            f"/things/{THING_ID}",
            200,
            {"id": THING_ID, "size": 1, "created_at": "вчера"},
            JSON,
            "at created_at: rule 'format'",
        ),
        ("get", f"/things/{THING_ID}", 404, {"code": "not_found"}, JSON, "media type"),
        ("get", f"/things/{THING_ID}", 404, {"code": "gone"}, "application/problem+json", "enum"),
        ("get", f"/things/{THING_ID}", 500, {}, JSON, "status 500 is not listed"),
        ("delete", f"/things/{THING_ID}", 204, {"deleted": True}, JSON, "no body"),
        ("put", f"/things/{THING_ID}", 200, {}, JSON, "no PUT on this path"),
        ("get", "/widgets", 200, {}, JSON, "not in api/openapi.yaml"),
        ("get", f"/v1/things/{THING_ID}", 200, {}, JSON, "not in api/openapi.yaml"),
    ],
)
def test_a_response_that_differs_from_the_contract_fails(
    method, path, status, body, content_type, message
):
    with pytest.raises(ContractError, match=message):
        check(method, path, status, body, content_type)


def test_the_error_does_not_repeat_the_body():
    secret = "SECRET-DIALOGUE-7f3a"

    with pytest.raises(ContractError) as error:
        check("get", f"/things/{THING_ID}", 200, {"id": secret, "size": 1})

    assert secret not in str(error.value)


def test_a_drifted_endpoint_fails_against_the_real_contract():
    # The same path as the real /health, but with a body that the contract does not allow.
    drifted = FastAPI()

    @drifted.get("/health")
    def health() -> dict:
        return {"status": "degraded"}

    # With --check-contract the TestClient hook fails first. Without it, the explicit check does.
    with pytest.raises(ContractError, match="GET /health -> 200"):
        response = TestClient(drifted).get("/health")
        check_response(
            "get",
            "/health",
            response.status_code,
            response.headers["content-type"],
            response.content,
        )
