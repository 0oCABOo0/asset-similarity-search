from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text

from app.api.routes import assets, categories, tags
from app.core.config import CORS_ORIGINS
from app.db.base import Base
from app.db.session import engine
from app import models  # noqa: F401 - registers models with SQLAlchemy metadata


@asynccontextmanager
async def lifespan(app: FastAPI):
    # For this small project, create_all keeps the first setup straightforward.
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="Asset Similarity Search API",
    description="API каталога графических ассетов. Поиск по смысловым тегам и метаданным.",
    version="1.0.0",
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

app.include_router(assets.router, prefix="/api")
app.include_router(categories.router, prefix="/api")
app.include_router(tags.router, prefix="/api")


@app.get("/api/health", tags=["Health"])
def health_check():
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))
    return {"status": "ok", "database": "connected"}
