# visago-ai-agent

FastAPI service that runs the deterministic Visago dossier pre-check
(document classification, quality, MRZ/CIN extraction, consistency) and
optionally an LLM-assisted advisory note.

The pre-check is advisory only: it never approves or rejects an application.
A human advisor always makes the final decision.

## Development

```powershell
uv sync
uv run ruff check .
uv run mypy app
uv run pytest -q
uv run uvicorn app.main:app --reload --port 8000
```

Configuration is read from environment variables (see
`app/core/config.py`). The deterministic pipeline runs without any LLM key.
