# Image of the VeriTalk server. Docker Compose builds it for local development.
FROM python:3.14-slim

# uv installs the exact package versions recorded in uv.lock.
RUN pip install --no-cache-dir "uv==0.11.*"

WORKDIR /app
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy PATH="/app/.venv/bin:$PATH"

# Dependencies first, so that Docker can reuse this layer when only the code changes.
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev

COPY . .

# Not root, so that a bug in the server cannot change the image.
RUN useradd --create-home veritalk
USER veritalk

EXPOSE 8000
# Apply the database migrations, then start the API on all interfaces.
CMD ["sh", "-c", "alembic upgrade head && fastapi run app/main.py --host 0.0.0.0 --port 8000"]
