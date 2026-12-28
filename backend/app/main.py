from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text

from app.api.routes import assets, auth, categories, favorites, search, tags
from app.core.config import ADMIN_EMAIL, CORS_ORIGINS
from app.db.base import Base
from app.db.migrations import upgrade_asset_columns, upgrade_asset_ownership
from app.db.session import engine
from app import models  # noqa: F401 — регистрирует модели в метаданных SQLAlchemy



@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    upgrade_asset_columns(engine)
    upgrade_asset_ownership(engine, ADMIN_EMAIL)
    yield


app = FastAPI(
    title="API поиска похожих графических ассетов",
    description="Каталог графических ассетов, авторизация, пользовательские коллекции и визуальный поиск.",
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

static_dir = Path(__file__).resolve().parent / "static"
app.mount("/static", StaticFiles(directory=static_dir), name="static")

app.include_router(auth.router, prefix="/api")
app.include_router(assets.router, prefix="/api")
app.include_router(categories.router, prefix="/api")
app.include_router(tags.router, prefix="/api")
app.include_router(favorites.router, prefix="/api")
app.include_router(search.router, prefix="/api")


@app.get("/api/health", tags=["Состояние сервера"])
def health_check():
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))
    return {"status": "ok", "database": "connected"}
