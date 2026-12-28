"""Checks the server's responses against the API contract in api/openapi.yaml (VRT-49).

`check_response` finds the operation in the contract by the method and path of the request, then
checks that the contract lists the status code and the media type of the response and that the
JSON body matches the schema. The schemas of OpenAPI 3.1 are JSON Schema 2020-12, so jsonschema
validates them directly and resolves their `$ref`s inside the contract.

With `uv run pytest --check-contract`, every response that a test receives from TestClient is
checked this way (see conftest.py).
"""

import json
import re
from dataclasses import dataclass
from functools import cache
from pathlib import Path
from urllib.parse import urlsplit

import yaml
from jsonschema import Draft202012Validator
from jsonschema.exceptions import best_match
from referencing import Registry, Resource
from referencing.jsonschema import DRAFT202012

CONTRACT_PATH = Path(__file__).resolve().parents[3] / "api" / "openapi.yaml"

# The URI under which the contract is registered, so that `$ref`s inside it resolve.
CONTRACT_URI = "urn:veritalk:openapi"

# Routes that FastAPI adds by itself. They describe the API and are not part of the contract.
SERVICE_PATHS = {"/openapi.json", "/docs", "/docs/oauth2-redirect", "/redoc"}

# Prototype endpoints that the server has before the v0 contract is implemented (VRT-48).
# They keep reports without sign-in, without the /v0 prefix and with the fields of POST /analyze,
# so their responses differ from /reports in api/openapi.yaml on purpose (see the Reports tag
# there). They are not checked until POST /analyses and the v0 /reports replace them; then
# remove this list. Only these methods at the root are skipped: /v0/reports and every other
# /reports/... path are still checked.
PROTOTYPE_ROUTES = {
    ("post", "/reports"),
    ("get", "/reports"),
    ("delete", "/reports"),
    ("get", "/reports/{reportId}"),
    ("delete", "/reports/{reportId}"),
}

HTTP_METHODS = {"get", "put", "post", "delete", "options", "head", "patch", "trace"}


class ContractError(AssertionError):
    """A response, or a route, that the contract does not describe."""


@dataclass(frozen=True)
class Operation:
    method: str
    template: str
    pointer: str
    spec: dict
    prefixes: tuple[str, ...]
    pattern: re.Pattern

    def matches(self, path: str) -> bool:
        for prefix in self.prefixes:
            if path.startswith(prefix) and self.pattern.fullmatch(path[len(prefix) :]):
                return True
        return False


@dataclass(frozen=True)
class Contract:
    spec: dict
    operations: tuple[Operation, ...]
    registry: Registry

    def find(self, method: str, path: str) -> Operation | None:
        candidates = [op for op in self.operations if op.method == method and op.matches(path)]
        # A literal path such as /reports/share-preview wins over /reports/{reportId}.
        candidates.sort(key=lambda op: op.template.count("{"))
        return candidates[0] if candidates else None

    def find_path(self, path: str) -> bool:
        return any(op.matches(path) for op in self.operations)


def _pointer(*parts: str) -> str:
    return "/" + "/".join(part.replace("~", "~0").replace("/", "~1") for part in parts)


def _server_prefixes(servers: list[dict]) -> tuple[str, ...]:
    # The server now answers at the root, while the contract also lists a /v0 base URL.
    # A path counts as described with or without the base path of any server in the contract.
    prefixes = {""}
    for server in servers:
        prefixes.add(urlsplit(server["url"]).path.rstrip("/"))
    return tuple(sorted(prefixes, key=len, reverse=True))


def _template_pattern(template: str) -> re.Pattern:
    parts = re.split(r"(\{[^}/]+\})", template)
    regex = "".join("[^/]+" if part.startswith("{") else re.escape(part) for part in parts)
    return re.compile(regex)


def is_prototype_route(method: str, path: str) -> bool:
    """True for the prototype /reports endpoints of VRT-48, which the check skips for now."""
    return any(
        method.lower() == route_method and _template_pattern(template).fullmatch(path)
        for route_method, template in PROTOTYPE_ROUTES
    )


