"""With --check-contract, every response a test gets from TestClient is checked against
api/openapi.yaml (VRT-49). A response that the contract does not describe fails the test."""

from starlette.testclient import TestClient

from tests.contract import SERVICE_PATHS, check_response

_checked = 0


def pytest_addoption(parser):
    parser.addoption(
        "--check-contract",
        action="store_true",
        help="check every TestClient response against api/openapi.yaml",
    )


def pytest_configure(config):
    if not config.getoption("--check-contract"):
        return
    original = TestClient.request

    def request_and_check(self, method, url, *args, **kwargs):
        global _checked
        response = original(self, method, url, *args, **kwargs)
        path = response.request.url.path
        if path not in SERVICE_PATHS:
            check_response(
                method,
                path,
                response.status_code,
                response.headers.get("content-type"),
                response.content,
            )
            _checked += 1
        return response

    TestClient.request = request_and_check
    config.add_cleanup(lambda: setattr(TestClient, "request", original))


def pytest_terminal_summary(terminalreporter, config):
    if config.getoption("--check-contract"):
        terminalreporter.write_line(
            f"Contract check: {_checked} responses matched api/openapi.yaml"
        )
