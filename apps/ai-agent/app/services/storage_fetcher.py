"""In-memory document downloader.

Signed URLs are fetched in a streaming fashion, capped at ``max_bytes`` and
never written to disk. Only declared document MIME types are accepted.
"""

from __future__ import annotations

from dataclasses import dataclass

import httpx

ALLOWED_CONTENT_TYPES: frozenset[str] = frozenset(
    {"image/jpeg", "image/png", "application/pdf"}
)
GENERIC_CONTENT_TYPES: frozenset[str] = frozenset(
    {"", "application/octet-stream", "binary/octet-stream"}
)


class StorageFetchError(Exception):
    """Raised when a document cannot be fetched or validated."""


@dataclass(frozen=True, slots=True)
class FetchedFile:
    content: bytes
    content_type: str


def _normalize_mime(value: str) -> str:
    return value.split(";", 1)[0].strip().lower()


class StorageFetcher:
    """Download signed URLs into memory with size and MIME guards."""

    def __init__(
        self,
        max_bytes: int = 5_242_880,
        *,
        client: httpx.Client | None = None,
        timeout: float = 30.0,
    ) -> None:
        self._max_bytes = max_bytes
        self._owns_client = client is None
        self._client = client or httpx.Client(timeout=timeout, follow_redirects=True)

    def close(self) -> None:
        """Close the underlying HTTP client when it is owned by this fetcher."""

        if self._owns_client:
            self._client.close()

    def fetch(
        self,
        url: str,
        *,
        expected_mime: str | None = None,
        declared_size: int | None = None,
    ) -> FetchedFile:
        """Download ``url`` and return its bytes and normalized content type."""

        if declared_size is not None and declared_size > self._max_bytes:
            msg = "Fichier trop volumineux (taille déclarée supérieure à la limite)."
            raise StorageFetchError(msg)

        expected = _normalize_mime(expected_mime or "")
        if expected and expected not in ALLOWED_CONTENT_TYPES:
            msg = f"Type de fichier non autorisé: {expected}."
            raise StorageFetchError(msg)

        try:
            with self._client.stream("GET", url) as response:
                response.raise_for_status()
                content_type = _normalize_mime(response.headers.get("content-type", ""))
                chunks: list[bytes] = []
                total = 0
                for chunk in response.iter_bytes():
                    total += len(chunk)
                    if total > self._max_bytes:
                        msg = "Fichier trop volumineux (limite de 5 Mo dépassée)."
                        raise StorageFetchError(msg)
                    chunks.append(chunk)
        except httpx.HTTPError as exc:
            msg = "Téléchargement du document impossible."
            raise StorageFetchError(msg) from exc

        if content_type and content_type not in ALLOWED_CONTENT_TYPES | GENERIC_CONTENT_TYPES:
            msg = f"Type de contenu non autorisé: {content_type}."
            raise StorageFetchError(msg)

        if (
            expected
            and content_type in ALLOWED_CONTENT_TYPES
            and content_type != expected
        ):
            msg = "Le type de contenu ne correspond pas au type attendu."
            raise StorageFetchError(msg)

        content = b"".join(chunks)
        if not content:
            msg = "Le document téléchargé est vide."
            raise StorageFetchError(msg)

        return FetchedFile(content=content, content_type=content_type or expected)
