"""应用配置：从 backend/.env 读取，禁止在代码中硬编码连接串与密钥。"""

from functools import lru_cache
from pathlib import Path

from pydantic import ValidationInfo, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# 固定指向 backend/.env，避免从不同工作目录启动时读不到配置
_ENV_FILE = Path(__file__).resolve().parents[2] / ".env"

# 示例文件中的占位密钥：命中时拒绝启动，防止复制后直接使用
_PLACEHOLDER_SECRETS = {
    "risk-control-demo-secret-change-me",
    "change-me-to-a-strong-random-secret",
}


class Settings(BaseSettings):
    """全局配置项：DATABASE_URL 与 JWT_SECRET 为必填，缺失时启动直接失败。"""

    model_config = SettingsConfigDict(env_file=str(_ENV_FILE), env_file_encoding="utf-8", extra="ignore")

    # 必填项不设默认值：未配置时 pydantic 会报 "Field required" 并指明变量名
    DATABASE_URL: str
    REDIS_URL: str = "redis://127.0.0.1:6379/0"
    JWT_SECRET: str
    JWT_EXPIRE_MINUTES: int = 720
    SIMULATOR_ENABLED: bool = True

    @field_validator("DATABASE_URL", "JWT_SECRET")
    @classmethod
    def _require_non_blank(cls, value: str, info: ValidationInfo) -> str:
        """空白值等同于未配置，给出可操作的中文提示。"""
        if not value.strip():
            raise ValueError(f"环境变量 {info.field_name} 不能为空，请在 backend/.env 中配置")
        return value

    @field_validator("JWT_SECRET")
    @classmethod
    def _reject_placeholder_secret(cls, value: str) -> str:
        """拒绝示例占位密钥，避免复制 .env.example 后不修改直接启动。"""
        if value.strip() in _PLACEHOLDER_SECRETS:
            raise ValueError("JWT_SECRET 仍为示例占位值，请在 backend/.env 中改成自己的强随机字符串")
        return value


@lru_cache
def get_settings() -> Settings:
    """缓存配置实例，避免重复解析 .env。"""
    return Settings()


settings = get_settings()
