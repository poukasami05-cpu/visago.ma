"""POST /v1/analyze — signed webhook that accepts an analysis job."""

from __future__ import annotations

from collections.abc import Callable
from typing import cast

from fastapi import APIRouter, BackgroundTasks, HTTPException, Request
from pydantic import BaseModel, ValidationError

from app.core.config import Settings
from app.core.schemas import AnalyzeRequest
from app.core.security import verify_signature

router = APIRouter(tags=["analyze"])

BackgroundProcessor = Callable[[AnalyzeRequest], None]


class AnalyzeAcceptedResponse(BaseModel):
    accepted: bool = True


def _get_settings(request: Request) -> Settings:
    return cast(Settings, request.app.state.settings)


def _get_processor(request: Request) -> BackgroundProcessor | None:
    candidate: object = getattr(request.app.state, "background_processor", None)
    if callable(candidate):
        return cast(BackgroundProcessor, candidate)
    return None


@router.post("/v1/analyze", status_code=202, response_model=AnalyzeAcceptedResponse)
async def analyze_dossier(
    request: Request, background_tasks: BackgroundTasks
) -> AnalyzeAcceptedResponse:
    """Verify the HMAC signature and enqueue the dossier analysis."""

    settings = _get_settings(request)
    if not settings.ai_webhook_secret:
        raise HTTPException(status_code=503, detail="Signature non configurée.")

    raw_body = await request.body()
    signature = request.headers.get("x-visago-signature")
    timestamp_header = request.headers.get("x-visago-timestamp")
    if not verify_signature(
        settings.ai_webhook_secret,
        raw_body,
        signature,
        timestamp_header=timestamp_header,
    ):
        raise HTTPException(status_code=401, detail="Signature invalide.")

    try:
        payload = AnalyzeRequest.model_validate_json(raw_body)
    except ValidationError as exc:
        raise HTTPException(status_code=422, detail="Requête invalide.") from exc

    processor = _get_processor(request)
    if processor is not None:
        background_tasks.add_task(processor, payload)

    return AnalyzeAcceptedResponse(accepted=True)
