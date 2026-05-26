from collections import defaultdict
from datetime import UTC, datetime, timedelta
from decimal import Decimal
from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.core.database import get_session
from app.core.errors import ApiProblem
from app.core.security import credential_preview, encrypt_credential
from app.dependencies import get_current_user
from app.models import GenerationRun, ModelProviderConfig, ModelUsage, User, UserProfile
from app.schemas import (
    ModelConfigInput,
    ModelConfigRead,
    ProfileRead,
    ProfileUpdateInput,
    ProviderOptionRead,
    ProviderUsageRead,
    UsagePointRead,
    UsageSummaryRead,
    UserRead,
)


router = APIRouter(prefix="/account", tags=["account"])

PROVIDERS = [
    {"id": "openai", "name": "OpenAI", "default_model": "gpt-4.1", "default_base_url": "https://api.openai.com/v1"},
    {"id": "claude", "name": "Claude", "default_model": "claude-sonnet-4", "default_base_url": "https://api.anthropic.com"},
    {"id": "gemini", "name": "Gemini", "default_model": "gemini-2.5-pro", "default_base_url": "https://generativelanguage.googleapis.com"},
    {"id": "deepseek", "name": "DeepSeek", "default_model": "deepseek-chat", "default_base_url": "https://api.deepseek.com"},
    {"id": "mimo", "name": "MiMo", "default_model": "mimo-v2", "default_base_url": None},
    {"id": "doubao", "name": "豆包", "default_model": "doubao-seed-1.6", "default_base_url": None},
    {"id": "qwen", "name": "Qwen", "default_model": "qwen-plus", "default_base_url": "https://dashscope.aliyuncs.com/compatible-mode/v1"},
    {"id": "kimi", "name": "Kimi", "default_model": "moonshot-v1", "default_base_url": "https://api.moonshot.cn/v1"},
    {"id": "minimax", "name": "MiniMax", "default_model": "MiniMax-Text-01", "default_base_url": None},
    {"id": "custom", "name": "自定义", "default_model": "", "default_base_url": None},
]


def provider_options() -> list[ProviderOptionRead]:
    return [ProviderOptionRead(**option) for option in PROVIDERS]


@router.get("/profile", response_model=ProfileRead, response_model_by_alias=True)
async def get_profile(
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[AsyncSession, Depends(get_session)],
) -> ProfileRead:
    profile = await session.get(UserProfile, user.id)
    return ProfileRead(
        user=UserRead.model_validate(user),
        headline=profile.headline if profile else "",
        organization=profile.organization if profile else "",
        bio=profile.bio if profile else "",
    )


@router.patch("/profile", response_model=ProfileRead, response_model_by_alias=True)
async def update_profile(
    payload: ProfileUpdateInput,
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[AsyncSession, Depends(get_session)],
) -> ProfileRead:
    user.display_name = payload.display_name.strip()
    profile = await session.get(UserProfile, user.id)
    if profile is None:
        profile = UserProfile(user_id=user.id)
        session.add(profile)
    profile.headline = payload.headline.strip()
    profile.organization = payload.organization.strip()
    profile.bio = payload.bio.strip()
    await session.commit()
    return ProfileRead(
        user=UserRead.model_validate(user),
        headline=profile.headline,
        organization=profile.organization,
        bio=profile.bio,
    )


