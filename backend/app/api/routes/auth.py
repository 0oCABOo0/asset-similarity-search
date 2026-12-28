from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_db
from app.core.config import REFRESH_TOKEN_DAYS
from app.core.security import (
    create_access_token,
    create_refresh_token,
    hash_password,
    hash_refresh_token,
    refresh_expiration,
    verify_password,
)
from app.models import RefreshSession, User
from app.schemas.auth import AuthResponse, UserCreate, UserLogin, UserRead

router = APIRouter(prefix="/auth", tags=["Авторизация"])
REFRESH_COOKIE = "asset_refresh"
COOKIE_PATH = "/api/auth"


def set_refresh_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        key=REFRESH_COOKIE,
        value=token,
        httponly=True,
        secure=False,  # Для локальной разработки используется HTTP; при работе через HTTPS включи True.
        samesite="lax",
        max_age=REFRESH_TOKEN_DAYS * 24 * 60 * 60,
        path=COOKIE_PATH,
    )


def issue_session(user: User, db: Session, response: Response) -> AuthResponse:
    refresh_token = create_refresh_token()
    session = RefreshSession(
        user_id=user.id,
        token_hash=hash_refresh_token(refresh_token),
        expires_at=refresh_expiration(),
    )
    db.add(session)
    db.commit()
    set_refresh_cookie(response, refresh_token)
    return AuthResponse(access_token=create_access_token(user.id), user=user)


def clear_refresh_cookie(response: Response) -> None:
    response.delete_cookie(key=REFRESH_COOKIE, path=COOKIE_PATH, httponly=True, samesite="lax")


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(data: UserCreate, response: Response, db: Session = Depends(get_db)):
    email = str(data.email).strip().lower()
    existing = db.scalar(select(User).where(User.email == email))
    if existing is not None:
        raise HTTPException(status_code=409, detail="Аккаунт с такой электронной почтой уже существует.")

    user = User(email=email, password_hash=hash_password(data.password))
    db.add(user)
    try:
        db.commit()
        db.refresh(user)
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail="Аккаунт с такой электронной почтой уже существует.") from exc
    return issue_session(user, db, response)


@router.post("/login", response_model=AuthResponse)
def login(data: UserLogin, response: Response, db: Session = Depends(get_db)):
    email = str(data.email).strip().lower()
    user = db.scalar(select(User).where(User.email == email))
    if user is None or not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Неверная электронная почта или пароль.")
    return issue_session(user, db, response)


@router.post("/refresh", response_model=AuthResponse)
def refresh(request: Request, response: Response, db: Session = Depends(get_db)):
    raw_token = request.cookies.get(REFRESH_COOKIE)
    if not raw_token:
        raise HTTPException(status_code=401, detail="Токен обновления отсутствует.")

    session = db.scalar(
        select(RefreshSession).where(RefreshSession.token_hash == hash_refresh_token(raw_token))
    )
    now = datetime.now(timezone.utc)
    if session is None or session.revoked_at is not None:
        clear_refresh_cookie(response)
        raise HTTPException(status_code=401, detail="Токен обновления недействителен или отозван.")

    expires_at = session.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at <= now:
        session.revoked_at = now
        db.commit()
        clear_refresh_cookie(response)
        raise HTTPException(status_code=401, detail="Срок действия токена обновления истёк.")

    user = session.user
    session.revoked_at = now
    db.flush()
    result = issue_session(user, db, response)
    return result


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(request: Request, response: Response, db: Session = Depends(get_db)):
    raw_token = request.cookies.get(REFRESH_COOKIE)
    if raw_token:
        session = db.scalar(
            select(RefreshSession).where(RefreshSession.token_hash == hash_refresh_token(raw_token))
        )
        if session is not None and session.revoked_at is None:
            session.revoked_at = datetime.now(timezone.utc)
            db.commit()
    clear_refresh_cookie(response)
    response.status_code = status.HTTP_204_NO_CONTENT
    return response


@router.get("/me", response_model=UserRead)
def get_me(user: User = Depends(get_current_user)):
    return user
