"""LangGraph composition of the deterministic AI pre-check pipeline.

If LangGraph cannot be imported, an equivalent sequential graph exposing the
same ``invoke`` method is compiled so callers are unaffected.
"""

from __future__ import annotations

from collections.abc import Callable
from datetime import UTC, datetime
from typing import Any, Protocol, cast

from app.agents.classifier_node import classifier_node
from app.agents.compliance_node import compliance_node
from app.agents.ocr_extractor_node import ocr_extractor_node
from app.agents.quality_check_node import quality_check_node
from app.agents.state import (
    ConsistencyResult,
    ExtractResult,
    FetchedDocument,
    PipelineState,
    QualityResult,
    SlotMatchResult,
    worst_verdict,
)
from app.core.masking import mask_value
from app.core.schemas import (
    AiAnalysisReport,
    DocumentFinding,
    ExtractedData,
    QualityMetrics,
    Resolution,
    Verdict,
)
from app.services.storage_fetcher import StorageFetchError

try:
    from langgraph.graph import END, START, StateGraph

    LANGGRAPH_AVAILABLE = True
except ImportError:  # pragma: no cover - exercised only without langgraph
    LANGGRAPH_AVAILABLE = False

NodeFn = Callable[[PipelineState], dict[str, object]]
VERDICT_LABELS: dict[Verdict, str] = {
    "OK": "conforme",
    "WARNING": "à vérifier",
    "PROBLEM": "problématique",
}


class CompiledGraph(Protocol):
    """Minimal interface shared by LangGraph and the sequential fallback."""

    def invoke(self, state: PipelineState) -> PipelineState: ...


def fetch_node(state: PipelineState) -> dict[str, object]:
    """Download every document into memory, capturing individual failures."""

    request = state["request"]
    fetcher = state["fetcher"]
    fetched: list[FetchedDocument] = []
    for document in request.documents:
        try:
            result = fetcher.fetch(
                document.download_url,
                expected_mime=document.mime_type,
                declared_size=document.size_bytes,
            )
        except StorageFetchError as exc:
            fetched.append(
                FetchedDocument(
                    document_id=document.document_id,
                    slot=document.slot,
                    file_name=document.file_name,
                    mime_type=document.mime_type,
                    size_bytes=document.size_bytes,
                    download_url=document.download_url,
                    fetch_error=str(exc),
                )
            )
            continue
        fetched.append(
            FetchedDocument(
                document_id=document.document_id,
                slot=document.slot,
                file_name=document.file_name,
                mime_type=document.mime_type,
                size_bytes=document.size_bytes,
                download_url=document.download_url,
                content=result.content,
                content_type=result.content_type,
            )
        )
    return {"fetched": fetched}


def _dedupe(reasons: list[str]) -> list[str]:
    seen: set[str] = set()
    ordered: list[str] = []
    for reason in reasons:
        if reason and reason not in seen:
            seen.add(reason)
            ordered.append(reason)
    return ordered


def _combined_confidence(values: list[float]) -> float:
    if not values:
        return 0.0
    return round(max(0.0, min(1.0, min(values))), 2)


def _report_reasons(
    classified: SlotMatchResult,
    quality: QualityResult,
    extracted: ExtractResult,
    consistency: ConsistencyResult,
) -> list[str]:
    reasons = [
        *classified.reasons,
        *quality.reasons,
        *extracted.reasons,
        *consistency.reasons,
    ]
    return _dedupe(reasons)


def _summary(counts: dict[Verdict, int], total: int, overall: Verdict) -> str:
    if total == 0:
        return (
            "Aucun document à analyser. "
            "Ce pré-contrôle automatique est indicatif et ne remplace pas "
            "l'avis d'un conseiller Visago."
        )
    return (
        f"Pré-contrôle automatique de {total} document(s) : "
        f"{counts['OK']} conforme(s), {counts['WARNING']} à vérifier, "
        f"{counts['PROBLEM']} problématique(s). "
        f"Verdict global : {VERDICT_LABELS[overall]}. "
        "Ce résultat est indicatif et ne remplace pas la décision d'un conseiller Visago."
    )


