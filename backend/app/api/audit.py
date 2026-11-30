"""审计日志检索（仅管理员）。"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.core.deps import require_roles
from app.models.entities import AuditLog

router = APIRouter(tags=["audit"])


@router.get("/audit")
def list_audit(
    actor: str | None = Query(default=None),
    action: str | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    db: Session = Depends(get_db),
    _admin=Depends(require_roles("admin")),
) -> dict:
    """审计日志按操作人/动作模糊检索并分页。"""
    query = db.query(AuditLog)
    if actor:
        query = query.filter(AuditLog.actor.contains(actor))
    if action:
        query = query.filter(AuditLog.action.contains(action))

    total = query.count()
    logs = (
        query.order_by(AuditLog.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    items = [
        {
            "id": log.id,
            "actor": log.actor,
            "action": log.action,
            "target_type": log.target_type,
            "target_id": log.target_id,
            "before": log.before,
            "after": log.after,
            "created_at": log.created_at,
        }
        for log in logs
    ]
    return {"items": items, "total": total}
