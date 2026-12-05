"""Shared test helpers: synthetic images and mocked storage."""

from __future__ import annotations

from datetime import date

import cv2
import httpx
import numpy as np

from app.core.config import Settings
from app.core.schemas import AnalyzeRequest, ApplicantInfo, DocumentRef
from app.services.storage_fetcher import StorageFetcher


def _base_image(width: int = 1000, height: int = 640) -> np.ndarray:
    rng = np.random.default_rng(42)
    background = np.full((height, width, 3), 205, dtype=np.uint8)
    noise = rng.integers(-18, 19, background.shape, dtype=np.int16)
    image = np.clip(background.astype(np.int16) + noise, 0, 255).astype(np.uint8)
    cv2.rectangle(image, (40, 40), (width - 40, height - 40), (30, 30, 30), 3)
    cv2.putText(
        image,
        "ROYAUME DU MAROC",
        (70, 110),
        cv2.FONT_HERSHEY_SIMPLEX,
        1.2,
        (20, 20, 120),
        3,
    )
    cv2.putText(
        image,
        "CARTE NATIONALE",
        (70, 170),
        cv2.FONT_HERSHEY_SIMPLEX,
        1.0,
        (20, 20, 120),
        2,
    )
    for offset, text in enumerate(
        (
            "NOM: ALAOUI",
            "PRENOM: MOHAMED",
            "ID: AB1234567",
            "DATE NAISSANCE: 01/01/1990",
            "EXPIRATION: 01/01/2032",
        )
    ):
        cv2.putText(
            image,
            text,
            (70, 260 + offset * 60),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.9,
            (40, 40, 40),
            2,
        )
    for x in range(100, width, 120):
        cv2.line(image, (x, 40), (x, height - 40), (90, 90, 90), 1)
    return image


def sharp_image() -> np.ndarray:
    return _base_image()


def blurred_image() -> np.ndarray:
    return cv2.GaussianBlur(_base_image(), (41, 41), 0)


def low_res_image() -> np.ndarray:
    return cv2.resize(_base_image(), (320, 205), interpolation=cv2.INTER_AREA)


def glare_image() -> np.ndarray:
    image = _base_image().copy()
    image[:, 500:] = 255
    return image


def encode_png(image: np.ndarray) -> bytes:
    success, buffer = cv2.imencode(".png", image)
    assert success
    return bytes(buffer.tobytes())


def make_settings(**overrides: object) -> Settings:
    values: dict[str, object] = {
        "ai_webhook_secret": "test-secret",
        "api_base_url": "http://api.test",
        "ai_agent_url": "http://agent.test",
        "ai_provider": "",
        "ai_api_key": "",
        "ai_model": "",
        "mongodb_uri": "",
        "mongodb_db": "visago_test",
        "log_level": "warning",
    }
    values.update(overrides)
    return Settings(**values)  # type: ignore[arg-type]


def build_request(
    documents: list[DocumentRef],
    *,
    planned_return_date: date | None = None,
) -> AnalyzeRequest:
    return AnalyzeRequest(
        applicationId="app_1",
        reference="VSG-26-ABCD",
        locale="fr",
        applicant=ApplicantInfo(
            firstName="Mohamed",
            lastName="Alaoui",
            birthDate=date(1990, 1, 1),
            nationality="MA",
            plannedReturnDate=planned_return_date,
        ),
        documents=documents,
    )


def image_document(
    document_id: str,
    slot: str,
    url: str,
    file_name: str,
    *,
    mime_type: str = "image/png",
    size_bytes: int = 1024,
) -> DocumentRef:
    return DocumentRef(
        documentId=document_id,
        slot=slot,
        fileName=file_name,
        mimeType=mime_type,
        sizeBytes=size_bytes,
        downloadUrl=url,
    )


def mock_fetcher(routes: dict[str, tuple[bytes, str]]) -> StorageFetcher:
    def handler(request: httpx.Request) -> httpx.Response:
        route = routes.get(str(request.url))
        if route is None:
            return httpx.Response(404, content=b"not found")
        content, content_type = route
        return httpx.Response(
            200, content=content, headers={"content-type": content_type}
        )

    client = httpx.Client(transport=httpx.MockTransport(handler))
    return StorageFetcher(client=client)
