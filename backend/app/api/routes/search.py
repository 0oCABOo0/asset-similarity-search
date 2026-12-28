from __future__ import annotations

from io import BytesIO

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from PIL import Image, UnidentifiedImageError
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_db
from app.models import Asset
from app.schemas.asset import AssetRead
from app.services.visual_search import MODEL_LABEL, compare_embeddings, encode_image

router = APIRouter(prefix="/search", tags=["Визуальный поиск"])
MAX_UPLOAD_SIZE = 10 * 1024 * 1024
ALLOWED_CONTENT_TYPES = {"image/png", "image/jpeg", "image/webp", "image/gif"}


def load_candidates(db: Session, category_id: int | None, style: str | None) -> list[Asset]:
    statement = (
        select(Asset)
        .where(Asset.embedding.is_not(None))
        .options(selectinload(Asset.category), selectinload(Asset.tags))
    )
    if category_id is not None:
        statement = statement.where(Asset.category_id == category_id)
    if style:
        statement = statement.where(Asset.style == style)
    return list(db.scalars(statement).all())


def build_results(query_embedding: dict, candidates: list[Asset], limit: int, exclude_id: int | None = None):
    results = []
    for asset in candidates:
        if exclude_id is not None and asset.id == exclude_id:
            continue
        if not asset.embedding:
            continue
        score, semantic, palette = compare_embeddings(query_embedding, asset.embedding)
        results.append(
            {
                "asset": AssetRead.model_validate(asset),
                "similarity": score,
                "semantic_similarity": semantic,
                "style_similarity": palette,
            }
        )
    results.sort(key=lambda item: item["similarity"], reverse=True)
    return results[:limit]


@router.post("/similar", status_code=status.HTTP_200_OK)
async def search_by_image(
    file: UploadFile = File(...),
    category_id: int | None = Form(default=None),
    style: str | None = Form(default=None),
    limit: int = Form(default=24, ge=1, le=100),
    db: Session = Depends(get_db),
):
    if file.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(status_code=415, detail="Поддерживаются PNG, JPG, WEBP и GIF.")

    content = await file.read(MAX_UPLOAD_SIZE + 1)
    if len(content) > MAX_UPLOAD_SIZE:
        raise HTTPException(status_code=413, detail="Размер изображения не должен превышать 10 МБ.")

    try:
        image = Image.open(BytesIO(content))
        image.load()
        if image.width < 32 or image.height < 32:
            raise HTTPException(status_code=422, detail="Изображение слишком маленькое.")
        image = image.convert("RGB")
    except (UnidentifiedImageError, OSError):
        raise HTTPException(status_code=422, detail="Не удалось прочитать изображение.")

    candidates = load_candidates(db, category_id, style)
    if not candidates:
        raise HTTPException(
            status_code=409,
            detail="В каталоге пока нет проиндексированных изображений. Сначала импортируй ассеты и их эмбеддинги.",
        )

    try:
        query_embedding = encode_image(image)
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail="Не удалось загрузить CLIP. Проверь установку модели и интернет-соединение при первом запуске.",
        ) from exc

    results = build_results(query_embedding, candidates, limit)
    return {"model": MODEL_LABEL, "indexed_assets": len(candidates), "results": results}


@router.get("/similar/{asset_id}")
def search_by_existing_asset(
    asset_id: int,
    category_id: int | None = None,
    style: str | None = None,
    limit: int = Query(default=24, ge=1, le=100),
    db: Session = Depends(get_db),
):
    asset = db.scalar(
        select(Asset)
        .options(selectinload(Asset.category), selectinload(Asset.tags))
        .where(Asset.id == asset_id)
    )
    if asset is None:
        raise HTTPException(status_code=404, detail="Ассет не найден.")
    if not asset.embedding:
        raise HTTPException(status_code=409, detail="Для этого ассета ещё не рассчитан визуальный эмбеддинг.")

    candidates = load_candidates(db, category_id, style)
    results = build_results(asset.embedding, candidates, limit, exclude_id=asset.id)
    return {"model": MODEL_LABEL, "indexed_assets": len(candidates), "query_asset": AssetRead.model_validate(asset), "results": results}
