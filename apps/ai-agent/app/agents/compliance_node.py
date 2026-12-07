"""Cross-document consistency checks.

Rules:
* extracted names must match the applicant name (normalized, accent-insensitive);
* a passport must remain valid at least 3 months after the planned return date;
* an extracted CIN must not be expired.
"""

from __future__ import annotations

from datetime import date, timedelta

from dateutil.relativedelta import relativedelta

from app.agents.state import (
    ConsistencyResult,
    ExtractResult,
    PipelineState,
    worst_verdict,
)
from app.core.masking import name_tokens
from app.core.schemas import ApplicantInfo, Verdict

PASSPORT_SLOTS = frozenset({"passport"})
CIN_SLOTS = frozenset({"cinRecto", "cinVerso"})
VALIDITY_MONTHS_AFTER_RETURN = 3


def names_match(applicant: ApplicantInfo, extracted_name: str) -> bool:
    """Return True when the applicant name and extracted name share enough tokens."""

    applicant_tokens = name_tokens(f"{applicant.first_name} {applicant.last_name}")
    document_tokens = name_tokens(extracted_name)
    if not applicant_tokens or not document_tokens:
        return False
    required = min(2, len(applicant_tokens))
    return len(applicant_tokens & document_tokens) >= required


def _parse_iso_date(value: str | None) -> date | None:
    if not value:
        return None
    try:
        return date.fromisoformat(value)
    except ValueError:
        return None


def check_consistency(
    applicant: ApplicantInfo,
    extracted: ExtractResult,
    slot: str,
    *,
    today: date | None = None,
) -> ConsistencyResult:
    """Apply the consistency rules for one document."""

    reference_day = today or date.today()
    reasons: list[str] = []
    verdicts: list[Verdict] = []
    confidence = 0.9

    if extracted.full_name and (slot in PASSPORT_SLOTS or slot in CIN_SLOTS):
        if names_match(applicant, extracted.full_name):
            reasons.append("Le nom extrait correspond au nom du demandeur.")
        else:
            verdicts.append("PROBLEM")
            reasons.append("Le nom extrait ne correspond pas au nom du demandeur.")
            confidence -= 0.4

    if slot in PASSPORT_SLOTS:
        expiry = _parse_iso_date(extracted.expiry_date)
        if expiry is None:
            verdicts.append("WARNING")
            reasons.append("Date d'expiration du passeport non vérifiable.")
            confidence -= 0.15
        else:
            planned_return = applicant.planned_return_date
            if planned_return is not None:
                required = planned_return + relativedelta(months=VALIDITY_MONTHS_AFTER_RETURN)
                if expiry < required:
                    verdicts.append("PROBLEM")
                    reasons.append(
                        "Le passeport expire le "
                        f"{expiry.isoformat()}, moins de "
                        f"{VALIDITY_MONTHS_AFTER_RETURN} mois après la date de retour "
                        f"prévue ({planned_return.isoformat()})."
                    )
                    confidence -= 0.4
                else:
                    reasons.append(
                        "Le passeport reste valide au moins "
                        f"{VALIDITY_MONTHS_AFTER_RETURN} mois après le retour prévu."
                    )
            elif expiry < reference_day:
                verdicts.append("PROBLEM")
                reasons.append(f"Le passeport est expiré depuis le {expiry.isoformat()}.")
                confidence -= 0.4
            elif expiry < reference_day + relativedelta(months=VALIDITY_MONTHS_AFTER_RETURN):
                verdicts.append("WARNING")
                reasons.append(f"Le passeport expire bientôt ({expiry.isoformat()}).")
                confidence -= 0.15
            else:
                reasons.append("Le passeport n'est pas expiré.")

    if slot in CIN_SLOTS:
        expiry = _parse_iso_date(extracted.expiry_date)
        if expiry is not None:
            if expiry < reference_day:
                verdicts.append("PROBLEM")
                reasons.append(f"La CIN est expirée (date d'expiration: {expiry.isoformat()}).")
                confidence -= 0.4
            elif expiry < reference_day + timedelta(days=30):
                verdicts.append("WARNING")
                reasons.append(f"La CIN expire bientôt ({expiry.isoformat()}).")
                confidence -= 0.15
            else:
                reasons.append("La CIN n'est pas expirée.")

    verdict = worst_verdict(verdicts) if verdicts else "OK"
    if not reasons:
        reasons.append("Aucune incohérence détectée.")

    return ConsistencyResult(
        confidence=round(max(0.1, min(confidence, 0.95)), 2),
        verdict=verdict,
        reasons=tuple(reasons),
    )


def compliance_node(state: PipelineState) -> dict[str, object]:
    """LangGraph node: run consistency checks for every fetched document."""

    request = state["request"]
    extracted = state.get("extracted", {})
    consistency = {
        document.document_id: check_consistency(
            request.applicant,
            extracted.get(document.document_id, ExtractResult()),
            document.slot,
        )
        for document in state["fetched"]
    }
    return {"consistency": consistency}


__all__ = [
    "CIN_SLOTS",
    "PASSPORT_SLOTS",
    "VALIDITY_MONTHS_AFTER_RETURN",
    "check_consistency",
    "compliance_node",
    "names_match",
]
