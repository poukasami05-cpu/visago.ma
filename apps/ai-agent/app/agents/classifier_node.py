"""Document slot classification.

The classifier uses the declared slot, the filename, the declared MIME type,
magic bytes and (for images) the orientation to decide whether a document
really matches the slot. Uncertain cases produce a ``WARNING`` rather than a
``PROBLEM``.
"""

from __future__ import annotations

from typing import Any, cast

import cv2
import numpy as np

from app.agents.state import FetchedDocument, PipelineState, SlotMatchResult
from app.core.schemas import Verdict

SLOT_LABELS: dict[str, str] = {
    "photo": "photo d'identité",
    "passport": "passeport",
    "cinRecto": "CIN recto",
    "cinVerso": "CIN verso",
    "extras": "justificatif complémentaire",
}
CIN_SLOTS = frozenset({"cinRecto", "cinVerso"})
LANDSCAPE_SLOTS = frozenset({"passport", "cinRecto", "cinVerso"})


def sniff_content_type(content: bytes) -> str | None:
    """Return a detected MIME type from magic bytes, or ``None``."""

    if content.startswith(b"%PDF"):
        return "application/pdf"
    if content.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if content.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    return None


def image_dimensions(content: bytes | None) -> tuple[int | None, int | None]:
    """Decode an image only to read its dimensions."""

    if not content:
        return None, None
    buffer = np.frombuffer(content, dtype=np.uint8)
    decoded: object = cv2.imdecode(buffer, cv2.IMREAD_COLOR)
    if decoded is None:
        return None, None
    image = cast(np.ndarray[Any, Any], decoded)
    height = int(image.shape[0])
    width = int(image.shape[1])
    return width, height


def detect_slot_from_filename(file_name: str) -> str | None:
    """Guess a slot from a filename, returning ``cin`` when the side is unknown."""

    lowered = file_name.lower()
    if "passport" in lowered or "passeport" in lowered:
        return "passport"
    if "cin" in lowered or "carte" in lowered:
        if any(word in lowered for word in ("verso", "back", "arriere", "arrière")):
            return "cinVerso"
        if any(word in lowered for word in ("recto", "front", "avant")):
            return "cinRecto"
        return "cin"
    if "photo" in lowered or "identite" in lowered or "identité" in lowered:
        return "photo"
    if any(
        word in lowered
        for word in ("justificatif", "releve", "relevé", "extrait", "facture", "bank")
    ):
        return "extras"
    return None


def _slot_label(slot: str) -> str:
    return SLOT_LABELS.get(slot, slot)


def classify_document(document: FetchedDocument) -> SlotMatchResult:
    """Classify one fetched document against its declared slot."""

    slot = document.slot
    label = _slot_label(slot)

    if document.fetch_error is not None or document.content is None:
        return SlotMatchResult(
            detected_slot=None,
            matches=False,
            uncertain=False,
            confidence=0.0,
            verdict="PROBLEM",
            reasons=(f"Le document « {label} » n'a pas pu être téléchargé.",),
        )

    reasons: list[str] = []
    verdict: Verdict = "OK"
    uncertainty = False

    detected_type = sniff_content_type(document.content)
    declared_type = (document.mime_type or "").lower()
    accepted_declared = {"image/jpeg", "image/png", "application/pdf"}
    if (
        detected_type is not None
        and declared_type in accepted_declared
        and detected_type != declared_type
    ):
        reasons.append("Le contenu réel du fichier ne correspond pas au type déclaré.")
        verdict = "PROBLEM"

    width, height = image_dimensions(document.content)

    detected_slot = detect_slot_from_filename(document.file_name)
    matches = False
    confidence = 0.5

    if detected_slot == slot:
        matches = True
        confidence = 0.95
    elif detected_slot == "cin" and slot in CIN_SLOTS:
        matches = True
        uncertainty = True
        confidence = 0.65
        reasons.append(
            "Le côté de la CIN (recto/verso) n'est pas confirmé par le nom du fichier."
        )
    elif detected_slot is None:
        if slot == "extras":
            matches = True
            uncertainty = True
            confidence = 0.55
            reasons.append("Type de justificatif non confirmé automatiquement.")
        elif slot == "photo" and width is not None and height is not None and height > width:
            matches = True
            uncertainty = True
            confidence = 0.6
            reasons.append("Photo d'identité supposée (format portrait), à confirmer.")
        else:
            matches = False
            uncertainty = True
            confidence = 0.5
            reasons.append(
                f"Impossible de confirmer automatiquement qu'il s'agit bien d'un(e) {label}."
            )
    else:
        matches = False
        confidence = 0.25
        reasons.append(
            f"Le fichier semble correspondre à « {_slot_label(detected_slot)} » "
            f"mais il est déclaré comme « {label} »."
        )
        verdict = "PROBLEM"

    if verdict != "PROBLEM":
        if uncertainty:
            verdict = "WARNING"
        else:
            reasons.append(f"Le document correspond au slot « {label} ».")

    if (
        width is not None
        and height is not None
        and slot in LANDSCAPE_SLOTS
        and height > width
    ):
        reasons.append(
            "L'image est en orientation portrait alors qu'un format paysage est attendu."
        )
        if verdict == "OK":
            verdict = "WARNING"
        confidence = min(confidence, 0.7)

    return SlotMatchResult(
        detected_slot=detected_slot,
        matches=matches,
        uncertain=uncertainty,
        confidence=confidence,
        verdict=verdict,
        reasons=tuple(reasons),
    )


def classifier_node(state: PipelineState) -> dict[str, object]:
    """LangGraph node: classify every fetched document."""

    classified = {
        document.document_id: classify_document(document)
        for document in state["fetched"]
    }
    return {"classified": classified}
