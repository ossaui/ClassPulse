from functools import lru_cache
import secrets
from pydantic import Field, field_validator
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
    # "none" is required when the frontend and API live on different sites
    # (e.g. a Netlify frontend calling a Render backend). Defaults to "none"
    # in production and "lax" everywhere else.
    cookie_samesite: str | None = None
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

    @field_validator("database_url")
    @classmethod
    def _normalise_database_url(cls, value: str) -> str:
        """Accept the postgres:// URLs handed out by managed providers (Render included).

        SQLAlchemy 2.x needs the driver-qualified form; the deployed app only
        installs psycopg 3, so an unqualified postgres URL would fail at startup.
        """
        if value.startswith("postgres://"):
            return "postgresql+psycopg://" + value[len("postgres://"):]
        if value.startswith("postgresql://"):
            return "postgresql+psycopg://" + value[len("postgresql://"):]
        return value

    @property
    def allowed_origins(self) -> list[str]:
        return [origin.strip().rstrip("/") for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def session_cookie_samesite(self) -> str:
        if self.cookie_samesite:
            return self.cookie_samesite.strip().lower()
        return "none" if self.environment.lower() == "production" else "lax"

    def validate_production(self) -> None:
        if self.environment.lower() == "production" and len(self.jwt_secret) < 32:
            raise ValueError("JWT_SECRET must be a unique value of at least 32 characters in production.")


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    settings.validate_production()
    return settings
