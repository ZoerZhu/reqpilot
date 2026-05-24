from datetime import UTC, datetime, timedelta
from hashlib import sha256
from typing import Annotated

from fastapi import APIRouter, Depends, Request, Response, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.core.database import get_session
from app.core.errors import ApiProblem
from app.core.security import (
    create_access_token,
    create_refresh_token,
    hash_password,
    hash_refresh_token,
    verify_password,
)
from app.dependencies import get_current_user
from app.models import AuthSession, User, Workspace, WorkspaceMember
from app.schemas import AuthSessionRead, LoginInput, MessageRead, RegisterInput, UserRead


router = APIRouter(prefix="/auth", tags=["auth"])


def normalize_email(email: str) -> str:
    return email.strip().lower()


def client_ip_hash(request: Request) -> str | None:
    if not request.client:
        return None
    return sha256(request.client.host.encode("utf-8")).hexdigest()


async def issue_session(
    user: User,
    request: Request,
    session: AsyncSession,
    settings: Settings,
) -> tuple[str, str, datetime]:
    refresh_token, refresh_hash = create_refresh_token()
    refresh_expires = datetime.now(UTC) + timedelta(days=settings.refresh_token_days)
    session.add(
        AuthSession(
            user_id=user.id,
            refresh_token_hash=refresh_hash,
            user_agent=request.headers.get("user-agent", "")[:320] or None,
            ip_hash=client_ip_hash(request),
            expires_at=refresh_expires,
        )
    )
    access_expires = datetime.now(UTC) + timedelta(minutes=settings.access_token_minutes)
    return create_access_token(user.id, settings), refresh_token, access_expires


def set_session_cookies(response: Response, access_token: str, refresh_token: str, settings: Settings) -> None:
    response.set_cookie(
        settings.access_cookie_name,
        access_token,
        max_age=settings.access_token_minutes * 60,
        path="/api/v1",
        httponly=True,
        secure=settings.cookie_secure,
        samesite="lax",
    )
    response.set_cookie(
        settings.refresh_cookie_name,
        refresh_token,
        max_age=settings.refresh_token_days * 24 * 60 * 60,
        path="/api/v1/auth",
        httponly=True,
        secure=settings.cookie_secure,
        samesite="lax",
    )


def clear_session_cookies(response: Response, settings: Settings) -> None:
    response.delete_cookie(settings.access_cookie_name, path="/api/v1")
    response.delete_cookie(settings.refresh_cookie_name, path="/api/v1/auth")


@router.post("/register", response_model=AuthSessionRead, response_model_by_alias=True, status_code=status.HTTP_201_CREATED)
async def register(
    payload: RegisterInput,
    response: Response,
    request: Request,
    session: Annotated[AsyncSession, Depends(get_session)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> AuthSessionRead:
    email = normalize_email(str(payload.email))
    if await session.scalar(select(User.id).where(User.email == email)):
        raise ApiProblem(409, "EMAIL_REGISTERED", "该邮箱已注册，请直接登录。")

    user = User(email=email, password_hash=hash_password(payload.password), display_name=payload.display_name.strip())
    try:
        session.add(user)
        await session.flush()
        workspace = Workspace(name=f"{user.display_name}的工作空间", owner_id=user.id)
        session.add(workspace)
        await session.flush()
        session.add(WorkspaceMember(workspace_id=workspace.id, user_id=user.id, role="owner"))
        access_token, refresh_token, access_expires = await issue_session(user, request, session, settings)
        await session.commit()
    except IntegrityError as exc:
        await session.rollback()
        raise ApiProblem(409, "EMAIL_REGISTERED", "该邮箱已注册，请直接登录。") from exc
    set_session_cookies(response, access_token, refresh_token, settings)
    return AuthSessionRead(user=UserRead.model_validate(user), access_expires_at=access_expires)


@router.post("/login", response_model=AuthSessionRead, response_model_by_alias=True)
async def login(
    payload: LoginInput,
    response: Response,
    request: Request,
    session: Annotated[AsyncSession, Depends(get_session)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> AuthSessionRead:
    user = await session.scalar(select(User).where(User.email == normalize_email(str(payload.email)), User.is_active.is_(True)))
    if user is None or not verify_password(payload.password, user.password_hash):
        raise ApiProblem(401, "LOGIN_FAILED", "邮箱或密码错误。")
    access_token, refresh_token, access_expires = await issue_session(user, request, session, settings)
    await session.commit()
    set_session_cookies(response, access_token, refresh_token, settings)
    return AuthSessionRead(user=UserRead.model_validate(user), access_expires_at=access_expires)


@router.post("/refresh", response_model=AuthSessionRead, response_model_by_alias=True)
async def refresh(
    response: Response,
    request: Request,
    session: Annotated[AsyncSession, Depends(get_session)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> AuthSessionRead:
    refresh_token = request.cookies.get(settings.refresh_cookie_name)
    if not refresh_token:
        raise ApiProblem(401, "REFRESH_REQUIRED", "会话已失效，请重新登录。")
    stored = await session.scalar(
        select(AuthSession).where(
            AuthSession.refresh_token_hash == hash_refresh_token(refresh_token),
            AuthSession.revoked_at.is_(None),
            AuthSession.expires_at > datetime.now(UTC),
        )
    )
    if stored is None:
        clear_session_cookies(response, settings)
        raise ApiProblem(401, "REFRESH_INVALID", "会话已失效，请重新登录。")
    user = await session.scalar(select(User).where(User.id == stored.user_id, User.is_active.is_(True)))
    if user is None:
        raise ApiProblem(401, "AUTH_INVALID", "用户不存在或账户已禁用。")
    stored.revoked_at = datetime.now(UTC)
    stored.last_used_at = stored.revoked_at
    access_token, rotated_refresh, access_expires = await issue_session(user, request, session, settings)
    await session.commit()
    set_session_cookies(response, access_token, rotated_refresh, settings)
    return AuthSessionRead(user=UserRead.model_validate(user), access_expires_at=access_expires)


@router.post("/logout", response_model=MessageRead, response_model_by_alias=True)
async def logout(
    response: Response,
    request: Request,
    session: Annotated[AsyncSession, Depends(get_session)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> MessageRead:
    refresh_token = request.cookies.get(settings.refresh_cookie_name)
    if refresh_token:
        stored = await session.scalar(select(AuthSession).where(AuthSession.refresh_token_hash == hash_refresh_token(refresh_token)))
        if stored is not None and stored.revoked_at is None:
            stored.revoked_at = datetime.now(UTC)
            stored.last_used_at = stored.revoked_at
            await session.commit()
    clear_session_cookies(response, settings)
    return MessageRead(message="已安全退出。")


@router.get("/me", response_model=UserRead, response_model_by_alias=True)
async def current_user(user: Annotated[User, Depends(get_current_user)]) -> UserRead:
    return UserRead.model_validate(user)
