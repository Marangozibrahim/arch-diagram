from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    DATABASE_URL: str = "postgresql+asyncpg://archdiagram:changeme@postgres:5432/archdiagram"
    REDIS_URL: str = "redis://redis:6379"

    ANTHROPIC_API_KEY: str
    CLAUDE_MODEL: str = "claude-sonnet-4-6"

    MAX_DIAGRAM_NODES: int = 50
    RATE_LIMIT_REQUESTS_PER_MINUTE: int = 10
    EXPORT_TIMEOUT_SECONDS: int = 30

    FRONTEND_URL: str = "http://localhost:5173"

    SESSION_SECRET: str = "change-me-in-production-use-32-random-bytes"
    SESSION_TTL_SECONDS: int = 604800  # 7 days
    SESSION_COOKIE_SECURE: bool = False


settings = Settings()
