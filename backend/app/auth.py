from dataclasses import dataclass
from functools import lru_cache
from typing import Any
import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt import PyJWKClient
from .config import get_settings

bearer = HTTPBearer(auto_error=False)

@dataclass(frozen=True)
class Principal:
    user_id: str
    email: str | None

@lru_cache(maxsize=8)
def _jwks(url: str) -> PyJWKClient:
    return PyJWKClient(f"{url.rstrip('/')}/auth/v1/.well-known/jwks.json", cache_jwk_set=True)

async def current_principal(credentials: HTTPAuthorizationCredentials | None = Depends(bearer)) -> Principal:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(401, detail={"error": {"code": "unauthorized", "message": "Sign in required"}})
    settings = get_settings()
    issuer = f"{settings.supabase_url.rstrip('/')}/auth/v1"
    try:
        key = _jwks(settings.supabase_url).get_signing_key_from_jwt(credentials.credentials).key
        claims: dict[str, Any] = jwt.decode(credentials.credentials, key, algorithms=["ES256", "RS256", "HS256"], audience="authenticated", issuer=issuer)
        user_id = claims.get("sub")
        if not isinstance(user_id, str):
            raise ValueError("missing subject")
        return Principal(user_id=user_id, email=claims.get("email"))
    except Exception as exc:
        raise HTTPException(401, detail={"error": {"code": "unauthorized", "message": "Invalid or expired session"}}) from exc
