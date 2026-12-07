"""HTTP endpoint tests: health, ready, signature acceptance and rejection."""

from __future__ import annotations

import time

from fastapi.testclient import TestClient

from app.core.security import compute_signature
from app.main import create_app
from tests.helpers import (
    build_request,
    encode_png,
    image_document,
    make_settings,
    sharp_image,
)


def _signed_header(secret: str, body: bytes, timestamp: int | None = None) -> str:
    resolved = int(time.time()) if timestamp is None else timestamp
    return f"{resolved}.{compute_signature(secret, body, resolved)}"


def _client_and_body() -> tuple[TestClient, bytes, list[object], str]:
    settings = make_settings()
    jobs: list[object] = []
    app = create_app(settings, background_processor=jobs.append)
    document = image_document(
        "doc_passport", "passport", "https://storage.test/passport", "passeport.png"
    )
    request = build_request([document])
    body = request.model_dump_json(by_alias=True).encode("utf-8")
    return TestClient(app), body, jobs, settings.ai_webhook_secret


def test_health_and_ready() -> None:
    settings = make_settings()
    client = TestClient(create_app(settings, background_processor=lambda _: None))
    assert client.get("/health").json() == {"status": "ok"}
    ready = client.get("/ready")
    assert ready.status_code == 200
    assert ready.json() == {"status": "ready"}


def test_ready_is_503_without_secret() -> None:
    settings = make_settings(ai_webhook_secret="")
    client = TestClient(create_app(settings, background_processor=lambda _: None))
    response = client.get("/ready")
    assert response.status_code == 503
    assert response.json() == {"status": "not_ready"}


def test_good_signature_is_accepted() -> None:
    client, body, jobs, secret = _client_and_body()
    header = _signed_header(secret, body)

    response = client.post(
        "/v1/analyze",
        content=body,
        headers={
            "content-type": "application/json",
            "x-visago-signature": header,
        },
    )

    assert response.status_code == 202
    assert response.json() == {"accepted": True}
    assert len(jobs) == 1


def test_bad_signature_is_rejected() -> None:
    client, body, jobs, _ = _client_and_body()
    wrong_secret = _signed_header("wrong-secret", body)

    response = client.post(
        "/v1/analyze",
        content=body,
        headers={
            "content-type": "application/json",
            "x-visago-signature": wrong_secret,
        },
    )

    assert response.status_code == 401
    assert jobs == []


def test_replayed_signature_is_rejected() -> None:
    client, body, jobs, secret = _client_and_body()
    stale = int(time.time()) - 400
    header = _signed_header(secret, body, stale)

    response = client.post(
        "/v1/analyze",
        content=body,
        headers={
            "content-type": "application/json",
            "x-visago-signature": header,
        },
    )

    assert response.status_code == 401
    assert jobs == []


def test_analyze_is_503_when_secret_missing() -> None:
    settings = make_settings(ai_webhook_secret="")
    app = create_app(settings, background_processor=lambda _: None)
    client = TestClient(app)
    response = client.post(
        "/v1/analyze",
        content=b"{}",
        headers={"content-type": "application/json", "x-visago-signature": "1.abc"},
    )
    assert response.status_code == 503


def test_synthetic_png_is_not_empty() -> None:
    assert encode_png(sharp_image())