@router.get("/model-config", response_model=ModelConfigRead, response_model_by_alias=True)
async def get_model_config(
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[AsyncSession, Depends(get_session)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> ModelConfigRead:
    config = await session.scalar(
        select(ModelProviderConfig).where(ModelProviderConfig.user_id == user.id, ModelProviderConfig.is_active.is_(True))
    )
    if config is None:
        default = PROVIDERS[0]
        return ModelConfigRead(
            providers=provider_options(),
            provider=default["id"],
            model=default["default_model"],
            base_url=default["default_base_url"],
            has_api_key=False,
        )
    return ModelConfigRead(
        providers=provider_options(),
        provider=config.provider,
        model=config.model,
        base_url=config.base_url,
        has_api_key=bool(config.api_key_ciphertext),
        api_key_preview=credential_preview(config.api_key_ciphertext, settings),
    )


@router.put("/model-config", response_model=ModelConfigRead, response_model_by_alias=True)
async def put_model_config(
    payload: ModelConfigInput,
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[AsyncSession, Depends(get_session)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> ModelConfigRead:
    supported = {entry["id"] for entry in PROVIDERS}
    if payload.provider not in supported:
        raise ApiProblem(422, "PROVIDER_UNSUPPORTED", "暂不支持该模型服务商。")
    if payload.provider == "custom" and not payload.base_url:
        raise ApiProblem(422, "BASE_URL_REQUIRED", "自定义服务商需要填写 API Base URL。")
    await session.execute(
        update(ModelProviderConfig).where(ModelProviderConfig.user_id == user.id).values(is_active=False)
    )
    config = await session.scalar(
        select(ModelProviderConfig).where(
            ModelProviderConfig.user_id == user.id,
            ModelProviderConfig.provider == payload.provider,
        )
    )
    if config is None:
        config = ModelProviderConfig(user_id=user.id, provider=payload.provider, model=payload.model, is_active=True)
        session.add(config)
    config.model = payload.model.strip()
    config.base_url = payload.base_url.strip() if payload.base_url else None
    config.is_active = True
    if payload.api_key and payload.api_key.strip():
        config.api_key_ciphertext = encrypt_credential(payload.api_key.strip(), settings)
    await session.commit()
    return ModelConfigRead(
        providers=provider_options(),
        provider=config.provider,
        model=config.model,
        base_url=config.base_url,
        has_api_key=bool(config.api_key_ciphertext),
        api_key_preview=credential_preview(config.api_key_ciphertext, settings),
    )


@router.get("/model-usage", response_model=UsageSummaryRead, response_model_by_alias=True)
async def get_model_usage(
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[AsyncSession, Depends(get_session)],
) -> UsageSummaryRead:
    usage_rows = (
        await session.scalars(
            select(ModelUsage)
            .join(GenerationRun, GenerationRun.id == ModelUsage.run_id)
            .where(GenerationRun.requested_by == user.id)
            .order_by(ModelUsage.created_at.asc())
        )
    ).all()
    input_tokens = sum(row.input_tokens for row in usage_rows)
    output_tokens = sum(row.output_tokens for row in usage_rows)
    cached_tokens = sum(row.cached_input_tokens for row in usage_rows)
    reasoning_tokens = sum(row.reasoning_tokens for row in usage_rows)
    total_tokens = input_tokens + output_tokens + reasoning_tokens
    estimated_cost = sum((row.cost_estimate or Decimal("0")) for row in usage_rows)
    total_calls = len(usage_rows)
    daily_values: dict[str, dict[str, int]] = defaultdict(lambda: {"tokens": 0, "calls": 0})
    provider_values: dict[str, dict[str, int | Decimal]] = defaultdict(
        lambda: {"tokens": 0, "calls": 0, "cost": Decimal("0")}
    )
    for row in usage_rows:
        label = row.created_at.strftime("%m-%d")
        tokens = row.input_tokens + row.output_tokens + row.reasoning_tokens
        daily_values[label]["tokens"] += tokens
        daily_values[label]["calls"] += 1
        provider_values[row.provider]["tokens"] += tokens
        provider_values[row.provider]["calls"] += 1
        provider_values[row.provider]["cost"] += row.cost_estimate or Decimal("0")
    today = datetime.now(UTC).date()
    labels = [(today - timedelta(days=offset)).strftime("%m-%d") for offset in reversed(range(7))]
    return UsageSummaryRead(
        total_calls=total_calls,
        input_tokens=input_tokens,
        output_tokens=output_tokens,
        cached_input_tokens=cached_tokens,
        reasoning_tokens=reasoning_tokens,
        total_tokens=total_tokens,
        cache_hit_rate=round((cached_tokens / input_tokens * 100), 1) if input_tokens else 0,
        average_latency_ms=round(sum(row.latency_ms for row in usage_rows) / total_calls) if total_calls else 0,
        estimated_cost_usd=estimated_cost,
        success_rate=round(sum(1 for row in usage_rows if row.status == "succeeded") / total_calls * 100, 1) if total_calls else 0,
        daily=[
            UsagePointRead(label=label, total_tokens=int(daily_values[label]["tokens"]), calls=int(daily_values[label]["calls"]))
            for label in labels
        ],
        by_provider=[
            ProviderUsageRead(
                provider=provider,
                total_tokens=int(values["tokens"]),
                calls=int(values["calls"]),
                cost_estimate=Decimal(values["cost"]),
            )
            for provider, values in provider_values.items()
        ],
    )
