from collections.abc import AsyncIterator

import httpx
import pytest
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import Settings, get_settings
from app.core.database import get_session
from app.main import app
from app.models import Base


@pytest.fixture
async def client() -> AsyncIterator[httpx.AsyncClient]:
    engine = create_async_engine("sqlite+aiosqlite://")
    sessions = async_sessionmaker(engine, expire_on_commit=False)
    settings = Settings(
        database_url="sqlite+aiosqlite://",
        jwt_secret="test-secret-with-at-least-thirty-two-characters",
        cookie_secure=False,
        frontend_origin="http://localhost:3000",
    )

    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.create_all)

    async def override_session() -> AsyncIterator[AsyncSession]:
        async with sessions() as session:
            yield session

    app.dependency_overrides[get_session] = override_session
    app.dependency_overrides[get_settings] = lambda: settings
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as test_client:
        yield test_client

    app.dependency_overrides.clear()
    await engine.dispose()


@pytest.mark.asyncio
async def test_register_sets_cookies_and_creates_authenticated_user(client: httpx.AsyncClient) -> None:
    response = await client.post(
        "/api/v1/auth/register",
        json={"displayName": "Chen", "email": "chen@example.com", "password": "passWord123"},
    )

    assert response.status_code == 201
    assert response.json()["user"]["displayName"] == "Chen"
    assert "reqpilot_access" in response.cookies
    assert "reqpilot_refresh" in response.cookies

    me = await client.get("/api/v1/auth/me")
    assert me.status_code == 200
    assert me.json()["email"] == "chen@example.com"


@pytest.mark.asyncio
async def test_duplicate_registration_and_incorrect_login_are_rejected(client: httpx.AsyncClient) -> None:
    payload = {"displayName": "Chen", "email": "chen@example.com", "password": "passWord123"}
    await client.post("/api/v1/auth/register", json=payload)

    duplicate = await client.post("/api/v1/auth/register", json=payload)
    incorrect = await client.post("/api/v1/auth/login", json={"email": payload["email"], "password": "incorrect9"})

    assert duplicate.status_code == 409
    assert duplicate.json()["code"] == "EMAIL_REGISTERED"
    assert incorrect.status_code == 401
    assert incorrect.json()["code"] == "LOGIN_FAILED"


@pytest.mark.asyncio
async def test_refresh_rotates_session_and_logout_invalidates_identity(client: httpx.AsyncClient) -> None:
    await client.post(
        "/api/v1/auth/register",
        json={"displayName": "Lin", "email": "lin@example.com", "password": "passWord123"},
    )
    original_refresh = client.cookies.get("reqpilot_refresh")

    refreshed = await client.post("/api/v1/auth/refresh")
    assert refreshed.status_code == 200
    assert client.cookies.get("reqpilot_refresh") != original_refresh

    logout = await client.post("/api/v1/auth/logout")
    assert logout.status_code == 200
    assert (await client.get("/api/v1/auth/me")).status_code == 401
