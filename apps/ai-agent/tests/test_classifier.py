"""Slot classification heuristics."""

from __future__ import annotations

from app.agents.classifier_node import classify_document, detect_slot_from_filename
from app.agents.state import FetchedDocument
from tests.helpers import encode_png, sharp_image


def _document(
    slot: str,
    file_name: str,
    *,
    mime_type: str = "image/png",
    content: bytes | None = None,
    error: str | None = None,
) -> FetchedDocument:
    return FetchedDocument(
        document_id="doc_1",
        slot=slot,
        file_name=file_name,
        mime_type=mime_type,
        size_bytes=2048,
        download_url="https://storage.test/doc",
        content=encode_png(sharp_image()) if content is None and error is None else content,
        content_type=mime_type,
        fetch_error=error,
    )


def test_filename_hints_are_detected() -> None:
    assert detect_slot_from_filename("mon_passeport.png") == "passport"
    assert detect_slot_from_filename("cin_recto.jpg") == "cinRecto"
    assert detect_slot_from_filename("carte_cin_verso.jpg") == "cinVerso"
    assert detect_slot_from_filename("photo_identite.png") == "photo"
    assert detect_slot_from_filename("cin.jpg") == "cin"
    assert detect_slot_from_filename("scan.png") is None


def test_matching_passport_is_ok() -> None:
    result = classify_document(_document("passport", "passeport.png"))
    assert result.matches is True
    assert result.verdict == "OK"
    assert result.detected_slot == "passport"


def test_unknown_filename_is_warning() -> None:
    result = classify_document(_document("passport", "scan.png"))
    assert result.matches is False
    assert result.uncertain is True
    assert result.verdict == "WARNING"


def test_conflicting_slot_is_problem() -> None:
    result = classify_document(_document("passport", "cin_recto.jpg"))
    assert result.matches is False
    assert result.verdict == "PROBLEM"
    assert any("déclaré" in reason for reason in result.reasons)


def test_generic_cin_is_warning() -> None:
    result = classify_document(_document("cinRecto", "cin.jpg"))
    assert result.matches is True
    assert result.verdict == "WARNING"
    assert result.uncertain is True


def test_magic_bytes_mismatch_is_problem() -> None:
    result = classify_document(
        _document("passport", "passeport.png", mime_type="application/pdf")
    )
    assert result.verdict == "PROBLEM"
    assert any("type déclaré" in reason for reason in result.reasons)


def test_fetch_error_is_problem() -> None:
    result = classify_document(_document("passport", "passeport.png", error="boom"))
    assert result.verdict == "PROBLEM"
    assert result.matches is False
    assert result.confidence == 0.0
