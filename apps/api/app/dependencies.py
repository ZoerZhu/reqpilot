from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.core.database import get_session
from app.core.errors import ApiProblem
from app.core.security import read_access_subject
from app.models import User


async def get_current_user(
    request: Request,
    session: Annotated[AsyncSession, Depends(get_session)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> User:
    token = request.cookies.get(settings.access_cookie_name)
    if not token:
        authorization = request.headers.get("authorization", "")
        if authorization.startswith("Bearer "):
            token = authorization[7:]
    if not token:
        raise ApiProblem(401, "AUTH_REQUIRED", "请先登录后继续操作。")

    user_id = read_access_subject(token, settings)
    user = await session.scalar(select(User).where(User.id == user_id, User.is_active.is_(True)))
    if user is None:
        raise ApiProblem(401, "AUTH_INVALID", "用户不存在或账户已禁用。")
    return user
