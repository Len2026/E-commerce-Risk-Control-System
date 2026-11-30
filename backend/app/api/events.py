"""事件接入。"""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.core.deps import get_current_user
from app.core.redis_client import get_redis
from app.schemas.event import EventIn, build_event_dict
from app.services import event_service

router = APIRouter(tags=["events"])


@router.post("/events")
def create_event(
    body: EventIn,
    db: Session = Depends(get_db),
    _user=Depends(get_current_user),
) -> dict:
    """接收事件并同步返回特征、命中规则与决策结果。"""
    event = build_event_dict(body)
    return event_service.process_event(db, get_redis(), event, persist=True)
