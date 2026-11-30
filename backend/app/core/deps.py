"""FastAPI 通用依赖：当前用户与角色守卫。"""

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.core.security import decode_token
from app.models.entities import User

# auto_error=False：自行返回统一的中文 401 文案
_bearer = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
    db: Session = Depends(get_db),
) -> User:
    """解析 Bearer Token 并加载用户；失败统一 401。"""
    if credentials is None or not credentials.credentials:
        raise HTTPException(status_code=401, detail="未登录或登录已过期")

    payload = decode_token(credentials.credentials)
    user_id = payload.get("sub")
    user = db.get(User, int(user_id)) if str(user_id).isdigit() else None
    if user is None:
        raise HTTPException(status_code=401, detail="未登录或登录已过期")
    return user


def require_roles(*roles: str):
    """角色守卫工厂：仅允许指定角色访问。"""

    def checker(user: User = Depends(get_current_user)) -> User:
        if user.role not in roles:
            raise HTTPException(status_code=403, detail="当前角色无权执行该操作")
        return user

    return checker
