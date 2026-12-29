"""Tells Alembic which database to change and which tables the code expects."""

from logging.config import fileConfig

from alembic import context

from app.db import make_engine
from app.models import Base

if context.config.config_file_name is not None:
    # Without disable_existing_loggers=False, running the migrations from the app's process (the
    # tests do) would silence the app's loggers, such as the one that logs a failed analysis.
    fileConfig(context.config.config_file_name, disable_existing_loggers=False)

engine = make_engine()
with engine.connect() as connection:
    context.configure(connection=connection, target_metadata=Base.metadata)
    with context.begin_transaction():
        context.run_migrations()
engine.dispose()
