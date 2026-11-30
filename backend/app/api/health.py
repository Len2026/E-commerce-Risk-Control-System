"""健康检查。"""

from fastapi import APIRouter
from sqlalchemy import text

from app.core.db import engine
from app.core.redis_client import get_redis

router = APIRouter(tags=["health"])


@router.get("/health")
def health() -> dict:
    """同时探测数据库与 Redis 可用性。"""
    database = "ok"
    redis_state = "ok"

    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
    except Exception:  # noqa: BLE001 - 健康检查需要吞掉异常并返回状态
        database = "error"

    try:
        get_redis().ping()
    except Exception:  # noqa: BLE001
        redis_state = "error"

    status = "ok" if database == "ok" and redis_state == "ok" else "error"
    return {"status": status, "database": database, "redis": redis_state}
