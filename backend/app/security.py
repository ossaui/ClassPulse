from datetime import datetime, timedelta, timezone
import bcrypt
import jwt
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session
from .config import get_settings
from .db import get_db
from .models import Teacher

bearer = HTTPBearer(auto_error=False)


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(password: str, password_hash: str) -> bool:
    return bcrypt.checkpw(password.encode(), password_hash.encode())


def create_token(subject: str, role: str, csrf: str | None = None) -> str:
    settings = get_settings()
    expires = datetime.now(timezone.utc) + timedelta(minutes=settings.jwt_expiry_minutes)
    payload = {"sub": subject, "role": role, "exp": expires}
    if csrf:
        payload["csrf"] = csrf
    return jwt.encode(payload, settings.jwt_secret, algorithm="HS256")


def session_principal(request: Request, credentials: HTTPAuthorizationCredentials | None, role: str) -> dict:
    raw_token = credentials.credentials if credentials else (
        request.cookies.get(f"classpulse_{role}_session") or request.cookies.get("classpulse_session")
    )
    if not raw_token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Sign in is required.")
    try:
        payload = jwt.decode(raw_token, get_settings().jwt_secret, algorithms=["HS256"])
        if not payload.get("sub") or payload.get("role") not in {"teacher", "student"}:
            raise ValueError("invalid subject")
        if not credentials and request.method in {"POST", "PATCH", "PUT", "DELETE"}:
            if not payload.get("csrf") or request.headers.get("X-CSRF-Token") != payload["csrf"]:
                raise HTTPException(status_code=403, detail="Your session could not be verified. Refresh and try again.")
        return {"id": payload["sub"], "role": payload["role"]}
    except (jwt.PyJWTError, ValueError):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Your session is invalid or expired.")


def current_principal(request: Request, credentials: HTTPAuthorizationCredentials | None = Depends(bearer)) -> dict:
    return session_principal(request, credentials, "student")


def current_teacher(request: Request, credentials: HTTPAuthorizationCredentials | None = Depends(bearer), db: Session = Depends(get_db)) -> Teacher:
    principal = session_principal(request, credentials, "teacher")
    if principal["role"] != "teacher":
        raise HTTPException(status_code=403, detail="Teacher access is required.")
    teacher = db.get(Teacher, principal["id"])
    if not teacher:
        raise HTTPException(status_code=401, detail="Your account is unavailable.")
    return teacher
