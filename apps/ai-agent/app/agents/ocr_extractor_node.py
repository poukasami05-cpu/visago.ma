"""Deterministic extraction of MRZ and CIN metadata.

The deterministic pipeline has no OCR engine: MRZ parsing runs on text that is
already machine-readable (for example a PDF text layer). When no text is
available the document is reported as ``WARNING`` ("non lisible
automatiquement") while quality and consistency checks still run. Raw MRZ
values stay in memory and are never serialized.
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from datetime import date

from mrz.checker.td3 import TD3CodeChecker

from app.agents.state import ExtractResult, FetchedDocument, PipelineState
from app.core.schemas import Verdict

MRZ_LINE_LENGTH = 44
_NON_MRZ_CHARS = re.compile(r"[^A-Z0-9<]")
_CIN_NUMBER_PATTERN = re.compile(r"\b[A-Z]{1,2}\d{5,7}\b|\b\d{6,8}\b")
_DATE_PATTERN = re.compile(r"\b\d{1,4}[/.\-]\d{1,2}[/.\-]\d{1,4}\b")
PASSPORT_SLOTS = frozenset({"passport"})
CIN_SLOTS = frozenset({"cinRecto", "cinVerso"})


@dataclass(frozen=True, slots=True)
class ParsedMrz:
    full_name: str | None
    document_number: str | None
    expiry_date: str | None
    valid: bool
    raw: str


def _clean_mrz_line(line: str) -> str:
    return _NON_MRZ_CHARS.sub("", line.upper())


def find_mrz_lines(text: str) -> str | None:
    """Locate two consecutive TD3 lines (44 characters each)."""

    candidates = [_clean_mrz_line(line) for line in text.replace("\r", "\n").split("\n")]
    for index in range(len(candidates) - 1):
        first, second = candidates[index], candidates[index + 1]
        if (
            len(first) == MRZ_LINE_LENGTH
            and len(second) == MRZ_LINE_LENGTH
            and first.startswith("P")
        ):
            return f"{first}\n{second}"
    return None


def parse_mrz_expiry(value: str) -> date | None:
    """Parse a ``YYMMDD`` MRZ expiry date as a 20xx date."""

    cleaned = value.strip()
    if len(cleaned) != 6 or not cleaned.isdigit():
        return None
    year = 2000 + int(cleaned[0:2])
    month = int(cleaned[2:4])
    day = int(cleaned[4:6])
    try:
        return date(year, month, day)
    except ValueError:
        return None


def parse_text_date(value: str) -> date | None:
    """Parse a free-form date such as ``12/03/2031`` or ``2031-03-12``."""

    parts = [int(part) for part in re.split(r"[^0-9]+", value) if part]
    if len(parts) != 3:
        return None
    try:
        if parts[0] > 31:
            year, month, day = parts
        else:
            day, month, year = parts
        if year < 100:
            year += 2000
        return date(year, month, day)
    except ValueError:
        return None


def parse_mrz(mrz_code: str) -> ParsedMrz | None:
    """Parse and checksum-validate a TD3 passport MRZ."""

    code = mrz_code.strip()
    if "\n" not in code:
        found = find_mrz_lines(code)
        if found is None:
            return None
        code = found

    try:
        checker = TD3CodeChecker(code)
        valid = bool(checker)
        fields = checker.fields()
    except Exception:  # noqa: BLE001 - malformed input must not crash the pipeline
        return None

    surname = str(getattr(fields, "surname", "")).replace("<", " ").strip()
    given_names = str(getattr(fields, "name", "")).replace("<", " ").strip()
    full_name = " ".join(part for part in (given_names, surname) if part) or None
    number = str(getattr(fields, "document_number", "")).replace("<", "").strip() or None
    expiry = parse_mrz_expiry(str(getattr(fields, "expiry_date", "")))

    return ParsedMrz(
        full_name=full_name,
        document_number=number,
        expiry_date=expiry.isoformat() if expiry else None,
        valid=valid,
        raw=code,
    )


def extract_cin_metadata(text: str) -> tuple[str | None, str | None]:
    """Extract a CIN-like number and an expiry date from plain text.

    The number pattern is generic (letters + digits or 6-8 digits); the expiry
    date is only read when the text explicitly mentions ``EXPIR``.
    """

    upper = text.upper()
    numbers = _CIN_NUMBER_PATTERN.findall(upper)
    number = numbers[0] if numbers else None

    expiry: date | None = None
    if "EXPIR" in upper:
        match = _DATE_PATTERN.search(upper)
        if match:
            expiry = parse_text_date(match.group(0))

    return number, expiry.isoformat() if expiry else None


def payload_text(content: bytes, content_type: str | None) -> str:
    """Return the machine-readable text of a payload when available.

    Only PDF payloads are inspected; image pixels are not OCRed in the
    deterministic path.
    """

    if content_type == "application/pdf" or content.startswith(b"%PDF"):
        return content.decode("latin-1", errors="ignore")
    return ""


def extract_document(document: FetchedDocument) -> ExtractResult:
    """Extract MRZ/CIN fields for a single document."""

    if document.fetch_error is not None or document.content is None:
        return ExtractResult(
            confidence=0.0,
            verdict="PROBLEM",
            reasons=("Extraction impossible: document non téléchargé.",),
        )

    if document.slot in PASSPORT_SLOTS:
        text = payload_text(document.content, document.content_type)
        found = find_mrz_lines(text)
        parsed = parse_mrz(found) if found is not None else None
        if parsed is None:
            return ExtractResult(
                confidence=0.4,
                verdict="WARNING",
                reasons=(
                    "Zone MRZ non lisible automatiquement (photo ou OCR non disponible).",
                ),
            )
        if parsed.valid:
            return ExtractResult(
                full_name=parsed.full_name,
                document_number=parsed.document_number,
                expiry_date=parsed.expiry_date,
                mrz_valid=True,
                confidence=0.95,
                verdict="OK",
                reasons=("MRZ du passeport lue et somme de contrôle valide.",),
                raw_mrz=parsed.raw,
            )
        return ExtractResult(
            full_name=parsed.full_name,
            document_number=parsed.document_number,
            expiry_date=parsed.expiry_date,
            mrz_valid=False,
            confidence=0.5,
            verdict="PROBLEM",
            reasons=("La somme de contrôle de la MRZ est invalide.",),
            raw_mrz=parsed.raw,
        )

    if document.slot in CIN_SLOTS:
        text = payload_text(document.content, document.content_type)
        number, expiry = extract_cin_metadata(text)
        if number is None and expiry is None:
            return ExtractResult(
                confidence=0.4,
                verdict="WARNING",
                reasons=("Numéro de CIN non lisible automatiquement.",),
            )
        reasons: list[str] = []
        verdict: Verdict = "OK"
        confidence = 0.7
        if number is not None:
            reasons.append("Numéro de CIN extrait.")
        if expiry is not None:
            reasons.append("Date d'expiration de la CIN extraite.")
        else:
            reasons.append("Date d'expiration de la CIN non détectée.")
            verdict = "WARNING"
            confidence = 0.55
        return ExtractResult(
            document_number=number,
            expiry_date=expiry,
            confidence=confidence,
            verdict=verdict,
            reasons=tuple(reasons),
        )

    return ExtractResult(confidence=1.0, verdict="OK", reasons=())


def ocr_extractor_node(state: PipelineState) -> dict[str, object]:
    """LangGraph node: extract fields for every fetched document."""

    extracted = {
        document.document_id: extract_document(document)
        for document in state["fetched"]
    }
    return {"extracted": extracted}
