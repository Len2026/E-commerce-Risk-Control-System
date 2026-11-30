"""数据库连接与会话管理（SQLAlchemy 2.0 同步 Session）。"""

from collections.abc import Iterator

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import settings

# pool_pre_ping 防止 PostgreSQL 连接被回收后出现 "server closed the connection"
engine = create_engine(settings.DATABASE_URL, pool_pre_ping=True, future=True)

# expire_on_commit=False：提交后仍可读取 ORM 对象属性，方便直接序列化响应
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)


class Base(DeclarativeBase):
    """所有 ORM 模型的基类。"""


def get_db() -> Iterator[Session]:
    """FastAPI 依赖：每个请求一个会话，请求结束自动关闭。"""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db() -> None:
    """启动时建表（演示项目不引入 Alembic）。"""
    # 延迟导入，避免 models -> db.Base 的循环引用
    from app.models import entities  # noqa: F401

    Base.metadata.create_all(bind=engine)
