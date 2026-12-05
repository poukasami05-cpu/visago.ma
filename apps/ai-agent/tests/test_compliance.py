"""Consistency rules: expiry windows and name matching."""

from __future__ import annotations

from datetime import date

from app.agents.compliance_node import check_consistency, names_match
from app.agents.state import ExtractResult
from app.core.schemas import ApplicantInfo

TODAY = date(2026, 1, 1)


def _applicant(planned_return: date | None = None) -> ApplicantInfo:
    return ApplicantInfo(
        firstName="Mohamed",
        lastName="Alaoui",
        birthDate=date(1990, 1, 1),
        nationality="MA",
        plannedReturnDate=planned_return,
    )


def test_names_match_handles_accents_and_order() -> None:
    applicant = _applicant()
    assert names_match(applicant, "MOHAMED ALAOUI") is True
    assert names_match(applicant, "ALAOUI MOHAMED") is True
    assert names_match(applicant, "JEAN DUPONT") is False


def test_passport_must_be_valid_three_months_after_return() -> None:
    applicant = _applicant(planned_return=date(2030, 6, 1))
    expired = ExtractResult(
        full_name="MOHAMED ALAOUI",
        expiry_date="2030-08-01",
    )
    result = check_consistency(applicant, expired, "passport", today=TODAY)
    assert result.verdict == "PROBLEM"
    assert any("3 mois" in reason for reason in result.reasons)


def test_passport_with_enough_validity_is_ok() -> None:
    applicant = _applicant(planned_return=date(2030, 6, 1))
    valid = ExtractResult(full_name="MOHAMED ALAOUI", expiry_date="2032-01-01")
    result = check_consistency(applicant, valid, "passport", today=TODAY)
    assert result.verdict == "OK"


def test_expired_passport_without_return_date_is_problem() -> None:
    expired = ExtractResult(full_name="MOHAMED ALAOUI", expiry_date="2020-01-01")
    result = check_consistency(_applicant(), expired, "passport", today=TODAY)
    assert result.verdict == "PROBLEM"
    assert any("expiré" in reason for reason in result.reasons)


def test_missing_passport_expiry_is_warning() -> None:
    result = check_consistency(_applicant(), ExtractResult(), "passport", today=TODAY)
    assert result.verdict == "WARNING"


def test_expired_cin_is_problem() -> None:
    expired = ExtractResult(document_number="AB123456", expiry_date="2020-01-01")
    result = check_consistency(_applicant(), expired, "cinRecto", today=TODAY)
    assert result.verdict == "PROBLEM"
    assert any("CIN est expirée" in reason for reason in result.reasons)


def test_valid_cin_is_ok() -> None:
    valid = ExtractResult(document_number="AB123456", expiry_date="2031-01-01")
    result = check_consistency(_applicant(), valid, "cinRecto", today=TODAY)
    assert result.verdict == "OK"


def test_name_mismatch_is_problem() -> None:
    mismatched = ExtractResult(full_name="JEAN DUPONT", expiry_date="2032-01-01")
    result = check_consistency(_applicant(), mismatched, "passport", today=TODAY)
    assert result.verdict == "PROBLEM"
    assert any("nom" in reason.lower() for reason in result.reasons)
