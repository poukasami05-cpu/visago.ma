"""Quality thresholds for blur, resolution and glare."""

from __future__ import annotations

from app.agents.quality_check_node import (
    MAX_GLARE,
    MIN_BLUR,
    WARN_BLUR,
    WARN_GLARE,
    compute_quality,
)


def test_sharp_image_is_accepted(sharp_png: bytes) -> None:
    result = compute_quality(sharp_png)
    assert result.verdict == "OK"
    assert result.blur_score is not None and result.blur_score > WARN_BLUR
    assert result.width == 1000
    assert result.height == 640
    assert result.glare_score is not None and result.glare_score < WARN_GLARE


def test_blurred_image_is_problem(blurred_png: bytes) -> None:
    result = compute_quality(blurred_png)
    assert result.verdict == "PROBLEM"
    assert result.blur_score is not None and result.blur_score < MIN_BLUR
    assert any("floue" in reason for reason in result.reasons)


def test_low_resolution_image_is_problem(low_res_png: bytes) -> None:
    result = compute_quality(low_res_png)
    assert result.verdict == "PROBLEM"
    assert result.width == 320
    assert result.height == 205
    assert any("Résolution" in reason for reason in result.reasons)


def test_glare_image_is_problem(glare_png: bytes) -> None:
    result = compute_quality(glare_png)
    assert result.glare_score is not None and result.glare_score > MAX_GLARE
    assert result.verdict == "PROBLEM"
    assert any("Reflets" in reason for reason in result.reasons)


def test_corrupted_image_is_problem() -> None:
    result = compute_quality(b"not-an-image")
    assert result.verdict == "PROBLEM"
    assert result.blur_score is None
    assert result.width is None
    assert any("illisible" in reason for reason in result.reasons)
