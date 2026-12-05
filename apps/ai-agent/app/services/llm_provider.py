"""Optional LLM provider abstraction.

The deterministic pipeline never requires an LLM. When ``AI_API_KEY`` is set,
an OpenAI-compatible chat-completions endpoint is used. ``AI_PROVIDER`` may be
a full base URL (for example a self-hosted gateway); otherwise the standard
OpenAI endpoint is used. ``AI_MODEL`` selects the model.
"""

from __future__ import annotations

from typing import Protocol, cast

import httpx

from app.core.config import Settings

DEFAULT_OPENAI_BASE_URL = "https://api.openai.com/v1"
DEFAULT_MODEL = "gpt-4o-mini"


class LlmError(Exception):
    """Raised when an LLM request fails or returns an unusable payload."""


class LlmProvider(Protocol):
    """Minimal interface used by the advisory copilot."""

    @property
    def name(self) -> str: ...

    @property
    def model(self) -> str: ...

    def generate(self, prompt: str, *, system: str | None = None) -> str: ...


class OpenAiCompatibleProvider:
    """Synchronous OpenAI-compatible chat completions client."""

    def __init__(
        self,
        base_url: str,
        api_key: str,
        model: str,
        *,
        client: httpx.Client | None = None,
        timeout: float = 30.0,
    ) -> None:
        self._base_url = base_url.rstrip("/")
        self._api_key = api_key
        self._model = model
        self._owns_client = client is None
        self._client = client or httpx.Client(timeout=timeout)

    @property
    def name(self) -> str:
        return "openai-compatible"

    @property
    def model(self) -> str:
        return self._model

    def close(self) -> None:
        """Close the underlying HTTP client when it is owned by this provider."""

        if self._owns_client:
            self._client.close()

    def generate(self, prompt: str, *, system: str | None = None) -> str:
        """Return the assistant text for ``prompt``."""

        messages: list[dict[str, str]] = []
        if system:
            messages.append({"role": "system", "content": system})
        messages.append({"role": "user", "content": prompt})
        payload = {"model": self._model, "messages": messages, "temperature": 0.2}
        headers = {"authorization": f"Bearer {self._api_key}"}
        try:
            response = self._client.post(
                f"{self._base_url}/chat/completions",
                json=payload,
                headers=headers,
            )
            response.raise_for_status()
        except httpx.HTTPError as exc:
            msg = "Appel au fournisseur LLM impossible."
            raise LlmError(msg) from exc

        data: object = response.json()
        if not isinstance(data, dict):
            msg = "Réponse LLM invalide."
            raise LlmError(msg)
        choices = cast(dict[str, object], data).get("choices")
        if not isinstance(choices, list) or not choices:
            msg = "Réponse LLM vide."
            raise LlmError(msg)
        first = choices[0]
        if not isinstance(first, dict):
            msg = "Réponse LLM invalide."
            raise LlmError(msg)
        message = cast(dict[str, object], first).get("message")
        if not isinstance(message, dict):
            msg = "Réponse LLM invalide."
            raise LlmError(msg)
        content = cast(dict[str, object], message).get("content")
        if not isinstance(content, str) or not content.strip():
            msg = "Contenu LLM vide."
            raise LlmError(msg)
        return content.strip()


def build_llm_provider(
    settings: Settings, *, client: httpx.Client | None = None
) -> LlmProvider | None:
    """Build a provider only when an API key is configured."""

    api_key = settings.ai_api_key.strip()
    if not api_key:
        return None

    configured = settings.ai_provider.strip()
    base_url = (
        configured
        if configured.startswith(("http://", "https://"))
        else DEFAULT_OPENAI_BASE_URL
    )
    model = settings.ai_model.strip() or DEFAULT_MODEL
    return OpenAiCompatibleProvider(base_url, api_key, model, client=client)