def _build_finding(
    document_id: str,
    slot: str,
    classified: SlotMatchResult,
    quality: QualityResult,
    extracted: ExtractResult,
    consistency: ConsistencyResult,
) -> DocumentFinding:
    verdict = worst_verdict(
        [classified.verdict, quality.verdict, extracted.verdict, consistency.verdict]
    )
    resolution = (
        Resolution(width=quality.width, height=quality.height)
        if quality.width is not None and quality.height is not None
        else None
    )
    return DocumentFinding(
        document_id=document_id,
        slot=slot,
        verdict=verdict,
        confidence=_combined_confidence(
            [
                classified.confidence,
                quality.confidence,
                extracted.confidence,
                consistency.confidence,
            ]
        ),
        reasons=_report_reasons(classified, quality, extracted, consistency),
        quality=QualityMetrics(
            blur_score=quality.blur_score,
            resolution=resolution,
            glare_score=quality.glare_score,
        ),
        extracted=ExtractedData(
            full_name_masked=mask_value(extracted.full_name),
            document_number_masked=mask_value(extracted.document_number),
            expiry_date=extracted.expiry_date,
            mrz_valid=extracted.mrz_valid,
        ),
    )


def report_node(state: PipelineState) -> dict[str, object]:
    """Assemble per-document findings, the overall verdict and the summary."""

    request = state["request"]
    settings = state["settings"]
    classified = state.get("classified", {})
    quality = state.get("quality", {})
    extracted = state.get("extracted", {})
    consistency = state.get("consistency", {})

    findings: list[DocumentFinding] = []
    for document in state["fetched"]:
        document_id = document.document_id
        finding = _build_finding(
            document_id,
            document.slot,
            classified.get(
                document_id,
                SlotMatchResult(
                    None,
                    False,
                    True,
                    0.0,
                    "PROBLEM",
                    ("Classification indisponible.",),
                ),
            ),
            quality.get(
                document_id,
                QualityResult(
                    None,
                    None,
                    None,
                    None,
                    0.0,
                    "PROBLEM",
                    ("Qualité non évaluée.",),
                ),
            ),
            extracted.get(document_id, ExtractResult()),
            consistency.get(document_id, ConsistencyResult(0.5, "OK")),
        )
        findings.append(finding)

    overall = (
        worst_verdict([finding.verdict for finding in findings])
        if findings
        else "PROBLEM"
    )

    counts: dict[Verdict, int] = {"OK": 0, "WARNING": 0, "PROBLEM": 0}
    for finding in findings:
        counts[finding.verdict] += 1

    summary = _summary(counts, len(findings), overall)
    generated_at = datetime.now(UTC)

    if settings.llm_enabled:
        provider = settings.ai_provider.strip() or "openai-compatible"
        model = settings.ai_model.strip() or None
    else:
        provider = "deterministic"
        model = None

    report = AiAnalysisReport(
        application_id=request.application_id,
        reference=request.reference,
        provider=provider,
        model=model,
        documents=findings,
        overall_verdict=overall,
        summary=summary,
        generated_at=generated_at,
    )
    return {
        "findings": findings,
        "overall_verdict": overall,
        "summary": summary,
        "generated_at": generated_at,
        "report": report,
    }


NODE_SEQUENCE: tuple[tuple[str, NodeFn], ...] = (
    ("fetch", fetch_node),
    ("classify", classifier_node),
    ("quality", quality_check_node),
    ("extract", ocr_extractor_node),
    ("compliance", compliance_node),
    ("report", report_node),
)


class SequentialGraph:
    """Deterministic fallback that runs the same nodes in order."""

    def __init__(self, nodes: tuple[tuple[str, NodeFn], ...]) -> None:
        self._nodes = nodes

    def invoke(self, state: PipelineState) -> PipelineState:
        current: dict[str, object] = {**state}
        for _, node in self._nodes:
            current.update(node(cast(PipelineState, current)))
        return cast(PipelineState, current)

    def compile(self) -> SequentialGraph:
        return self


def build_graph() -> CompiledGraph:
    """Build and compile the LangGraph graph (or the sequential fallback)."""

    if LANGGRAPH_AVAILABLE:
        builder = StateGraph(PipelineState)
        for name, node in NODE_SEQUENCE:
            builder.add_node(name, cast(Any, node))
        builder.add_edge(START, NODE_SEQUENCE[0][0])
        for (current_name, _), (next_name, _) in zip(
            NODE_SEQUENCE, NODE_SEQUENCE[1:], strict=False
        ):
            builder.add_edge(current_name, next_name)
        builder.add_edge(NODE_SEQUENCE[-1][0], END)
        return cast(CompiledGraph, builder.compile())
    return SequentialGraph(NODE_SEQUENCE).compile()


graph: CompiledGraph = build_graph()
