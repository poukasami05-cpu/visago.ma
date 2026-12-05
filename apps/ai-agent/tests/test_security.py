"""HMAC signature verification and replay protection."""

from __future__ import annotations

import time

from app.core.security import (
    build_signature_header,
    compute_signature,
    verify_signature,
)

SECRET = "unit-test-secret"
BODY = b'{"applicationId":"app_1"}'


def test_valid_signature_is_accepted() -> None:
    timestamp = int(time.time())
    header = build_signature_header(SECRET, BODY, timestamp)
    assert verify_signature(SECRET, BODY, header, now=timestamp) is True


def test_tampered_body_is_rejected() -> None:
    timestamp = int(time.time())
    header = build_signature_header(SECRET, BODY, timestamp)
    assert verify_signature(SECRET, BODY + b" ", header, now=timestamp) is False


def test_replay_outside_window_is_rejected() -> None:
    timestamp = int(time.time())
    header = f"{timestamp}.{compute_signature(SECRET, BODY, timestamp)}"
    assert verify_signature(SECRET, BODY, header, tolerance=300, now=timestamp + 300)
    assert not verify_signature(SECRET, BODY, header, tolerance=300, now=timestamp + 301)


def test_malformed_headers_are_rejected() -> None:
    assert verify_signature(SECRET, BODY, None) is False
    assert verify_signature(SECRET, BODY, "not-a-signature") is False
    assert verify_signature("", BODY, "1.abc") is False


def test_separate_timestamp_header_is_supported() -> None:
    timestamp = int(time.time())
    signature = compute_signature(SECRET, BODY, timestamp)
    assert (
        verify_signature(
            SECRET,
            BODY,
            signature,
            timestamp_header=str(timestamp),
            now=timestamp,
        )
        is True
    )


def test_stripe_style_header_is_supported() -> None:
    timestamp = int(time.time())
    signature = compute_signature(SECRET, BODY, timestamp)
    header = f"t={timestamp},v1={signature}"
    assert verify_signature(SECRET, BODY, header, now=timestamp) is True
