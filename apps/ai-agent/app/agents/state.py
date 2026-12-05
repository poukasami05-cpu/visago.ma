"""Shared pipeline state and immutable node result types."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from typing import TypedDict

from app.core.config import Settings
from app.core.schemas import AiAnalysisReport, AnalyzeRequest, DocumentFinding, Verdict
from app.services.storage_fetcher import StorageFetcher

VERDICT_RANK: dict[Verdict, int] = {"OK": 0, "WARNING": 1, "PROBLEM": 2}


def worst_verdict(verdicts: list[Verdict]) -> Verdict:
    """Return the most severe verdict, defaulting to ``OK`` for empty input."""

    if not verdicts:
        return "OK"
    return max(verdicts, key=lambda item: VERDICT_RANK[item])


@dataclass(frozen=True, slots=True)
class FetchedDocument:
    document_id: str
    slot: str
    file_name: str
    mime_type: str
    size_bytes: int
    download_url: str
    content: bytes | None = None
    content_type: str | None = None
    fetch_error: str | None = None


@dataclass(frozen=True, slots=True)
class SlotMatchResult:
    detected_slot: str | None
    matches: bool
    uncertain: bool
    confidence: float
    verdict: Verdict
    reasons: tuple[str, ...] = ()


@dataclass(frozen=True, slots=True)
class QualityResult:
    blur_score: float | None
    width: int | None
    height: int | None
    glare_score: float | None
    confidence: float
    verdict: Verdict
    reasons: tuple[str, ...] = ()


@dataclass(frozen=True, slots=True)
class ExtractResult:
    full_name: str | None = None
    document_number: str | None = None
    expiry_date: str | None = None
    mrz_valid: bool | None = None
    confidence: float = 1.0
    verdict: Verdict = "OK"
    reasons: tuple[str, ...] = ()
    raw_mrz: str | None = None


@dataclass(frozen=True, slots=True)
class ConsistencyResult:
    confidence: float
    verdict: Verdict
    reasons: tuple[str, ...] = ()


class PipelineState(TypedDict, total=False):
    request: AnalyzeRequest
    settings: Settings
    fetcher: StorageFetcher
    fetched: list[FetchedDocument]
    classified: dict[str, SlotMatchResult]
    quality: dict[str, QualityResult]
    extracted: dict[str, ExtractResult]
    consistency: dict[str, ConsistencyResult]
    findings: list[DocumentFinding]
    overall_verdict: Verdict
    summary: str
    generated_at: datetime
    report: AiAnalysisReport


def empty_state(
    request: AnalyzeRequest,
    settings: Settings,
    fetcher: StorageFetcher,
) -> PipelineState:
    """Create a state object with every pipeline key initialized."""

    return PipelineState(
        request=request,
        settings=settings,
        fetcher=fetcher,
        fetched=[],
        classified={},
        quality={},
        extracted={},
        consistency={},
        findings=[],
        overall_verdict="OK",
        summary="",
    )


__all__ = [
    "ConsistencyResult",
    "ExtractResult",
    "FetchedDocument",
    "PipelineState",
    "QualityResult",
    "SlotMatchResult",
    "VERDICT_RANK",
    "empty_state",
    "worst_verdict",
]
