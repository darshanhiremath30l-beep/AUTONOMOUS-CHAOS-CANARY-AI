import json
from typing import List, Union
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

    APP_NAME: str = "FaultNova"
    APP_VERSION: str = "0.1.0"
    APP_ENV: str = "development"
    DEBUG: bool = True
    PORT: int = 8000
    HOST: str = "0.0.0.0"

    # CORS
    CORS_ORIGINS: Union[List[str], str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000"
    ]

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> List[str]:
        if isinstance(v, str):
            try:
                parsed = json.loads(v)
                if isinstance(parsed, list):
                    return parsed
            except Exception:
                return [i.strip() for i in v.split(",") if i.strip()]
        return v

    # Database
    # Defaults to SQLite for local friction-free development; easily points to PostgreSQL in Docker / Prod
    DATABASE_URL: str = "sqlite:///./chaos_canary.db"

    # Redis URL
    REDIS_URL: str = "redis://localhost:6379/0"

    # Google Gemini AI Configuration
    # Uses the official google-genai SDK
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-3.5-flash-lite"

    # Multi-tenant Dev Context (Phase 2 Auth Deferred)
    DEV_ORGANIZATION_ID: str = "org_default_dev"
    DEV_USER_ID: str = "user_dev_neo"
    DEV_PROJECT_ID: str = "proj_default_chaos"

    # Security & Limits
    MAX_UPLOAD_SIZE_MB: int = 25
    MAX_CONTEXT_FILE_SIZE_KB: int = 100
    ALLOWED_TARGET_DOMAINS: Union[List[str], str] = ["localhost", "127.0.0.1", "example.com"]

    @field_validator("ALLOWED_TARGET_DOMAINS", mode="before")
    @classmethod
    def assemble_allowed_domains(cls, v: Union[str, List[str]]) -> List[str]:
        if isinstance(v, str):
            try:
                parsed = json.loads(v)
                if isinstance(parsed, list):
                    return parsed
            except Exception:
                return [i.strip() for i in v.split(",") if i.strip()]
        return v


settings = Settings()
