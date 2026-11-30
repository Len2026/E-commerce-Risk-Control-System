"""规则 CRUD、启停与条件树校验（写接口仅策略师/管理员）。"""

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy.orm import Session

from app.core.audit import write_audit
from app.core.db import get_db
from app.core.deps import get_current_user, require_roles
from app.models.entities import Rule, User
from app.schemas.rule import RuleCreate, RuleToggle, RuleUpdate
from app.services.decision_engine import validate_condition

router = APIRouter(tags=["rules"])


def _rule_dict(rule: Rule) -> dict:
    return {
        "id": rule.id,
        "code": rule.code,
        "name": rule.name,
        "scene": rule.scene,
        "description": rule.description,
        "score": rule.score,
        "priority": rule.priority,
        "enabled": rule.enabled,
        "condition": rule.condition,
        "created_at": rule.created_at,
        "updated_at": rule.updated_at,
    }


@router.get("/rules")
def list_rules(
    scene: str | None = Query(default=None),
    enabled: bool | None = Query(default=None),
    db: Session = Depends(get_db),
    _user=Depends(get_current_user),
) -> dict:
    """规则列表，支持场景与启停筛选。"""
    query = db.query(Rule)
    if scene:
        query = query.filter(Rule.scene == scene)
    if enabled is not None:
        query = query.filter(Rule.enabled.is_(enabled))
    rules = query.order_by(Rule.priority.desc(), Rule.id.asc()).all()
    return {"items": [_rule_dict(r) for r in rules]}


def _ensure_condition(condition: dict) -> None:
    try:
        validate_condition(condition)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.post("/rules")
def create_rule(
    body: RuleCreate,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("strategist", "admin")),
) -> dict:
    """新建规则，条件树字段必须命中特征白名单。"""
    _ensure_condition(body.condition)
    if db.query(Rule.id).filter(Rule.code == body.code).first():
        raise HTTPException(status_code=400, detail="规则编码已存在")

    rule = Rule(
        code=body.code,
        name=body.name,
        scene=body.scene,
        description=body.description,
        score=body.score,
        priority=body.priority,
        enabled=body.enabled,
        condition=body.condition,
    )
    db.add(rule)
    db.flush()
    write_audit(
        db,
        actor=user.username,
        action="rule_create",
        target_type="rule",
        target_id=rule.code,
        before=None,
        after=_rule_dict(rule),
        ip=request.client.host if request.client else None,
    )
    db.commit()
    return _rule_dict(rule)


@router.put("/rules/{rule_id}")
def update_rule(
    rule_id: int,
    body: RuleUpdate,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("strategist", "admin")),
) -> dict:
    """更新规则，记录变更前后快照。"""
    rule = db.get(Rule, rule_id)
    if rule is None:
        raise HTTPException(status_code=404, detail="规则不存在")

    updates = {k: v for k, v in body.model_dump(exclude_unset=True).items() if v is not None}
    if "condition" in updates:
        _ensure_condition(updates["condition"])
    if "code" in updates and updates["code"] != rule.code:
        if db.query(Rule.id).filter(Rule.code == updates["code"]).first():
            raise HTTPException(status_code=400, detail="规则编码已存在")

    before = _rule_dict(rule)
    for key, value in updates.items():
        setattr(rule, key, value)
    db.flush()

    write_audit(
        db,
        actor=user.username,
        action="rule_update",
        target_type="rule",
        target_id=rule.code,
        before=before,
        after=_rule_dict(rule),
        ip=request.client.host if request.client else None,
    )
    db.commit()
    return _rule_dict(rule)


@router.patch("/rules/{rule_id}/toggle")
def toggle_rule(
    rule_id: int,
    body: RuleToggle,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("strategist", "admin")),
) -> dict:
    """启停规则。"""
    rule = db.get(Rule, rule_id)
    if rule is None:
        raise HTTPException(status_code=404, detail="规则不存在")

    before = {"enabled": rule.enabled}
    rule.enabled = body.enabled
    db.flush()
    write_audit(
        db,
        actor=user.username,
        action="rule_toggle",
        target_type="rule",
        target_id=rule.code,
        before=before,
        after={"enabled": rule.enabled},
        ip=request.client.host if request.client else None,
    )
    db.commit()
    return _rule_dict(rule)


@router.delete("/rules/{rule_id}")
def delete_rule(
    rule_id: int,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("strategist", "admin")),
) -> dict:
    """删除规则。"""
    rule = db.get(Rule, rule_id)
    if rule is None:
        raise HTTPException(status_code=404, detail="规则不存在")

    before = _rule_dict(rule)
    db.delete(rule)
    write_audit(
        db,
        actor=user.username,
        action="rule_delete",
        target_type="rule",
        target_id=before["code"],
        before=before,
        after=None,
        ip=request.client.host if request.client else None,
    )
    db.commit()
    return {"id": rule_id, "deleted": True}
