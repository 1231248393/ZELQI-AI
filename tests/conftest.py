import os
import tempfile
from pathlib import Path

import pytest

# Isolate tests from the live database. backend.core.config reads DATABASE_PATH
# at import time, so this must run before any backend module is imported.
# Without this, tests that clear chat history would wipe the user's real data.
_TEST_DB_DIR = tempfile.mkdtemp(prefix="zelqi-tests-")
os.environ["DATABASE_PATH"] = str(Path(_TEST_DB_DIR) / "test.db")

# Tests exercise the mobile bearer-token path with a fixed test token and a low
# chat limit so the rate limiter can be verified deterministically.
os.environ["MOBILE_API_TOKEN"] = "test-mobile-token"
os.environ["CHAT_RATE_LIMIT_PER_MINUTE"] = "5"
os.environ["CHAT_RATE_LIMIT_PER_HOUR"] = "100000"


@pytest.fixture(autouse=True)
def _reset_auth_rate_limits():
    # The login/register/chat limiters are in-memory and keyed per IP/user;
    # earlier tests would otherwise lock out later tests (and leak state).
    from backend.api import auth_routes, routes
    from backend.core import auth

    auth_routes._attempts.clear()
    auth._rate_attempts.clear()
    routes._chat_attempts.clear()
    yield
    auth_routes._attempts.clear()
    auth._rate_attempts.clear()
    routes._chat_attempts.clear()
