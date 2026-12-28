import re

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import get_admin_user, get_db
from app.models import Asset, Category, User
from app.schemas.category import CategoryCreate, CategoryRead, CategoryUpdate

router = APIRouter(prefix="/categories", tags=["Категории"])


def make_slug(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def check_name(db: Session, name: str, current_id: int | None = None) -> None:
    statement = select(Category).where(func.lower(Category.name) == name.strip().lower())
    existing = db.scalar(statement)
    if existing is not None and existing.id != current_id:
        raise HTTPException(status_code=409, detail="Категория с таким названием уже существует.")


@router.get("", response_model=list[CategoryRead])
def list_categories(db: Session = Depends(get_db)):
    return list(db.scalars(select(Category).order_by(Category.name)).all())


@router.post("", response_model=CategoryRead, status_code=status.HTTP_201_CREATED)
def create_category(data: CategoryCreate, db: Session = Depends(get_db), user: User = Depends(get_admin_user)):
    name = data.name.strip()
    check_name(db, name)
    category = Category(name=name, slug=make_slug(name))
    db.add(category)
    db.commit()
    db.refresh(category)
    return category


@router.get("/{category_id}", response_model=CategoryRead)
def get_category(category_id: int, db: Session = Depends(get_db)):
    category = db.get(Category, category_id)
    if category is None:
        raise HTTPException(status_code=404, detail="Категория не найдена.")
    return category


@router.put("/{category_id}", response_model=CategoryRead)
def update_category(category_id: int, data: CategoryUpdate, db: Session = Depends(get_db), user: User = Depends(get_admin_user)):
    category = db.get(Category, category_id)
    if category is None:
        raise HTTPException(status_code=404, detail="Категория не найдена.")
    name = data.name.strip()
    check_name(db, name, category_id)
    category.name = name
    category.slug = make_slug(name)
    db.commit()
    db.refresh(category)
    return category


@router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_category(category_id: int, db: Session = Depends(get_db), user: User = Depends(get_admin_user)):
    category = db.get(Category, category_id)
    if category is None:
        raise HTTPException(status_code=404, detail="Категория не найдена.")
    has_assets = db.scalar(select(Asset.id).where(Asset.category_id == category_id).limit(1))
    if has_assets is not None:
        raise HTTPException(status_code=409, detail="Категория используется ассетами и не может быть удалена.")
    db.delete(category)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
