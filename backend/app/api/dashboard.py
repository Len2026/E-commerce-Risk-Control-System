"""态势大盘与 SSE 实时推送。"""

import asyncio

from fastapi import APIRouter, Depends, Query, Request
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.core.deps import get_current_user
from app.core.security import decode_token
from app.services import event_service, stats_service

router = APIRouter(tags=["dashboard"])


@router.get("/dashboard/summary")
def summary(
    hours: int = Query(default=24, ge=1, le=168),
    db: Session = Depends(get_db),
    _user=Depends(get_current_user),
) -> dict:
    """大盘指标聚合。"""
    return stats_service.dashboard_summary(db, hours)


@router.get("/dashboard/stream")
async def stream(request: Request, token: str = Query(default="")):
    """SSE 推送（EventSource 无法自定义 Header，因此 token 走查询参数）。"""
    decode_token(token)
    queue = event_service.subscribe()

    async def generator():
        try:
            # 先发送注释行，确保代理/浏览器立即建立流
            yield ": connected\n\n"
            while True:
                if await request.is_disconnected():
                    break
                try:
                    item = await asyncio.wait_for(queue.get(), timeout=15)
                    yield f"event: message\ndata: {event_service.dumps(item)}\n\n"
                except asyncio.TimeoutError:
                    # 无事件时每 15 秒心跳，防止连接被中间层断开
                    yield f"event: message\ndata: {event_service.dumps({'type': 'ping'})}\n\n"
        finally:
            event_service.unsubscribe(queue)

    return StreamingResponse(
        generator(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no", "Connection": "keep-alive"},
    )
