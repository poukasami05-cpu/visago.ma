"""Masking and MRZ/CIN extraction."""

from __future__ import annotations

from mrz.generator.td3 import TD3CodeGenerator

from app.agents.ocr_extractor_node import (
    extract_cin_metadata,
    find_mrz_lines,
    parse_mrz,
    parse_mrz_expiry,
)
from app.core.masking import mask_value, name_tokens, normalize_name


def _valid_mrz() -> str:
    generator = TD3CodeGenerator(
        "P",
        "MAR",
        "ALAOUI",
        "MOHAMED",
        "AB1234567",
        "MAR",
        "900101",
        "M",
        "320101",
    )
    return str(generator)


def test_mask_keeps_last_four_characters_only() -> None:
    assert mask_value("AB1234567") == "***4567"
    assert mask_value("MOHAMED ALAOUI") == "***AOUI"
    assert mask_value("abc") == "***"
    assert mask_value(None) is None
    assert mask_value("   ") is None


def test_masked_value_does_not_contain_raw_value() -> None:
    raw = "AB1234567"
    masked = mask_value(raw)
    assert masked is not None
    assert raw not in masked
    assert masked.endswith(raw[-4:])


def test_normalize_name_removes_accents_and_case() -> None:
    assert normalize_name("Mohaméd  ALAOUI") == "mohamed alaoui"
    assert name_tokens("Élodie <Zahra>") == {"elodie", "zahra"}


def test_find_mrz_lines_ignores_surrounding_text() -> None:
    mrz = _valid_mrz()
    text = f"REPUBLIQUE\n{ mrz }\nFIN"
    assert find_mrz_lines(text) == mrz


def test_parse_valid_mrz() -> None:
    parsed = parse_mrz(_valid_mrz())
    assert parsed is not None
    assert parsed.valid is True
    assert parsed.document_number == "AB1234567"
    assert parsed.expiry_date == "2032-01-01"
    assert parsed.full_name is not None
    assert "ALAOUI" in parsed.full_name
    assert mask_value(parsed.document_number) == "***4567"


def test_parse_mrz_expiry_and_invalid_values() -> None:
    assert parse_mrz_expiry("320101") is not None
    assert parse_mrz_expiry("999999") is None
    assert parse_mrz_expiry("bad") is None


def test_extract_cin_metadata_without_hardcoding() -> None:
    number, expiry = extract_cin_metadata("CIN AB123456 EXPIRATION: 12/03/2031")
    assert number == "AB123456"
    assert expiry == "2031-03-12"

    number_only, no_expiry = extract_cin_metadata("Numero 12345678")
    assert number_only == "12345678"
    assert no_expiry is None
