"""Application configuration.

Settings are read from environment variables. The ``AI_WEBHOOK_SECRET`` is
never logged or exposed by any helper in this module.
"""

from __future__ import annotations

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime configuration for the AI agent.

    Every field can be overridden by its upper-case environment variable
    (for example ``ai_webhook_secret`` reads ``AI_WEBHOOK_SECRET``).
    Instances can also be built explicitly in tests.
    """

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    ai_webhook_secret: str = ""
    api_base_url: str = "http://localhost:4000"
    ai_agent_url: str = "http://localhost:8000"
    ai_provider: str = ""
    ai_api_key: str = ""
    ai_model: str = ""
    ai_timeout_ms: int = 900_000
    log_level: str = "info"
    mongodb_uri: str = ""
    mongodb_db: str = "visago"
    max_file_bytes: int = 5_242_880

    @property
    def callback_url(self) -> str:
        """Full URL of the API result webhook."""

        return f"{self.api_base_url.rstrip('/')}/v1/internal/ai-results"

    @property
    def ai_timeout_seconds(self) -> float:
        """Agent timeout converted to seconds."""

        return self.ai_timeout_ms / 1000

    @property
    def llm_enabled(self) -> bool:
        """True only when an API key is configured."""

        return bool(self.ai_api_key.strip())

    def public_summary(self) -> dict[str, object]:
        """Non-secret view of the configuration, safe to log."""

        return {
            "api_base_url": self.api_base_url,
            "ai_agent_url": self.ai_agent_url,
            "ai_provider": self.ai_provider or "deterministic",
            "ai_model": self.ai_model or None,
            "llm_enabled": self.llm_enabled,
            "log_level": self.log_level,
            "mongodb_db": self.mongodb_db,
            "max_file_bytes": self.max_file_bytes,
            "webhook_secret_configured": bool(self.ai_webhook_secret),
        }


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return the process-wide settings instance."""

    return Settings()
