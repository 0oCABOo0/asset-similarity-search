# Backend

FastAPI API for Asset Similarity Search. It uses PostgreSQL through SQLAlchemy.

## Setup (PowerShell)

Run from the repository root:

```powershell
Copy-Item .env.example .env
# Edit .env and set DATABASE_URL and AUTH_SECRET_KEY
cd backend
py -3.15 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
uvicorn app.main:app --reload
```

The first launch creates missing database tables. Existing asset/category/tag tables are not dropped. Open `http://127.0.0.1:8000/docs` for the API docs.

Seed the eight demonstration assets from another terminal:

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python -m app.seed
```

## Authentication

- `POST /api/auth/register` and `POST /api/auth/login` return an access JWT.
- The refresh token is random, stored as a hash in PostgreSQL and sent as an HttpOnly cookie.
- `POST /api/auth/refresh` rotates the refresh session and returns a new access JWT.
- `POST /api/auth/logout` revokes the current refresh session.
- Protected endpoints require `Authorization: Bearer <access-token>`.
- Access tokens live for 15 minutes; refresh sessions live for 7 days by default.

Passwords are hashed with Argon2. Never commit `.env` or share its contents.

## Пересчёт цветовой палитры существующих ассетов

После обновления схемы БД запусти из папки `backend`:

```powershell
python -m app.backfill_palette
```

Команда читает локальные файлы из `app/static`, извлекает до пяти доминирующих цветов и сохраняет HEX-коды в `assets.colors`. CLIP-эмбеддинги не пересчитываются.
