from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_current_user, get_db
from app.models import Asset, User, user_favorites
from app.schemas.asset import AssetRead

router = APIRouter(prefix="/me/favorites", tags=["Избранное"])


@router.get("", response_model=list[AssetRead])
def list_favorites(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    statement = (
        select(Asset)
        .join(user_favorites, user_favorites.c.asset_id == Asset.id)
        .where(user_favorites.c.user_id == user.id)
        .options(selectinload(Asset.category), selectinload(Asset.tags))
        .order_by(Asset.title)
    )
    return list(db.scalars(statement).all())


@router.post("/{asset_id}", status_code=status.HTTP_204_NO_CONTENT)
def add_favorite(
    asset_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    asset = db.get(Asset, asset_id)
    if asset is None:
        raise HTTPException(status_code=404, detail="Ассет не найден.")
    if asset not in user.favorites:
        user.favorites.append(asset)
        db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.delete("/{asset_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_favorite(
    asset_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    asset = db.get(Asset, asset_id)
    if asset is None:
        raise HTTPException(status_code=404, detail="Ассет не найден.")
    if asset in user.favorites:
        user.favorites.remove(asset)
        db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
