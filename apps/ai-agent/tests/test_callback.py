"""Contract test for the signed result callback sent to the TypeScript API."""

from __future__ import annotations

import time
from datetime import UTC, datetime

import httpx
import pytest

from app.core.schemas import AiAnalysisReport
from app.core.security import compute_signature
from app.services.callback_client import CallbackClient, CallbackError

SECRET = "callback-secret-at-least-16"


def _report() -> AiAnalysisReport:
    return AiAnalysisReport(
        application_id="app_123",
        reference="VSG-26-ABCD",
        provider="deterministic",
        model=None,
        documents=[],
        overall_verdict="WARNING",
        summary="Pré-contrôle automatique terminé.",
        generated_at=datetime.now(UTC),
    )


def test_callback_sends_hex_signature_and_separate_timestamp() -> None:
    captured: dict[str, httpx.Request] = {}

    def handler(request: httpx.Request) -> httpx.Response:
        captured["request"] = request
        return httpx.Response(200, json={"received": True})

    with httpx.Client(transport=httpx.MockTransport(handler)) as client:
        callback = CallbackClient("https://api.test", SECRET, client=client)
        assert callback.send_report(_report()) is True

    request = captured["request"]
    timestamp_header = request.headers["x-visago-timestamp"]
    signature = request.headers["x-visago-signature"]
    timestamp = int(timestamp_header)

    assert request.url.path == "/v1/internal/ai-results"
    assert abs(int(time.time()) - timestamp) < 10
    assert signature == compute_signature(SECRET, request.content, timestamp)
    assert "." not in signature


def test_callback_raises_on_rejected_response() -> None:
    def handler(_: httpx.Request) -> httpx.Response:
        return httpx.Response(401, json={"error": "invalid"})

    with httpx.Client(transport=httpx.MockTransport(handler)) as client:
        callback = CallbackClient("https://api.test", SECRET, client=client)
        with pytest.raises(CallbackError, match="Envoi du rapport"):
            callback.send_report(_report())
