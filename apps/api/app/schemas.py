from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field


def to_camel(value: str) -> str:
    head, *tail = value.split("_")
    return head + "".join(word.capitalize() for word in tail)


class ApiSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, from_attributes=True)


class RegisterInput(ApiSchema):
    display_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class LoginInput(ApiSchema):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class UserRead(ApiSchema):
    id: UUID
    email: EmailStr
    display_name: str


class AuthSessionRead(ApiSchema):
    user: UserRead
    access_expires_at: datetime


class MessageRead(ApiSchema):
    message: str


class ProjectCreateInput(ApiSchema):
    name: str = Field(min_length=3, max_length=180)
    scenario: str = Field(min_length=2, max_length=120)
    objective: str = Field(default="", max_length=2000)
    target_users: str = Field(default="", max_length=2000)
    core_features: str = Field(default="", max_length=4000)
    permission_notes: str = Field(default="", max_length=3000)
    constraints: str = Field(default="", max_length=3000)
    excluded_scope: str = Field(default="", max_length=2000)
    technical_preferences: str = Field(default="", max_length=2000)
    raw_requirement: str = Field(min_length=30, max_length=20000)


class ProjectRead(ApiSchema):
    id: UUID
    name: str
    scenario: str
    objective: str
    target_users: str
    core_features: str
    permission_notes: str
    constraints: str
    excluded_scope: str
    technical_preferences: str
    status: str
    current_requirement_version_id: UUID | None = None
    completeness: int = 0
    quality_score: int | None = None
    artifact_count: int = 0
    updated_at: datetime


class PaginatedProjectsRead(ApiSchema):
    page: int = 1
    page_size: int = 20
    total: int
    items: list[ProjectRead]


class RequirementInput(ApiSchema):
    raw_requirement: str = Field(min_length=30, max_length=20000)


class RequirementRead(ApiSchema):
    id: UUID
    project_id: UUID
    version_no: int
    raw_requirement: str
    parent_version_id: UUID | None = None
    created_at: datetime


class ClarificationQuestionRead(ApiSchema):
    id: str
    question: str
    reason: str


class RequirementAnalysisRead(ApiSchema):
    requirement_version_id: UUID
    summary: str
    roles: list[str]
    included_scope: list[str]
    excluded_scope: list[str]
    assumptions: list[str]
    completeness: int
    questions: list[ClarificationQuestionRead]


class ProfileRead(ApiSchema):
    user: UserRead
    headline: str
    organization: str
    bio: str


class ProfileUpdateInput(ApiSchema):
    display_name: str = Field(min_length=2, max_length=120)
    headline: str = Field(default="", max_length=120)
    organization: str = Field(default="", max_length=160)
    bio: str = Field(default="", max_length=1000)


class ProviderOptionRead(ApiSchema):
    id: str
    name: str
    default_model: str
    default_base_url: str | None = None


class ModelConfigInput(ApiSchema):
    provider: str = Field(min_length=2, max_length=40)
    model: str = Field(min_length=1, max_length=120)
    base_url: str | None = Field(default=None, max_length=500)
    api_key: str | None = Field(default=None, max_length=500)


class ModelConfigRead(ApiSchema):
    providers: list[ProviderOptionRead]
    provider: str
    model: str
    base_url: str | None = None
    has_api_key: bool
    api_key_preview: str | None = None


class UsagePointRead(ApiSchema):
    label: str
    total_tokens: int
    calls: int


class ProviderUsageRead(ApiSchema):
    provider: str
    total_tokens: int
    calls: int
    cost_estimate: Decimal


class UsageSummaryRead(ApiSchema):
    total_calls: int
    input_tokens: int
    output_tokens: int
    cached_input_tokens: int
    reasoning_tokens: int
    total_tokens: int
    cache_hit_rate: float
    average_latency_ms: int
    estimated_cost_usd: Decimal
    success_rate: float
    daily: list[UsagePointRead]
    by_provider: list[ProviderUsageRead]
