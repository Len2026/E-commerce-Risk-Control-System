"""仿真测试：模板与单步回溯（使用隔离 Redis 前缀，不落库）。"""

import time
from datetime import datetime, timedelta
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.core.deps import get_current_user
from app.core.redis_client import get_redis
from app.schemas.event import EventIn, build_event_dict
from app.schemas.simulator import SimulatorRunRequest
from app.seed import data
from app.services import decision_engine, feature_engine

router = APIRouter(tags=["simulator"])


@router.get("/simulator/templates")
def templates(_user=Depends(get_current_user)) -> list:
    """内置仿真模板。"""
    return data.SIMULATOR_TEMPLATES


def _prepare_history(item: dict, now: datetime) -> dict:
    """把模板历史事件的相对时间转换为绝对时间戳。"""
    payload_dict = dict(item)
    offset = payload_dict.pop("_offset_min", None)

    event = build_event_dict(EventIn.model_validate(payload_dict))
    if offset is not None:
        event_time = now + timedelta(minutes=float(offset))
        event["created_at"] = event_time
        event["ts_ms"] = int(event_time.timestamp() * 1000)
    event["event_id"] = event.get("event_id") or f"sim_h_{uuid4().hex[:10]}"
    return event


def _clear_prefix(redis_conn, prefix: str) -> None:
    """清理仿真产生的全部 key，保证不污染线上窗口。"""
    keys = list(redis_conn.scan_iter(match=f"{prefix}*"))
    if keys:
        redis_conn.delete(*keys)


@router.post("/simulator/run")
def run_simulator(
    body: SimulatorRunRequest,
    db: Session = Depends(get_db),
    _user=Depends(get_current_user),
) -> dict:
    """单步仿真：写入隔离前缀 → 计算特征 → 求值规则 → 清理。"""
    redis_conn = get_redis()
    prefix = f"rc:sim:{uuid4().hex}:"
    now = datetime.now()
    started = time.perf_counter()

    try:
        # 先写入历史，保证当前事件的特征包含历史行为
        for item in body.history or []:
            history_event = _prepare_history(item, now)
            feature_engine.write_event(redis_conn, prefix, history_event)

        event = build_event_dict(EventIn.model_validate(body.event))
        feature_engine.write_event(redis_conn, prefix, event)
        features = feature_engine.compute_features(db, redis_conn, prefix, event)
        outcome = decision_engine.decide(db, event, features)
    except ValidationError as exc:
        # 事件/历史字段不合法时返回 422，避免未捕获异常导致 500
        raise HTTPException(
            status_code=422,
            detail=[
                {"loc": list(err.get("loc", [])), "msg": err.get("msg"), "type": err.get("type")}
                for err in exc.errors()
            ],
        ) from exc
    finally:
        _clear_prefix(redis_conn, prefix)

    duration_ms = round((time.perf_counter() - started) * 1000, 2)
    return {
        "features": features,
        "rule_trace": [
            {
                "code": item.code,
                "name": item.name,
                "scene": item.scene,
                "matched": item.matched,
                "score": item.score,
                "reason": item.reason,
                "condition": item.condition,
            }
            for item in outcome.trace
        ],
        "score": outcome.score,
        "risk_level": outcome.risk_level,
        "decision": outcome.decision,
        "list_hit": outcome.list_hit,
        "duration_ms": duration_ms,
    }
