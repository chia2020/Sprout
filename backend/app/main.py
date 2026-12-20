from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .auth import Principal, current_principal
from .config import get_settings

settings = get_settings()
app = FastAPI(title="Sprout API", version="0.1.0")
app.add_middleware(CORSMiddleware, allow_origins=[o.strip() for o in settings.cors_origins.split(",") if o.strip()], allow_credentials=True, allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"], allow_headers=["Authorization", "Content-Type"])

@app.get("/healthz")
def healthz() -> dict[str, str]:
    return {"status": "ok"}

@app.get("/readyz")
def readyz() -> dict[str, str]:
    return {"status": "ready"}

@app.get("/api/v1/me")
def me(principal: Principal = Depends(current_principal)) -> dict[str, str | None]:
    # Role is deliberately absent until loaded from app_users in the database.
    return {"id": principal.user_id, "email": principal.email}
