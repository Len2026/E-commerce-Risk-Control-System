"""Redis 同步客户端（decode_responses=True，读写均为字符串）。"""

import redis

from app.core.config import settings

_client: redis.Redis | None = None


def get_redis() -> redis.Redis:
    """全局单例 Redis 客户端，连接池复用。"""
    global _client
    if _client is None:
        _client = redis.Redis.from_url(settings.REDIS_URL, decode_responses=True)
    return _client
