from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "sqlite+pysqlite:///./dev.db"
    redis_url: str = "redis://localhost:6380/0"
    storage_backend: str = "local"
    local_storage_path: str = "./uploads"
    s3_endpoint: str = "http://localhost:9002"
    s3_access_key: str = "minio"
    s3_secret_key: str = "minio12345"
    s3_bucket: str = "photo-analysis"
    vision_adapter: str = "mock"
    vision_api_url: str = "https://api.openai.com/v1"
    vision_api_key: str = ""
    vision_model: str = "gpt-4o-mini"
    vision_timeout_seconds: float = 5.0
    daily_analysis_limit: int = 20
    session_ttl_hours: int = 72
    max_upload_mb: int = 20
    cors_origins: str = "http://localhost:3100"
    api_port: int = 8100
    web_port: int = 3100
    public_api_url: str = "http://localhost:8100"
    rules_dir: str = "../../config/rules"
    weather_adapter: str = "mock"
    llm_polish_enabled: bool = False


settings = Settings()
