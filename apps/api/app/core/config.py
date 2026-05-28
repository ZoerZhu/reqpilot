from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "ReqPilot API"
    api_prefix: str = "/api/v1"
    database_url: str = "postgresql+asyncpg://reqpilot:password@localhost:5432/reqpilot"
    jwt_secret: str = Field(default="dev-only-change-this-jwt-secret-at-least-32-characters", min_length=32)
    credential_encryption_secret: str | None = None
    jwt_algorithm: str = "HS256"
    access_token_minutes: int = Field(default=15, ge=1, le=1440)
    refresh_token_days: int = Field(default=14, ge=1, le=90)
    access_cookie_name: str = "reqpilot_access"
    refresh_cookie_name: str = "reqpilot_refresh"
    cookie_secure: bool = False
    frontend_origin: str = "http://localhost:3000"
    enable_remote_model_calls: bool = False
    model_request_timeout_seconds: float = Field(default=30, ge=1, le=120)


@lru_cache
def get_settings() -> Settings:
    return Settings()
