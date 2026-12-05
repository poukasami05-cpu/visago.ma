"""PII masking helpers.

Only the last four characters of a name or document number are ever kept.
Raw MRZ / ID numbers must never reach an API response or a log.
"""

from __future__ import annotations

import unicodedata

_MASK_PREFIX = "***"


def mask_value(value: str | None) -> str | None:
    """Mask a value, keeping only its last four characters.

    ``"AB1234567"`` becomes ``"***4567"``. Values shorter than four
    characters are fully hidden.
    """

    if value is None:
        return None
    cleaned = " ".join(value.split())
    if not cleaned:
        return None
    if len(cleaned) <= 4:
        return _MASK_PREFIX
    return f"{_MASK_PREFIX}{cleaned[-4:]}"


def normalize_name(value: str) -> str:
    """Return a comparison-friendly form of a name.

    Accents are removed, the text is lower-cased and everything that is not
    a letter or digit becomes a single space.
    """

    decomposed = unicodedata.normalize("NFKD", value)
    without_accents = "".join(char for char in decomposed if not unicodedata.combining(char))
    lowered = without_accents.lower().replace("<", " ")
    cleaned = "".join(char if char.isalnum() else " " for char in lowered)
    return " ".join(cleaned.split())


def name_tokens(value: str) -> set[str]:
    """Tokenise a name into normalized, non-empty tokens."""

    return {token for token in normalize_name(value).split(" ") if token}
