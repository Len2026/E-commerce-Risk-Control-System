"""应用配置：从 backend/.env 读取，禁止在代码中硬编码连接串。"""

from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

# 固定指向 backend/.env，避免从不同工作目录启动时读不到配置
_ENV_FILE = Path(__file__).resolve().parents[2] / ".env"


class Settings(BaseSettings):
    """全局配置项。"""

    model_config = SettingsConfigDict(env_file=str(_ENV_FILE), env_file_encoding="utf-8", extra="ignore")

    DATABASE_URL: str = "postgresql+psycopg2://risk:risk123@127.0.0.1:5432/riskcontrol"
    REDIS_URL: str = "redis://127.0.0.1:6379/0"
    JWT_SECRET: str = "risk-control-demo-secret-change-me"
    JWT_EXPIRE_MINUTES: int = 720
    SIMULATOR_ENABLED: bool = True


@lru_cache
def get_settings() -> Settings:
    """缓存配置实例，避免重复解析 .env。"""
    return Settings()


settings = get_settings()
