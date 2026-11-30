"""案件列表、详情、状态流转与处置。"""

from fastapi import APIRouter, Depends, Query, Request
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.core.deps import get_current_user, require_roles
from app.models.entities import User
from app.schemas.case import CaseDisposeRequest, CaseStatusUpdate
from app.services import case_service

router = APIRouter(tags=["cases"])


@router.get("/cases")
def list_cases(
    risk_level: str | None = Query(default=None),
    scene: str | None = Query(default=None),
    status: str | None = Query(default=None),
    start: str | None = Query(default=None),
    end: str | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    db: Session = Depends(get_db),
    _user=Depends(get_current_user),
) -> dict:
    """按风险等级/场景/状态/时间筛选并分页。"""
    return case_service.list_cases(
        db,
        risk_level=risk_level,
        scene=scene,
        status=status,
        start=start,
        end=end,
        page=page,
        page_size=page_size,
    )


@router.get("/cases/{case_no}")
def case_detail(
    case_no: str,
    db: Session = Depends(get_db),
    _user=Depends(get_current_user),
) -> dict:
    """案件详情聚合：事件、特征、命中、画像、图谱、订单。"""
    return case_service.get_case_detail(db, case_no)


@router.post("/cases/{case_no}/status")
def update_status(
    case_no: str,
    body: CaseStatusUpdate,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("reviewer", "admin")),
) -> dict:
    """按状态机推进案件状态。"""
    client_ip = request.client.host if request.client else None
    return case_service.change_status(db, case_no, body.status, user, ip=client_ip)


@router.post("/cases/{case_no}/dispose")
def dispose_case(
    case_no: str,
    body: CaseDisposeRequest,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("reviewer", "admin")),
) -> dict:
    """执行处置动作并联动订单/名单库。"""
    client_ip = request.client.host if request.client else None
    return case_service.dispose_case(db, case_no, body.actions, body.remark, user, ip=client_ip)
