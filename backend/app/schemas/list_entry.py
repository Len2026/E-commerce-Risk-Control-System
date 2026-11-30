"""名单库契约。"""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

Dimension = Literal["user", "phone", "ip", "device", "address"]
ListType = Literal["black", "white", "gray"]


class ListEntryCreate(BaseModel):
    dimension: Dimension
    value: str = Field(min_length=1, max_length=255)
    list_type: ListType
    reason: str = ""
    expire_at: datetime | None = None


class ListEntryUpdate(BaseModel):
    value: str | None = Field(default=None, min_length=1, max_length=255)
    reason: str | None = None
    expire_at: datetime | None = None


class ListEntryOut(BaseModel):
    id: int
    dimension: str
    value: str
    list_type: str
    reason: str
    expire_at: datetime | None
    created_at: datetime

    model_config = {"from_attributes": True}
