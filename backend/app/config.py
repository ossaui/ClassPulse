from functools import lru_cache
import secrets
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime configuration. Secrets are deliberately supplied only by the environment."""

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")
    app_name: str = "ClassPulse API"
    environment: str = "development"
    database_url: str = "sqlite:///./classpulse.db"
    jwt_secret: str = Field(default_factory=lambda: secrets.token_urlsafe(48))
    jwt_expiry_minutes: int = 120
    cors_origins: str = "http://localhost:5173,http://localhost:8080"
    max_audio_bytes: int = 6_000_000
    request_max_bytes: int = 6_500_000
    stt_provider: str = "deepgram"
    deepgram_api_key: str | None = None
    openai_api_key: str | None = None
    openai_model: str = "gpt-4.1-mini"
    ai_timeout_seconds: float = 12.0
    ai_retries: int = 1
    ai_calls_per_class_per_hour: int = 60
    ai_max_cost_per_class_per_day_usd: float = 1.0

    @property
    def allowed_origins(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    def validate_production(self) -> None:
        if self.environment.lower() == "production" and len(self.jwt_secret) < 32:
            raise ValueError("JWT_SECRET must be a unique value of at least 32 characters in production.")


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    settings.validate_production()
    return settings
