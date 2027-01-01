"""Transaction-scoped PostgreSQL user context for RLS-protected operations."""

from collections.abc import Iterator
from contextlib import contextmanager

from sqlalchemy import text
from sqlalchemy.orm import Session


@contextmanager
def transaction_as_user(session: Session, user_id: int) -> Iterator[Session]:
    """Set the RLS user ID for one transaction and clear it when that transaction ends."""
    if type(user_id) is not int or user_id <= 0:
        raise ValueError("user_id must be a positive integer")

    with session.begin():
        session.execute(
            text("SELECT set_config('app.user_id', :user_id, true)"),
            {"user_id": str(user_id)},
        )
        yield session
