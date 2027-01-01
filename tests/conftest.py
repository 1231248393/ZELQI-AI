import os
import tempfile
from pathlib import Path

import pytest

# Isolate tests from the live database. backend.core.config reads DATABASE_PATH
# at import time, so this must run before any backend module is imported.
# Without this, tests that clear chat history would wipe the user's real data.
_TEST_DB_DIR = tempfile.mkdtemp(prefix="zelqi-tests-")
os.environ["DATABASE_PATH"] = str(Path(_TEST_DB_DIR) / "test.db")


@pytest.fixture(autouse=True)
def _reset_auth_rate_limits():
    # The login/register limiters are in-memory and keyed per IP; earlier tests
    # would otherwise lock out later tests (and leak state between tests).
    from backend.api import auth_routes
    from backend.core import auth

    auth_routes._attempts.clear()
    auth._rate_attempts.clear()
    yield
    auth_routes._attempts.clear()
    auth._rate_attempts.clear()
