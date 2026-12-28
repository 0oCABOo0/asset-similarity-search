from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_current_user, get_db
from app.models import Asset, Category, Tag, User
from app.schemas.asset import AssetCreate, AssetRead, AssetUpdate

router = APIRouter(prefix="/assets", tags=["Assets"])


def load_asset(db: Session, asset_id: int) -> Asset:
    statement = (
        select(Asset)
        .options(selectinload(Asset.category), selectinload(Asset.tags))
        .where(Asset.id == asset_id)
    )
    asset = db.scalar(statement)
    if asset is None:
        raise HTTPException(status_code=404, detail="Asset not found")
    return asset


def find_tags(db: Session, tag_ids: list[int]) -> list[Tag]:
    unique_ids = set(tag_ids)
    if not unique_ids:
        return []
    tags = list(db.scalars(select(Tag).where(Tag.id.in_(unique_ids))).all())
    if len(tags) != len(unique_ids):
        raise HTTPException(status_code=404, detail="One or more tags were not found")
    return tags


@router.get("", response_model=list[AssetRead])
def list_assets(
    q: str | None = Query(default=None, max_length=120),
    category_id: int | None = None,
    style: str | None = Query(default=None, max_length=80),
    tag: str | None = Query(default=None, max_length=60),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=100),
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
        statement = statement.join(Asset.tags).where(Tag.name.ilike(tag.strip()))
    statement = statement.distinct().order_by(Asset.created_at.desc()).offset(skip).limit(limit)
    return list(db.scalars(statement).all())


@router.post("", response_model=AssetRead, status_code=status.HTTP_201_CREATED)
def create_asset(data: AssetCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    category = None
    if data.category_id is not None:
        category = db.get(Category, data.category_id)
        if category is None:
            raise HTTPException(status_code=404, detail="Category not found")

    asset = Asset(
        title=data.title.strip(),
        description=data.description,
        image_path=data.image_path.strip(),
        style=data.style.strip(),
        category=category,
        tags=find_tags(db, data.tag_ids),
    )
    db.add(asset)
    db.commit()
    return load_asset(db, asset.id)


@router.get("/{asset_id}", response_model=AssetRead)
def get_asset(asset_id: int, db: Session = Depends(get_db)):
    return load_asset(db, asset_id)


@router.put("/{asset_id}", response_model=AssetRead)
def update_asset(asset_id: int, data: AssetUpdate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    asset = load_asset(db, asset_id)
    changes = data.model_dump(exclude_unset=True)

    if "category_id" in changes:
        category_id = changes.pop("category_id")
        if category_id is None:
            asset.category = None
        else:
            category = db.get(Category, category_id)
            if category is None:
                raise HTTPException(status_code=404, detail="Category not found")
            asset.category = category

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
    db.delete(asset)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
