"""FastAPI entrypoint for the Visago AI agent."""

from __future__ import annotations

import logging
from collections.abc import Callable

from fastapi import FastAPI, Response

from app.agents.graph import graph
from app.agents.state import empty_state
from app.api.v1.advisor_copilot import router as advisor_router
from app.api.v1.analyze_dossier import router as analyze_router
from app.core.config import Settings, get_settings
from app.core.schemas import AiAnalysisReport, AnalyzeRequest
from app.services.callback_client import CallbackClient, CallbackError
from app.services.mongo_logger import MongoLogger
from app.services.storage_fetcher import StorageFetcher

LOGGER = logging.getLogger(__name__)

FETCH_TIMEOUT_SECONDS = 30.0

BackgroundProcessor = Callable[[AnalyzeRequest], None]


def run_pipeline(
    request: AnalyzeRequest,
    settings: Settings | None = None,
    *,
    fetcher: StorageFetcher | None = None,
) -> AiAnalysisReport:
    """Run the full graph synchronously and return the report.

    This is the entry point used by tests; it has no callback or logging side
    effects so results are fully deterministic.
    """

    resolved = settings or get_settings()
    owns_fetcher = fetcher is None
    active_fetcher = fetcher or StorageFetcher(
        max_bytes=resolved.max_file_bytes, timeout=FETCH_TIMEOUT_SECONDS
    )
    try:
        state = empty_state(request, resolved, active_fetcher)
        result = graph.invoke(state)
        report = result.get("report")
        if not isinstance(report, AiAnalysisReport):
            msg = "Le pipeline n'a pas produit de rapport."
            raise RuntimeError(msg)
        return report
    finally:
        if owns_fetcher:
            active_fetcher.close()


def build_background_processor(settings: Settings) -> BackgroundProcessor:
    """Build the best-effort background job (pipeline + Mongo + callback)."""

    def process(payload: AnalyzeRequest) -> None:
        try:
            report = run_pipeline(payload, settings)
        except Exception:  # noqa: BLE001 - background failures must not propagate
            LOGGER.exception("AI pipeline failed")
            return

        if settings.mongodb_uri:
            MongoLogger(settings.mongodb_uri, settings.mongodb_db).log_report(report)

        if settings.ai_webhook_secret:
            client = CallbackClient(settings.api_base_url, settings.ai_webhook_secret)
            try:
                client.send_report(report)
            except CallbackError:
                LOGGER.warning("AI report callback failed")
            finally:
                client.close()

    return process


def _configure_logging(level: str) -> None:
    resolved_level: int = getattr(logging, level.upper(), logging.INFO)
    logging.basicConfig(
        level=resolved_level,
        format="%(asctime)s %(levelname)s %(name)s %(message)s",
    )


def create_app(
    settings: Settings | None = None,
    *,
    background_processor: BackgroundProcessor | None = None,
) -> FastAPI:
    """Application factory allowing explicit settings and processor injection."""

    resolved = settings or get_settings()
    _configure_logging(resolved.log_level)

    application = FastAPI(title="Visago AI Agent", version="0.1.0")
    application.state.settings = resolved
    application.state.background_processor = (
        background_processor or build_background_processor(resolved)
    )

    application.include_router(analyze_router)
    application.include_router(advisor_router)

    @application.get("/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    @application.get("/ready")
    def ready(response: Response) -> dict[str, str]:
        if resolved.ai_webhook_secret and resolved.api_base_url:
            return {"status": "ready"}
        response.status_code = 503
        return {"status": "not_ready"}

    return application


app = create_app()


__all__ = ["app", "build_background_processor", "create_app", "run_pipeline"]
