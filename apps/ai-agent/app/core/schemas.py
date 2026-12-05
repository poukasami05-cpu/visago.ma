"""Pydantic contracts for the AI agent request and report payloads.

Field names are snake_case in Python and serialized with the camelCase aliases
expected by the TypeScript API and MongoDB schema.
"""

from __future__ import annotations

from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

Verdict = Literal["OK", "WARNING", "PROBLEM"]


class ApiModel(BaseModel):
    """Base model using camelCase aliases while accepting snake_case input."""

    model_config = ConfigDict(populate_by_name=True, extra="ignore")


class ApplicantInfo(ApiModel):
    first_name: str = Field(alias="firstName")
    last_name: str = Field(alias="lastName")
    birth_date: date | None = Field(default=None, alias="birthDate")
    nationality: str | None = None
    planned_return_date: date | None = Field(default=None, alias="plannedReturnDate")


class DocumentRef(ApiModel):
    document_id: str = Field(alias="documentId")
    slot: str
    file_name: str = Field(alias="fileName")
    mime_type: str = Field(alias="mimeType")
    size_bytes: int = Field(alias="sizeBytes")
    download_url: str = Field(alias="downloadUrl")


class AnalyzeRequest(ApiModel):
    application_id: str = Field(alias="applicationId")
    reference: str
    locale: str = "fr"
    applicant: ApplicantInfo
    documents: list[DocumentRef] = Field(default_factory=list)


class Resolution(ApiModel):
    width: int
    height: int


class QualityMetrics(ApiModel):
    blur_score: float | None = Field(alias="blurScore")
    resolution: Resolution | None
    glare_score: float | None = Field(alias="glareScore")


class ExtractedData(ApiModel):
    full_name_masked: str | None = Field(alias="fullNameMasked")
    document_number_masked: str | None = Field(alias="documentNumberMasked")
    expiry_date: str | None = Field(alias="expiryDate")
    mrz_valid: bool | None = Field(alias="mrzValid")


class DocumentFinding(ApiModel):
    document_id: str = Field(alias="documentId")
    slot: str
    verdict: Verdict
    confidence: float
    reasons: list[str]
    quality: QualityMetrics
    extracted: ExtractedData


class AiAnalysisReport(ApiModel):
    application_id: str = Field(alias="applicationId")
    reference: str
    provider: str
    model: str | None
    documents: list[DocumentFinding]
    overall_verdict: Verdict = Field(alias="overallVerdict")
    summary: str
    generated_at: datetime = Field(alias="generatedAt")
