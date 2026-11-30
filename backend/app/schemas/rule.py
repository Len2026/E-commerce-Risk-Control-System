"""规则配置契约。"""

from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field


class RuleCreate(BaseModel):
    code: str = Field(min_length=1, max_length=32)
    name: str = Field(min_length=1, max_length=128)
    scene: str = "any"
    description: str = ""
    score: int = Field(ge=0, le=100)
    priority: int = 0
    enabled: bool = True
    condition: dict[str, Any]


class RuleUpdate(BaseModel):
    """部分更新：仅处理显式传入的字段。"""

    code: str | None = Field(default=None, min_length=1, max_length=32)
    name: str | None = Field(default=None, min_length=1, max_length=128)
    scene: str | None = None
    description: str | None = None
    score: int | None = Field(default=None, ge=0, le=100)
    priority: int | None = None
    enabled: bool | None = None
    condition: dict[str, Any] | None = None


class RuleToggle(BaseModel):
    enabled: bool


class RuleOut(BaseModel):
    id: int
    code: str
    name: str
    scene: str
    description: str
    score: int
    priority: int
    enabled: bool
    condition: dict[str, Any] | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
