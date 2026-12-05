"""Local pytest fixtures."""

from __future__ import annotations

import pytest

from app.core.config import Settings
from tests.helpers import (
    blurred_image,
    encode_png,
    glare_image,
    low_res_image,
    make_settings,
    sharp_image,
)


@pytest.fixture
def settings() -> Settings:
    return make_settings()


@pytest.fixture
def sharp_png() -> bytes:
    return encode_png(sharp_image())


@pytest.fixture
def blurred_png() -> bytes:
    return encode_png(blurred_image())


@pytest.fixture
def low_res_png() -> bytes:
    return encode_png(low_res_image())


@pytest.fixture
def glare_png() -> bytes:
    return encode_png(glare_image())
