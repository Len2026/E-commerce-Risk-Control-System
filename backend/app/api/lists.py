"""名单库 CRUD 与批量导入。"""

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Request, UploadFile
from sqlalchemy.orm import Session

from app.core.audit import write_audit
from app.core.db import get_db
from app.core.deps import get_current_user, require_roles
from app.models.entities import ListEntry, User
from app.schemas.list_entry import ListEntryCreate, ListEntryUpdate

router = APIRouter(tags=["lists"])

_DIMENSIONS = {"user", "phone", "ip", "device", "address"}
_LIST_TYPES = {"black", "white", "gray"}


def _entry_dict(entry: ListEntry) -> dict:
    return {
        "id": entry.id,
        "dimension": entry.dimension,
        "value": entry.value,
        "list_type": entry.list_type,
        "reason": entry.reason,
        "expire_at": entry.expire_at,
        "created_at": entry.created_at,
    }


@router.get("/lists")
def list_entries(
    dimension: str | None = Query(default=None),
    list_type: str | None = Query(default=None),
    keyword: str | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    db: Session = Depends(get_db),
    _user=Depends(get_current_user),
) -> dict:
    """按维度/类型/关键字筛选名单。"""
    query = db.query(ListEntry)
    if dimension:
        query = query.filter(ListEntry.dimension == dimension)
    if list_type:
        query = query.filter(ListEntry.list_type == list_type)
    if keyword:
        query = query.filter(ListEntry.value.contains(keyword))

    total = query.count()
    items = (
        query.order_by(ListEntry.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    return {"items": [_entry_dict(e) for e in items], "total": total}


@router.post("/lists")
def create_entry(
    body: ListEntryCreate,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("strategist", "admin")),
) -> dict:
    """新增名单，维度+值+类型唯一。"""
    exists = (
        db.query(ListEntry.id)
        .filter(
            ListEntry.dimension == body.dimension,
            ListEntry.value == body.value,
            ListEntry.list_type == body.list_type,
        )
        .first()
    )
    if exists:
        raise HTTPException(status_code=400, detail="该名单已存在")

    entry = ListEntry(
        dimension=body.dimension,
        value=body.value,
        list_type=body.list_type,
        reason=body.reason,
        expire_at=body.expire_at,
    )
    db.add(entry)
    db.flush()
    write_audit(
        db,
        actor=user.username,
        action="list_entry_create",
        target_type="list_entry",
        target_id=entry.id,
        after=_entry_dict(entry),
        ip=request.client.host if request.client else None,
    )
    db.commit()
    return _entry_dict(entry)


@router.put("/lists/{entry_id}")
def update_entry(
    entry_id: int,
    body: ListEntryUpdate,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("strategist", "admin")),
) -> dict:
    """更新名单值/原因/过期时间。"""
    entry = db.get(ListEntry, entry_id)
    if entry is None:
        raise HTTPException(status_code=404, detail="名单不存在")

    updates = {k: v for k, v in body.model_dump(exclude_unset=True).items()}
    if "value" in updates and updates["value"] and updates["value"] != entry.value:
        duplicate = (
            db.query(ListEntry.id)
            .filter(
                ListEntry.dimension == entry.dimension,
                ListEntry.value == updates["value"],
                ListEntry.list_type == entry.list_type,
                ListEntry.id != entry.id,
            )
            .first()
        )
        if duplicate:
            raise HTTPException(status_code=400, detail="该名单已存在")

    before = _entry_dict(entry)
    for key, value in updates.items():
        setattr(entry, key, value)
    db.flush()
    write_audit(
        db,
        actor=user.username,
        action="list_entry_update",
        target_type="list_entry",
        target_id=entry.id,
        before=before,
        after=_entry_dict(entry),
        ip=request.client.host if request.client else None,
    )
    db.commit()
    return _entry_dict(entry)


@router.delete("/lists/{entry_id}")
def delete_entry(
    entry_id: int,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("strategist", "admin")),
) -> dict:
    """删除名单。"""
    entry = db.get(ListEntry, entry_id)
    if entry is None:
        raise HTTPException(status_code=404, detail="名单不存在")

    before = _entry_dict(entry)
    db.delete(entry)
    write_audit(
        db,
        actor=user.username,
        action="list_entry_delete",
        target_type="list_entry",
        target_id=entry_id,
        before=before,
        after=None,
        ip=request.client.host if request.client else None,
    )
    db.commit()
    return {"id": entry_id, "deleted": True}


@router.post("/lists/import")
async def import_entries(
    request: Request,
    file: UploadFile = File(...),
    dimension: str = Form(...),
    list_type: str = Form(...),
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("strategist", "admin")),
) -> dict:
    """批量导入：每行一个名单值，按「维度+值+类型」去重。"""
    if dimension not in _DIMENSIONS:
        raise HTTPException(status_code=400, detail=f"非法 dimension: {dimension}")
    if list_type not in _LIST_TYPES:
        raise HTTPException(status_code=400, detail=f"非法 list_type: {list_type}")

    raw = await file.read()
    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        text = raw.decode("gbk", errors="ignore")

    total = imported = skipped = 0
    errors: list[str] = []
    seen: set[str] = set()

    for line_no, line in enumerate(text.splitlines(), start=1):
        value = line.strip()
        if not value or value.startswith("#"):
            continue
        # 兼容 CSV：只取第一列
        if "," in value:
            value = value.split(",", 1)[0].strip()
        if not value or value.lower() in {"value", "名单值"}:
            continue

        total += 1
        if len(value) > 255:
            errors.append(f"第 {line_no} 行值超过 255 字符")
            continue
        if value in seen:
            skipped += 1
            continue

        exists = (
            db.query(ListEntry.id)
            .filter(
                ListEntry.dimension == dimension,
                ListEntry.value == value,
                ListEntry.list_type == list_type,
            )
            .first()
        )
        if exists:
            skipped += 1
            seen.add(value)
            continue

        db.add(ListEntry(dimension=dimension, value=value, list_type=list_type, reason="批量导入"))
        seen.add(value)
        imported += 1

    write_audit(
        db,
        actor=user.username,
        action="list_import",
        target_type="list_entry",
        target_id=f"{dimension}:{list_type}",
        after={"total": total, "imported": imported, "skipped": skipped, "errors": errors},
        ip=request.client.host if request.client else None,
    )
    db.commit()
    return {"total": total, "imported": imported, "skipped": skipped, "errors": errors}
