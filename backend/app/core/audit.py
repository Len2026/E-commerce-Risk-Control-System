"""审计日志写入工具：审计表只增不改不删。"""

import json
from typing import Any

from sqlalchemy.orm import Session

from app.models.entities import AuditLog


def _jsonable(value: Any) -> Any:
    """把含 datetime 等对象的快照转换为纯 JSON 结构，避免 JSON 列写入失败。"""
    if value is None:
        return None
    return json.loads(json.dumps(value, ensure_ascii=False, default=str))


def write_audit(
    db: Session,
    *,
    actor: str,
    action: str,
    target_type: str,
    target_id: str | None = None,
    before: Any = None,
    after: Any = None,
    ip: str | None = None,
) -> AuditLog:
    """新增一条审计记录；由调用方统一 commit，保证与业务变更同事务。"""
    log = AuditLog(
        actor=actor,
        action=action,
        target_type=target_type,
        target_id=None if target_id is None else str(target_id),
        before=_jsonable(before),
        after=_jsonable(after),
        ip=ip,
    )
    db.add(log)
    return log
