from collections.abc import AsyncIterator

import httpx
import pytest
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import Settings, get_settings
from app.core.database import get_session
from app.main import app
from app.models import Base, ModelProviderConfig


@pytest.fixture
async def api_context() -> AsyncIterator[tuple[httpx.AsyncClient, async_sessionmaker[AsyncSession]]]:
    engine = create_async_engine("sqlite+aiosqlite://")
    sessions = async_sessionmaker(engine, expire_on_commit=False)
    settings = Settings(
        database_url="sqlite+aiosqlite://",
        jwt_secret="test-secret-with-at-least-thirty-two-characters",
        credential_encryption_secret="test-credential-secret-with-thirty-two-characters",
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
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        yield client, sessions

    app.dependency_overrides.clear()
    await engine.dispose()


async def register(client: httpx.AsyncClient) -> None:
    response = await client.post(
        "/api/v1/auth/register",
        json={"displayName": "New User", "email": "new@example.com", "password": "passWord123"},
    )
    assert response.status_code == 201


@pytest.mark.asyncio
async def test_new_account_starts_empty_and_project_creation_stores_initial_requirement(api_context) -> None:
    client, _ = api_context
    await register(client)

    empty = await client.get("/api/v1/projects")
    assert empty.status_code == 200
    assert empty.json()["items"] == []

    created = await client.post(
        "/api/v1/projects",
        json={
            "name": "校园活动报名平台",
            "scenario": "校园活动",
            "objective": "让学生快速报名并让组织者管理名单。",
            "targetUsers": "学生、活动组织者",
            "coreFeatures": "活动发布\n在线报名\n名单管理",
            "permissionNotes": "学生仅查看自己的报名，组织者查看所属活动。",
            "constraints": "活动人数上限必须校验。",
            "excludedScope": "在线支付",
            "technicalPreferences": "Next.js",
            "rawRequirement": "设计校园活动报名平台，学生能够查看并报名活动，组织者发布活动和管理报名名单，需要限制名额并隔离数据。",
        },
    )
    assert created.status_code == 201
    project_id = created.json()["id"]

    listed = await client.get("/api/v1/projects")
    requirements = await client.get(f"/api/v1/projects/{project_id}/requirements")
    assert listed.json()["total"] == 1
    assert listed.json()["items"][0]["name"] == "校园活动报名平台"
    assert requirements.status_code == 200
    assert requirements.json()[0]["versionNo"] == 1


@pytest.mark.asyncio
async def test_profile_model_config_and_empty_usage_are_scoped_to_account(api_context) -> None:
    client, sessions = api_context
    await register(client)

    profile = await client.patch(
        "/api/v1/account/profile",
        json={"displayName": "Lin", "headline": "产品设计者", "organization": "本科毕业设计", "bio": "构建需求工程工具。"},
    )
    config = await client.put(
        "/api/v1/account/model-config",
        json={
            "provider": "deepseek",
            "model": "deepseek-chat",
            "baseUrl": "https://api.deepseek.com",
            "apiKey": "secret-key-123456",
        },
    )
    usage = await client.get("/api/v1/account/model-usage")

    assert profile.status_code == 200
    assert profile.json()["user"]["displayName"] == "Lin"
    assert config.status_code == 200
    assert config.json()["apiKeyPreview"] == "****3456"
    assert "secret-key-123456" not in config.text
    assert usage.json()["totalCalls"] == 0
    assert len(usage.json()["daily"]) == 7

    async with sessions() as session:
        stored = await session.scalar(select(ModelProviderConfig))
        assert stored is not None
        assert stored.api_key_ciphertext is not None
        assert "secret-key-123456" not in stored.api_key_ciphertext
