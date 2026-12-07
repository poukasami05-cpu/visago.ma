"""Signed callback client used to POST the report to the Visago API."""

from __future__ import annotations

import time

import httpx

from app.core.schemas import AiAnalysisReport
from app.core.security import compute_signature


class CallbackError(Exception):
    """Raised when the API webhook rejects or cannot receive the report."""


class CallbackClient:
    """POST AI reports to ``${API_BASE_URL}/v1/internal/ai-results``."""

    def __init__(
        self,
        base_url: str,
        secret: str,
        *,
        client: httpx.Client | None = None,
        timeout: float = 30.0,
    ) -> None:
        self._url = f"{base_url.rstrip('/')}/v1/internal/ai-results"
        self._secret = secret
        self._owns_client = client is None
        self._client = client or httpx.Client(timeout=timeout)

    def close(self) -> None:
        """Close the underlying HTTP client when it is owned by this client."""

        if self._owns_client:
            self._client.close()

    def send_report(self, report: AiAnalysisReport) -> bool:
        """Send the report with an HMAC signature over the exact JSON body."""

        body = report.model_dump_json(by_alias=True).encode("utf-8")
        timestamp = int(time.time())
        signature = compute_signature(self._secret, body, timestamp)
        headers = {
            "content-type": "application/json",
            "x-visago-signature": signature,
            "x-visago-timestamp": str(timestamp),
        }
        try:
            response = self._client.post(self._url, content=body, headers=headers)
            response.raise_for_status()
        except httpx.HTTPError as exc:
            msg = "Envoi du rapport au API impossible."
            raise CallbackError(msg) from exc
        return True
