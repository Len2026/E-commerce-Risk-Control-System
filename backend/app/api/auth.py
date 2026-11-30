"""登录与当前用户。"""

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app.core.audit import write_audit
from app.core.db import get_db
from app.core.deps import get_current_user
from app.core.security import create_access_token, verify_password
from app.models.entities import User
from app.schemas.auth import LoginRequest

router = APIRouter(tags=["auth"])


def _user_info(user: User) -> dict:
    return {
        "id": user.id,
        "username": user.username,
        "role": user.role,
        "display_name": user.display_name,
    }


@router.post("/auth/login")
def login(body: LoginRequest, request: Request, db: Session = Depends(get_db)) -> dict:
    """账号密码登录；成功/失败都写入审计。"""
    client_ip = request.client.host if request.client else None
    user = db.query(User).filter(User.username == body.username).first()

    if user is None or not verify_password(body.password, user.password_hash):
        write_audit(
            db,
            actor=body.username,
            action="login_failed",
            target_type="user",
            target_id=body.username,
            after={"reason": "用户名或密码错误"},
            ip=client_ip,
        )
        db.commit()
        raise HTTPException(status_code=401, detail="用户名或密码错误")

    write_audit(
        db,
        actor=user.username,
        action="login_success",
        target_type="user",
        target_id=user.id,
        after={"username": user.username, "role": user.role},
        ip=client_ip,
    )
    db.commit()

    return {
        "access_token": create_access_token(user),
        "token_type": "bearer",
        "user": _user_info(user),
    }


@router.get("/auth/me")
def me(user: User = Depends(get_current_user)) -> dict:
    """返回当前登录用户信息。"""
    return _user_info(user)
