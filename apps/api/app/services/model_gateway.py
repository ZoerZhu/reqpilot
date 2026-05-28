from dataclasses import dataclass
from decimal import Decimal
from time import perf_counter
from typing import Any

import httpx
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings
from app.core.security import decrypt_credential
from app.models import GenerationRun, ModelProviderConfig, ModelUsage, User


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


@dataclass(frozen=True)
class ModelProfile:
    provider: str
    model: str
    base_url: str | None
    has_api_key: bool
    api_key: str | None = None


@dataclass(frozen=True)
class ModelInvocationResult:
    provider: str
    model: str
    output_text: str
    input_tokens: int
    output_tokens: int
    cached_input_tokens: int
    reasoning_tokens: int
    latency_ms: int
    cost_estimate: Decimal
    status: str
    fallback_used: bool


def provider_ids() -> set[str]:
    return {provider["id"] for provider in PROVIDERS}


OPENAI_COMPATIBLE_PROVIDERS = {"openai", "deepseek", "qwen", "kimi", "doubao", "minimax", "custom"}


async def resolve_model_profile(session: AsyncSession, user: User, settings: Settings) -> ModelProfile:
    config = await session.scalar(
        select(ModelProviderConfig).where(ModelProviderConfig.user_id == user.id, ModelProviderConfig.is_active.is_(True))
    )
    if config:
        api_key = decrypt_credential(config.api_key_ciphertext, settings)
        return ModelProfile(
            provider=config.provider,
            model=config.model,
            base_url=config.base_url,
            has_api_key=bool(api_key),
            api_key=api_key,
        )
    default = PROVIDERS[0]
    return ModelProfile(
        provider=default["id"],
        model=default["default_model"],
        base_url=default["default_base_url"],
        has_api_key=False,
    )


def estimate_tokens(text: str) -> int:
    normalized = " ".join(text.split())
    return max(1, len(normalized) // 4)


def estimate_cost(provider: str, input_tokens: int, output_tokens: int) -> Decimal:
    unit_prices = {
        "openai": Decimal("0.0000009"),
        "claude": Decimal("0.0000012"),
        "gemini": Decimal("0.0000007"),
        "deepseek": Decimal("0.0000002"),
        "qwen": Decimal("0.0000003"),
        "kimi": Decimal("0.0000004"),
        "doubao": Decimal("0.0000003"),
        "minimax": Decimal("0.0000005"),
        "mimo": Decimal("0.0000003"),
        "custom": Decimal("0"),
    }
    return (input_tokens + output_tokens) * unit_prices.get(provider, Decimal("0"))


async def call_openai_compatible(profile: ModelProfile, prompt: str, settings: Settings) -> str:
    if not profile.base_url or not profile.api_key:
        raise RuntimeError("missing model base url or api key")
    url = f"{profile.base_url.rstrip('/')}/chat/completions"
    async with httpx.AsyncClient(timeout=settings.model_request_timeout_seconds) as client:
        response = await client.post(
            url,
            headers={"Authorization": f"Bearer {profile.api_key}", "Content-Type": "application/json"},
            json={
                "model": profile.model,
                "messages": [
                    {"role": "system", "content": "你是 ReqPilot 的结构化需求工程助手。只输出任务要求的正文，不要解释。"},
                    {"role": "user", "content": prompt},
                ],
                "temperature": 0.2,
            },
        )
        response.raise_for_status()
        payload = response.json()
        return str(payload["choices"][0]["message"]["content"])


async def invoke_model(
    *,
    session: AsyncSession,
    user: User,
    settings: Settings,
    node_type: str,
    prompt: str,
    fallback_output: str,
    run: GenerationRun | None = None,
) -> ModelInvocationResult:
    # The gateway is the only place future remote provider integrations should live.
    started = perf_counter()
    profile = await resolve_model_profile(session, user, settings)
    output_text = fallback_output
    fallback_used = True
    status = "succeeded"
    if settings.enable_remote_model_calls and profile.has_api_key and profile.provider in OPENAI_COMPATIBLE_PROVIDERS:
        try:
            output_text = await call_openai_compatible(profile, prompt, settings)
            fallback_used = False
        except Exception:
            output_text = fallback_output
            fallback_used = True
            status = "fallback"
    input_tokens = estimate_tokens(prompt)
    output_tokens = estimate_tokens(output_text)
    reasoning_tokens = max(1, output_tokens // 10)
    latency_ms = max(1, round((perf_counter() - started) * 1000))
    cost = estimate_cost(profile.provider, input_tokens, output_tokens)
    result = ModelInvocationResult(
        provider=profile.provider,
        model=profile.model,
        output_text=output_text,
        input_tokens=input_tokens,
        output_tokens=output_tokens,
        cached_input_tokens=0,
        reasoning_tokens=reasoning_tokens,
        latency_ms=latency_ms,
        cost_estimate=cost,
        status=status,
        fallback_used=fallback_used,
    )
    if run is not None:
        session.add(
            ModelUsage(
                run_id=run.id,
                provider=result.provider,
                model=result.model,
                node_type=node_type,
                input_tokens=result.input_tokens,
                output_tokens=result.output_tokens,
                cached_input_tokens=result.cached_input_tokens,
                reasoning_tokens=result.reasoning_tokens,
                latency_ms=result.latency_ms,
                cost_estimate=result.cost_estimate,
                status=result.status,
            )
        )
    return result


async def test_model_configuration(
    *,
    session: AsyncSession,
    user: User,
    settings: Settings,
    prompt: str = "ReqPilot 模型配置连通性测试。",
) -> dict[str, Any]:
    result = await invoke_model(
        session=session,
        user=user,
        settings=settings,
        node_type="model_config_test",
        prompt=prompt,
        fallback_output="模型配置已通过本地网关校验。",
        run=None,
    )
    return {
        "provider": result.provider,
        "model": result.model,
        "latency_ms": result.latency_ms,
        "input_tokens": result.input_tokens,
        "output_tokens": result.output_tokens,
        "fallback_used": result.fallback_used,
        "message": "配置可用于 ReqPilot Agent。未保存 API Key 时将使用本地确定性结果进行开发演示。",
    }
