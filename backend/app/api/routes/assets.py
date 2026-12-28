from io import BytesIO
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Response, UploadFile, status
from PIL import Image, ImageOps, UnidentifiedImageError
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_current_user, get_db
from app.models import Asset, Category, Tag, User
from app.schemas.asset import AssetCreate, AssetRead, AssetUpdate
from app.services.palette import extract_dominant_colors
from app.services.tagging import get_or_create_tags
from app.services.visual_search import encode_image

router = APIRouter(prefix="/assets", tags=["Ассеты"])


def load_asset(db: Session, asset_id: int) -> Asset:
    statement = (
        select(Asset)
        .options(selectinload(Asset.category), selectinload(Asset.tags))
        .where(Asset.id == asset_id)
    )
    asset = db.scalar(statement)
    if asset is None:
        raise HTTPException(status_code=404, detail="Ассет не найден.")
    return asset


def find_tags(db: Session, tag_ids: list[int]) -> list[Tag]:
    unique_ids = set(tag_ids)
    if not unique_ids:
        return []
    tags = list(db.scalars(select(Tag).where(Tag.id.in_(unique_ids))).all())
    if len(tags) != len(unique_ids):
        raise HTTPException(status_code=404, detail="Один или несколько тегов не найдены.")
    return tags


@router.get("", response_model=list[AssetRead])
def list_assets(
    q: str | None = Query(default=None, max_length=120),
    category_id: int | None = None,
    style: str | None = Query(default=None, max_length=80),
    tag: str | None = Query(default=None, max_length=60),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=1000, ge=1, le=1500),
    db: Session = Depends(get_db),
):
    statement = select(Asset).options(
        selectinload(Asset.category), selectinload(Asset.tags)
    )
    if q:
        statement = statement.where(Asset.title.ilike(f"%{q.strip()}%"))
    if category_id is not None:
        statement = statement.where(Asset.category_id == category_id)
    if style:
        statement = statement.where(Asset.style.ilike(f"%{style.strip()}%"))
    if tag:
        statement = statement.where(Asset.tags.any(Tag.name.ilike(tag.strip())))
    statement = statement.order_by(Asset.created_at.desc()).offset(skip).limit(limit)
    return list(db.scalars(statement).all())


@router.post("", response_model=AssetRead, status_code=status.HTTP_201_CREATED)
def create_asset(data: AssetCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    category = None
    if data.category_id is not None:
        category = db.get(Category, data.category_id)
        if category is None:
            raise HTTPException(status_code=404, detail="Категория не найдена.")

    asset = Asset(
        title=data.title.strip(),
        description=data.description,
        image_path=data.image_path.strip(),
        style=data.style.strip(),
        category=category,
        tags=(get_or_create_tags(db, data.tag_names) if data.tag_names else find_tags(db, data.tag_ids)),
        owner_id=user.id,
    )
    db.add(asset)
    db.commit()
    return load_asset(db, asset.id)


@router.post("/upload", response_model=AssetRead, status_code=status.HTTP_201_CREATED)
def upload_asset(
    title: str = Form(..., min_length=2, max_length=120),
    file: UploadFile = File(...),
    category_id: int | None = Form(default=None),
    tag_names: list[str] = Form(default=[]),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Сохраняет пользовательское изображение и добавляет его в индекс CLIP."""
    allowed_types = {"image/png", "image/jpeg", "image/webp", "image/gif"}
    max_upload_size = 10 * 1024 * 1024
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=415, detail="Поддерживаются PNG, JPG, WEBP и GIF.")

    content = file.file.read(max_upload_size + 1)
    if len(content) > max_upload_size:
        raise HTTPException(status_code=413, detail="Размер изображения не должен превышать 10 МБ.")

    try:
        image = Image.open(BytesIO(content))
        image.seek(0)
        image.load()
        image = ImageOps.exif_transpose(image).convert("RGBA")
        if image.width < 32 or image.height < 32:
            raise HTTPException(status_code=422, detail="Изображение слишком маленькое.")
        image.thumbnail((1600, 1600))
        colors = extract_dominant_colors(image)
        model_image = image.convert("RGB")
    except (UnidentifiedImageError, OSError, ValueError):
        raise HTTPException(status_code=422, detail="Не удалось прочитать изображение.")

    category = None
    if category_id is not None:
        category = db.get(Category, category_id)
        if category is None:
            raise HTTPException(status_code=404, detail="Категория не найдена.")

    try:
        embedding = encode_image(model_image)
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail="Не удалось загрузить CLIP. Проверь установку модели и интернет при первом запуске.",
        ) from exc

    upload_dir = Path(__file__).resolve().parents[2] / "static" / "user-assets"
    upload_dir.mkdir(parents=True, exist_ok=True)
    filename = f"upload-{uuid4().hex}.webp"
    image_path = upload_dir / filename
    image.save(image_path, format="WEBP", quality=90, method=4)

    style_labels = embedding.get("style_label") or ["Не классифицировано"]
    asset = Asset(
        title=title.strip(),
        description="Изображение добавлено пользователем.",
        image_path=f"/static/user-assets/{filename}",
        style=style_labels[0][:80],
        category=category,
        tags=get_or_create_tags(db, tag_names),
        owner_id=user.id,
        source_name="Пользовательская загрузка",
        embedding={"clip": embedding["clip"], "style": embedding["style"]},
        colors=colors,
    )
    db.add(asset)
    try:
        db.commit()
        return load_asset(db, asset.id)
    except Exception:
        db.rollback()
        image_path.unlink(missing_ok=True)
        raise


@router.get("/{asset_id}", response_model=AssetRead)
def get_asset(asset_id: int, db: Session = Depends(get_db)):
    return load_asset(db, asset_id)


def ensure_asset_manage_access(asset: Asset, user: User) -> None:
    if user.is_admin or asset.owner_id == user.id:
        return
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Изменять и удалять можно только собственные ассеты. Общие ассеты доступны для управления администраторам.",
    )


@router.put("/{asset_id}", response_model=AssetRead)
def update_asset(asset_id: int, data: AssetUpdate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    asset = load_asset(db, asset_id)
    ensure_asset_manage_access(asset, user)
    changes = data.model_dump(exclude_unset=True)

    if "category_id" in changes:
        category_id = changes.pop("category_id")
        if category_id is None:
            asset.category = None
        else:
            category = db.get(Category, category_id)
            if category is None:
                raise HTTPException(status_code=404, detail="Категория не найдена.")
            asset.category = category

    if "tag_names" in changes:
        tag_names = changes.pop("tag_names")
        asset.tags = get_or_create_tags(db, tag_names or [])

    if "tag_ids" in changes:
        tag_ids = changes.pop("tag_ids")
        asset.tags = find_tags(db, tag_ids or [])

    for field, value in changes.items():
        if isinstance(value, str):
            value = value.strip()
        setattr(asset, field, value)

    db.commit()
    return load_asset(db, asset_id)


@router.delete("/{asset_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_asset(asset_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    asset = load_asset(db, asset_id)
    ensure_asset_manage_access(asset, user)
    db.delete(asset)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