def load_contract(text: str) -> Contract:
    spec = yaml.safe_load(text)
    registry = Registry().with_resource(
        CONTRACT_URI, Resource.from_contents(spec, default_specification=DRAFT202012)
    )
    root_servers = spec.get("servers", [])
    operations = []
    for template, path_item in spec.get("paths", {}).items():
        prefixes = _server_prefixes(path_item.get("servers", root_servers))
        for method, operation in path_item.items():
            if method not in HTTP_METHODS:
                continue
            servers = operation.get("servers")
            operations.append(
                Operation(
                    method=method,
                    template=template,
                    pointer=_pointer("paths", template, method),
                    spec=operation,
                    prefixes=_server_prefixes(servers) if servers else prefixes,
                    pattern=_template_pattern(template),
                )
            )
    return Contract(spec=spec, operations=tuple(operations), registry=registry)


@cache
def default_contract() -> Contract:
    return load_contract(CONTRACT_PATH.read_text(encoding="utf-8"))


def _resolve(contract: Contract, obj: dict, pointer: str) -> tuple[dict, str]:
    """Follows a `$ref` to a component, such as #/components/responses/NotFound."""
    while "$ref" in obj:
        ref = obj["$ref"]
        if not ref.startswith("#/"):
            raise ContractError(f"Only local $refs are supported in the contract, got {ref}")
        pointer = ref[1:]
        obj = contract.registry.resolver(CONTRACT_URI).lookup(f"{CONTRACT_URI}#{pointer}").contents
    return obj, pointer


def _find_response(operation: Operation, status: int) -> tuple[dict, str] | None:
    responses = operation.spec.get("responses", {})
    for key in (str(status), f"{str(status)[0]}XX", "default"):
        if key in responses:
            return responses[key], operation.pointer + _pointer("responses", key)
    return None


def check_response(
    method: str,
    path: str,
    status: int,
    content_type: str | None,
    body: bytes,
    contract: Contract | None = None,
) -> None:
    """Raises ContractError when the contract does not describe this response."""
    contract = contract or default_contract()
    method = method.lower()
    name = f"{method.upper()} {path} -> {status}"
    if is_prototype_route(method, path):
        return

    operation = contract.find(method, path)
    if operation is None:
        if contract.find_path(path):
            raise ContractError(f"{name}: the contract has no {method.upper()} on this path")
        raise ContractError(f"{name}: the path is not in api/openapi.yaml")

    found = _find_response(operation, status)
    if found is None:
        listed = ", ".join(operation.spec.get("responses", {})) or "none"
        raise ContractError(
            f"{name}: status {status} is not listed for {method.upper()} {operation.template} "
            f"(listed: {listed})"
        )
    response, pointer = _resolve(contract, *found)

    media_types = response.get("content") or {}
    if not media_types:
        if body:
            raise ContractError(f"{name}: the contract gives this response no body, but it has one")
        return

    media_type = (content_type or "").split(";")[0].strip().lower()
    if media_type not in media_types:
        raise ContractError(
            f"{name}: media type {media_type or 'none'} is not listed "
            f"(listed: {', '.join(media_types)})"
        )
    if "schema" not in media_types[media_type]:
        return
    if not (media_type == "application/json" or media_type.endswith("+json")):
        return

    try:
        document = json.loads(body)
    except ValueError:
        raise ContractError(f"{name}: the body is not valid JSON") from None

    schema_pointer = pointer + _pointer("content", media_type, "schema")
    validator = Draft202012Validator(
        {"$ref": f"{CONTRACT_URI}#{schema_pointer}"},
        registry=contract.registry,
        format_checker=Draft202012Validator.FORMAT_CHECKER,
    )
    error = best_match(validator.iter_errors(document))
    if error is not None:
        where = "/".join(str(part) for part in error.absolute_path) or "(root)"
        # Only the place and the rule are reported. The value could hold the text of a dialogue.
        raise ContractError(
            f"{name}: the body does not match {operation.template} in api/openapi.yaml "
            f"at {where}: rule '{error.validator}' failed"
        )


def check_routes(app_schema: dict, contract: Contract | None = None) -> list[str]:
    """Lists the operations of the app that the contract does not have."""
    contract = contract or default_contract()
    missing = []
    for path, path_item in app_schema.get("paths", {}).items():
        if path in SERVICE_PATHS:
            continue
        # FastAPI names path parameters in snake_case, the contract in camelCase. Only the
        # position of each parameter matters, so a sample value stands in for all of them.
        sample = re.sub(r"\{[^}/]+\}", "x", path)
        for method in path_item:
            if method not in HTTP_METHODS or is_prototype_route(method, path):
                continue
            if contract.find(method, sample) is None:
                missing.append(f"{method.upper()} {path}")
    return missing
