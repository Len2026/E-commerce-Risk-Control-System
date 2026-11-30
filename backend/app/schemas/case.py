"""案件流转与处置契约。"""

from typing import Literal

from pydantic import BaseModel, Field

CaseStatus = Literal["pending", "reviewing", "resolved", "archived"]
DisposeAction = Literal["release", "reject_order", "blacklist_user", "ban_device", "reject_refund"]


class CaseStatusUpdate(BaseModel):
    status: CaseStatus


class CaseDisposeRequest(BaseModel):
    actions: list[DisposeAction] = Field(min_length=1)
    remark: str = ""
