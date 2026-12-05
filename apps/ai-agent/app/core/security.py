"""HMAC helpers shared by the inbound webhook and the outbound callback.

The signature header is self-describing: ``<timestamp>.<hex digest>`` where
the digest is computed over ``<timestamp>.<raw body>``. A separate
``x-visago-timestamp`` header is also accepted for compatibility.
"""

from __future__ import annotations

import hashlib
import hmac
import time

DEFAULT_TOLERANCE_SECONDS = 300


def compute_signature(secret: str, body: bytes, timestamp: int) -> str:
    """Compute the hex HMAC-SHA256 of ``<timestamp>.<body>``."""

    message = f"{timestamp}.".encode() + body
    return hmac.new(secret.encode("utf-8"), message, hashlib.sha256).hexdigest()


def build_signature_header(
    secret: str, body: bytes, timestamp: int | None = None
) -> str:
    """Build a ``<timestamp>.<signature>`` header value."""

    resolved = int(time.time()) if timestamp is None else timestamp
    return f"{resolved}.{compute_signature(secret, body, resolved)}"


def _parse_header(
    header: str, timestamp_header: str | None
) -> tuple[int, str] | None:
    value = header.strip()
    if not value:
        return None

    if timestamp_header is not None and timestamp_header.strip():
        try:
            return int(timestamp_header.strip()), value
        except ValueError:
            return None

    if value.startswith("t="):
        parts: dict[str, str] = {}
        for chunk in value.split(","):
            if "=" not in chunk:
                continue
            key, raw = chunk.split("=", 1)
            parts[key.strip()] = raw.strip()
        timestamp_raw = parts.get("t")
        signature = parts.get("v1")
        if timestamp_raw is None or signature is None:
            return None
        try:
            return int(timestamp_raw), signature
        except ValueError:
            return None

    if "." not in value:
        return None
    timestamp_raw, signature = value.split(".", 1)
    try:
        return int(timestamp_raw), signature
    except ValueError:
        return None


def verify_signature(
    secret: str,
    body: bytes,
    header: str | None,
    *,
    timestamp_header: str | None = None,
    tolerance: int = DEFAULT_TOLERANCE_SECONDS,
    now: int | None = None,
) -> bool:
    """Verify a request signature and its replay window.

    Returns ``False`` for a missing secret, a malformed header, an invalid
    digest or a timestamp outside ``tolerance`` seconds.
    """

    if not secret or not header:
        return False

    parsed = _parse_header(header, timestamp_header)
    if parsed is None:
        return False

    timestamp, signature = parsed
    current = int(time.time()) if now is None else now
    if abs(current - timestamp) > tolerance:
        return False

    expected = compute_signature(secret, body, timestamp)
    return hmac.compare_digest(expected, signature)
