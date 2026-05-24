from datetime import datetime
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
