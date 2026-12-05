"""Image quality checks (blur, resolution, glare) using OpenCV."""

from __future__ import annotations

from typing import Any, cast

import cv2
import numpy as np

from app.agents.state import FetchedDocument, PipelineState, QualityResult
from app.core.schemas import Verdict

MIN_BLUR = 50.0
WARN_BLUR = 150.0
PROBLEM_MIN_WIDTH = 400
PROBLEM_MIN_HEIGHT = 250
WARN_MIN_WIDTH = 800
WARN_MIN_HEIGHT = 500
WARN_GLARE = 0.15
MAX_GLARE = 0.35
NEAR_WHITE_LEVEL = 245


def decode_image(content: bytes | None) -> np.ndarray[Any, Any] | None:
    """Decode image bytes into a BGR array, or ``None`` if unreadable."""

    if not content:
        return None
    buffer = np.frombuffer(content, dtype=np.uint8)
    decoded: object = cv2.imdecode(buffer, cv2.IMREAD_COLOR)
    if decoded is None:
        return None
    return cast(np.ndarray[Any, Any], decoded)


def blur_score(image: np.ndarray[Any, Any]) -> float:
    """Return the variance of the Laplacian (higher is sharper)."""

    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    variance = cv2.Laplacian(gray, cv2.CV_64F).var()
    return float(variance)


def glare_fraction(image: np.ndarray[Any, Any]) -> float:
    """Return the fraction of near-white pixels."""

    mask = np.all(image >= NEAR_WHITE_LEVEL, axis=2)
    return float(np.mean(mask))


def compute_quality(content: bytes | None) -> QualityResult:
    """Compute the deterministic quality metrics for one document."""

    image = decode_image(content)
    if image is None:
        return QualityResult(
            blur_score=None,
            width=None,
            height=None,
            glare_score=None,
            confidence=0.0,
            verdict="PROBLEM",
            reasons=("Image illisible ou corrompue.",),
        )

    height = int(image.shape[0])
    width = int(image.shape[1])
    sharpness = blur_score(image)
    glare = glare_fraction(image)

    reasons: list[str] = []
    problems = 0
    warnings = 0

    if sharpness < MIN_BLUR:
        reasons.append("Image trop floue (netteté insuffisante).")
        problems += 1
    elif sharpness < WARN_BLUR:
        reasons.append("Netteté limitée, une meilleure photo est recommandée.")
        warnings += 1

    if width < PROBLEM_MIN_WIDTH or height < PROBLEM_MIN_HEIGHT:
        reasons.append(f"Résolution insuffisante ({width}x{height}px).")
        problems += 1
    elif width < WARN_MIN_WIDTH or height < WARN_MIN_HEIGHT:
        reasons.append(f"Résolution faible ({width}x{height}px).")
        warnings += 1

    if glare > MAX_GLARE:
        reasons.append("Reflets trop importants sur le document.")
        problems += 1
    elif glare > WARN_GLARE:
        reasons.append("Présence de reflets à vérifier.")
        warnings += 1

    verdict: Verdict
    if problems:
        verdict = "PROBLEM"
    elif warnings:
        verdict = "WARNING"
    else:
        verdict = "OK"
        reasons.append("Qualité d'image correcte.")

    confidence = max(0.1, 0.95 - (warnings * 0.15) - (problems * 0.4))

    return QualityResult(
        blur_score=round(sharpness, 2),
        width=width,
        height=height,
        glare_score=round(glare, 4),
        confidence=round(confidence, 2),
        verdict=verdict,
        reasons=tuple(reasons),
    )


def quality_check_node(state: PipelineState) -> dict[str, object]:
    """LangGraph node: compute quality metrics for every fetched document."""

    quality = {
        document.document_id: compute_quality(document.content)
        for document in state["fetched"]
    }
    return {"quality": quality}


def quality_for_document(document: FetchedDocument) -> QualityResult:
    """Convenience wrapper used by tests and other callers."""

    return compute_quality(document.content)
