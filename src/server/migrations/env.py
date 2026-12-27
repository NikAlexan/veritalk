"""Tells Alembic which database to change and which tables the code expects."""

from logging.config import fileConfig

from alembic import context
from sqlalchemy import create_engine

from app.config import database_url
from app.models import Base

if context.config.config_file_name is not None:
    fileConfig(context.config.config_file_name)

engine = create_engine(database_url())
with engine.connect() as connection:
    context.configure(connection=connection, target_metadata=Base.metadata)
    with context.begin_transaction():
        context.run_migrations()
