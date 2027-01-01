from contextlib import contextmanager

import pytest

from app.db.user_context import transaction_as_user


class FakeSession:
    def __init__(self):
        self.transaction_started = False
        self.transaction_finished = False
        self.executed = None

    @contextmanager
    def begin(self):
        self.transaction_started = True
        try:
            yield
        finally:
            self.transaction_finished = True

    def execute(self, statement, parameters):
        self.executed = (str(statement), parameters)


def test_user_context_sets_id_inside_transaction():
    session = FakeSession()

    with transaction_as_user(session, 42) as active_session:
        assert active_session is session
        assert session.transaction_started
        assert not session.transaction_finished

    assert session.transaction_finished
    statement, parameters = session.executed
    assert "set_config('app.user_id'" in statement
    assert parameters == {"user_id": "42"}


@pytest.mark.parametrize("user_id", [0, -1, True, "42", None])
def test_user_context_rejects_invalid_user_ids(user_id):
    with pytest.raises(ValueError, match="positive integer"):
        with transaction_as_user(FakeSession(), user_id):
            pass
