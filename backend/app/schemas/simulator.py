"""仿真测试契约。"""

from typing import Any

from pydantic import BaseModel, Field


class SimulatorRunRequest(BaseModel):
    event: dict[str, Any]
    history: list[dict[str, Any]] | None = None


class SimulatorTemplate(BaseModel):
    id: str
    name: str
    description: str
    event: dict[str, Any]
    history: list[dict[str, Any]] = Field(default_factory=list)
