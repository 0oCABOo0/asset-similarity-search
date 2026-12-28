import os
from pathlib import Path

from dotenv import load_dotenv

# Файл .env хранится в корне проекта и не добавляется в Git.
PROJECT_ROOT = Path(__file__).resolve().parents[3]
load_dotenv(PROJECT_ROOT / ".env")

DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    raise RuntimeError(
        "Не задан DATABASE_URL. Скопируй .env.example в .env в корне проекта "
        "и укажи параметры подключения к PostgreSQL."
    )

CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if origin.strip()
]
AUTH_SECRET_KEY = os.getenv("AUTH_SECRET_KEY", "change-this-development-secret-key")
ACCESS_TOKEN_MINUTES = int(os.getenv("ACCESS_TOKEN_MINUTES", "15"))
REFRESH_TOKEN_DAYS = int(os.getenv("REFRESH_TOKEN_DAYS", "7"))
ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "").strip().lower()
