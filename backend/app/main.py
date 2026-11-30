""" FastAPI 应用入口：建表、种子、SSE 广播循环与后台模拟器。"""

import asyncio
from contextlib import asynccontextmanager, suppress

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import audit, auth, cases, dashboard, events, health, lists, profile, rules, simulator as simulator_api
from app.core.config import settings
from app.core.db import SessionLocal, init_db
from app.core.redis_client import get_redis
from app.services import event_service, seed_service, simulator


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """启动时建表/种子/登记事件循环；关闭时停止模拟器。"""
    init_db()
    event_service.set_main_loop(asyncio.get_running_loop())

    db = SessionLocal()
    try:
        seed_service.seed_all(db, get_redis())
    finally:
        db.close()

    background_task = None
    if settings.SIMULATOR_ENABLED:
        background_task = asyncio.create_task(simulator.run_forever())

    yield

    if background_task is not None:
        background_task.cancel()
        with suppress(asyncio.CancelledError):
            await background_task


app = FastAPI(title="电商实时风险控制系统", version="1.0.0", lifespan=lifespan)

# 前端开发服务器跨域访问
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

for module in (health, auth, events, dashboard, cases, rules, lists, simulator_api, profile, audit):
    app.include_router(module.router, prefix="/api")
