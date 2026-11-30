"""大盘相关契约（当前主要使用字典返回，保留扩展位）。"""

from pydantic import BaseModel


class TrendPoint(BaseModel):
    time: str
    total: int
    blocked: int
    block_rate: float
