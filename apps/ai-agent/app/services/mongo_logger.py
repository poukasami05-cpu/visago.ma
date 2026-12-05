"""Best-effort MongoDB logger for AI analysis reports.

Logging is disabled when ``MONGODB_URI`` is empty, which keeps unit tests and
local runs free of external dependencies. Failures never break the pipeline.
"""

from __future__ import annotations

import logging
from datetime import UTC, datetime

from pymongo import MongoClient

from app.core.schemas import AiAnalysisReport

LOGGER = logging.getLogger(__name__)

COLLECTION_NAME = "ai_analysis_reports"


class MongoLogger:
    """Insert reports into the ``ai_analysis_reports`` collection."""

    def __init__(
        self,
        uri: str,
        db_name: str,
        *,
        client: MongoClient[dict[str, object]] | None = None,
    ) -> None:
        self._db_name = db_name or "visago"
        if client is None and uri.strip():
            self._client: MongoClient[dict[str, object]] | None = MongoClient(
                uri, serverSelectionTimeoutMS=3_000
            )
        else:
            self._client = client

    @property
    def enabled(self) -> bool:
        """True when a MongoDB client is configured."""

        return self._client is not None

    def log_report(self, report: AiAnalysisReport) -> bool:
        """Insert the report, returning ``False`` on any failure."""

        if self._client is None:
            return False
        document = report.model_dump(by_alias=True)
        document["createdAt"] = datetime.now(UTC)
        try:
            self._client[self._db_name][COLLECTION_NAME].insert_one(document)
            return True
        except Exception:  # noqa: BLE001 - logging must never break the pipeline
            LOGGER.warning("MongoDB report logging failed")
            return False
