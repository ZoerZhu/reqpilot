from datetime import UTC, datetime, timedelta
import base64
from hashlib import sha256
import secrets
from uuid import UUID

from cryptography.fernet import Fernet, InvalidToken as InvalidEncryptedToken
import jwt
from jwt import InvalidTokenError
from pwdlib import PasswordHash

from app.core.config import Settings
from app.core.errors import ApiProblem


password_hasher = PasswordHash.recommended()


def hash_password(password: str) -> str:
    return password_hasher.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    return password_hasher.verify(password, password_hash)


def create_access_token(user_id: UUID, settings: Settings) -> str:
    issued_at = datetime.now(UTC)
    payload = {
        "sub": str(user_id),
        "type": "access",
        "iat": issued_at,
        "exp": issued_at + timedelta(minutes=settings.access_token_minutes),
        "jti": secrets.token_urlsafe(16),
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def read_access_subject(token: str, settings: Settings) -> UUID:
    try:
        payload = jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_algorithm])
        if payload.get("type") != "access":
            raise InvalidTokenError
        return UUID(payload["sub"])
    except (InvalidTokenError, KeyError, ValueError) as exc:
        raise ApiProblem(401, "AUTH_INVALID", "登录状态无效或已过期，请重新登录。") from exc


def create_refresh_token() -> tuple[str, str]:
    token = secrets.token_urlsafe(48)
    return token, hash_refresh_token(token)


def hash_refresh_token(token: str) -> str:
    return sha256(token.encode("utf-8")).hexdigest()


def credential_cipher(settings: Settings) -> Fernet:
    secret = settings.credential_encryption_secret or settings.jwt_secret
    key = base64.urlsafe_b64encode(sha256(secret.encode("utf-8")).digest())
    return Fernet(key)


def encrypt_credential(value: str, settings: Settings) -> str:
    return credential_cipher(settings).encrypt(value.encode("utf-8")).decode("utf-8")


def decrypt_credential(ciphertext: str | None, settings: Settings) -> str | None:
    if not ciphertext:
        return None
    try:
        return credential_cipher(settings).decrypt(ciphertext.encode("utf-8")).decode("utf-8")
    except InvalidEncryptedToken as exc:
        raise ApiProblem(500, "CREDENTIAL_DECRYPT_FAILED", "模型密钥解密失败，请重新保存 API Key。") from exc


def credential_preview(ciphertext: str | None, settings: Settings) -> str | None:
    if not ciphertext:
        return None
    try:
        plaintext = credential_cipher(settings).decrypt(ciphertext.encode("utf-8")).decode("utf-8")
    except InvalidEncryptedToken:
        return "****"
    return f"****{plaintext[-4:]}" if len(plaintext) >= 4 else "****"
