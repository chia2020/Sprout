from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")
    app_env: str = "development"
    database_url: str | None = None
    supabase_url: str = "http://127.0.0.1:54321"
    cors_origins: str = "http://localhost:5173"
    allow_draft_content: bool = False

    @property
    def is_production(self) -> bool:
        return self.app_env.lower() == "production"

@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    if settings.is_production and settings.allow_draft_content:
        raise ValueError("ALLOW_DRAFT_CONTENT cannot be enabled in production")
    return settings
