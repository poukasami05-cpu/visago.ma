"""Storage fetcher guards: size, MIME and declared size."""

from __future__ import annotations

import httpx
import pytest

from app.services.storage_fetcher import StorageFetcher, StorageFetchError


def _fetcher(handler: object, *, max_bytes: int = 1024) -> StorageFetcher:
    transport = httpx.MockTransport(handler)  # type: ignore[arg-type]
    client = httpx.Client(transport=transport)
    return StorageFetcher(max_bytes=max_bytes, client=client)


def test_oversized_payload_is_rejected() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            content=b"x" * 2048,
            headers={"content-type": "image/png"},
        )

    fetcher = _fetcher(handler, max_bytes=1024)
    with pytest.raises(StorageFetchError):
        fetcher.fetch("https://storage.test/big", expected_mime="image/png")


def test_disallowed_content_type_is_rejected() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200, content=b"data", headers={"content-type": "text/html"}
        )

    fetcher = _fetcher(handler)
    with pytest.raises(StorageFetchError):
        fetcher.fetch("https://storage.test/bad", expected_mime="image/png")


def test_declared_size_over_limit_is_rejected() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200, content=b"data", headers={"content-type": "image/png"}
        )

    fetcher = _fetcher(handler)
    with pytest.raises(StorageFetchError):
        fetcher.fetch(
            "https://storage.test/doc",
            expected_mime="image/png",
            declared_size=5000,
        )


def test_valid_payload_is_returned() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200, content=b"data", headers={"content-type": "image/png"}
        )

    fetcher = _fetcher(handler)
    result = fetcher.fetch("https://storage.test/doc", expected_mime="image/png")
    assert result.content == b"data"
    assert result.content_type == "image/png"
