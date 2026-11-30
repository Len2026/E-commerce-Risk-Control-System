"""用户画像与关联图谱。"""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.core.deps import get_current_user
from app.services import profile_service

router = APIRouter(tags=["profile"])


@router.get("/profile/{user_id}")
def user_profile(
    user_id: str,
    db: Session = Depends(get_db),
    _user=Depends(get_current_user),
) -> dict:
    """用户画像聚合。"""
    return profile_service.get_profile(db, user_id)


@router.get("/graph/{user_id}")
def user_graph(
    user_id: str,
    db: Session = Depends(get_db),
    _user=Depends(get_current_user),
) -> dict:
    """以用户为中心的实体关联图谱。"""
    return profile_service.get_graph(db, user_id)
