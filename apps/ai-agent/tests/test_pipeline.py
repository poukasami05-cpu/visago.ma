"""End-to-end pipeline report shape using synthetic images only."""

from __future__ import annotations

import json
from datetime import date

from app.core.config import Settings
from app.main import run_pipeline
from tests.helpers import build_request, image_document, mock_fetcher


def test_full_pipeline_report_shape(settings: Settings, sharp_png: bytes) -> None:
    documents = [
        image_document(
            "doc_passport", "passport", "https://storage.test/passport", "passeport.png"
        ),
        image_document("doc_cin", "cinRecto", "https://storage.test/cin", "cin_recto.png"),
        image_document(
            "doc_photo", "photo", "https://storage.test/photo", "photo_identite.png"
        ),
    ]
    routes = {
        "https://storage.test/passport": (sharp_png, "image/png"),
        "https://storage.test/cin": (sharp_png, "image/png"),
        "https://storage.test/photo": (sharp_png, "image/png"),
    }
    request = build_request(documents, planned_return_date=date(2030, 6, 1))
    fetcher = mock_fetcher(routes)

    report = run_pipeline(request, settings, fetcher=fetcher)

    assert report.application_id == "app_1"
    assert report.reference == "VSG-26-ABCD"
    assert report.provider == "deterministic"
    assert report.model is None
    assert len(report.documents) == 3
    assert report.overall_verdict in {"OK", "WARNING", "PROBLEM"}
    assert "Pré-contrôle" in report.summary
    assert "conseiller" in report.summary

    for finding in report.documents:
        assert finding.verdict in {"OK", "WARNING", "PROBLEM"}
        assert 0.0 <= finding.confidence <= 1.0
        assert finding.quality.resolution is not None
        assert finding.quality.blur_score is not None
        assert finding.quality.glare_score is not None
        assert finding.extracted.full_name_masked is None
        assert finding.extracted.document_number_masked is None
        assert finding.extracted.mrz_valid is None

    payload = json.loads(report.model_dump_json(by_alias=True))
    assert payload["applicationId"] == "app_1"
    assert "overallVerdict" in payload
    assert "generatedAt" in payload
    assert "fullNameMasked" in payload["documents"][0]["extracted"]
    assert "blurScore" in payload["documents"][0]["quality"]
    assert payload["documents"][0]["documentId"] == "doc_passport"


def test_pipeline_handles_download_failure(settings: Settings) -> None:
    documents = [
        image_document(
            "doc_missing", "passport", "https://storage.test/missing", "passeport.png"
        )
    ]
    request = build_request(documents)
    fetcher = mock_fetcher({})

    report = run_pipeline(request, settings, fetcher=fetcher)

    assert len(report.documents) == 1
    finding = report.documents[0]
    assert finding.verdict == "PROBLEM"
    assert finding.quality.blur_score is None
    assert finding.quality.resolution is None
    assert report.overall_verdict == "PROBLEM"


def test_pipeline_with_no_documents(settings: Settings) -> None:
    request = build_request([])
    fetcher = mock_fetcher({})

    report = run_pipeline(request, settings, fetcher=fetcher)

    assert report.documents == []
    assert report.overall_verdict == "PROBLEM"
    assert "Aucun document" in report.summary
