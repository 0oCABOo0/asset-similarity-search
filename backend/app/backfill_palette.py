"""Рассчитывает и сохраняет доминирующие цвета уже загруженных ассетов."""

from pathlib import Path

from PIL import Image, UnidentifiedImageError
from sqlalchemy import select

from app.db.base import Base
from app.db.migrations import upgrade_asset_columns
from app.db.session import SessionLocal, engine
from app.models import Asset
from app.services.palette import extract_dominant_colors

APP_DIR = Path(__file__).resolve().parent
STATIC_DIR = APP_DIR / "static"


def get_local_image_path(image_path: str) -> Path | None:
    """Преобразует URL /static/... в безопасный локальный путь внутри app/static."""
    normalized = image_path.split("?", 1)[0].replace("\\", "/")
    if normalized.startswith("/static/"):
        relative_path = normalized.removeprefix("/static/")
    else:
        relative_path = normalized.lstrip("/")

    path = (STATIC_DIR / relative_path).resolve()
    if STATIC_DIR.resolve() not in path.parents:
        return None
    return path


def main() -> None:
    Base.metadata.create_all(bind=engine)
    upgrade_asset_columns(engine)

    updated = 0
    skipped = 0

    with SessionLocal() as db:
        assets = list(db.scalars(select(Asset).order_by(Asset.id)).all())
        total = len(assets)

        for index, asset in enumerate(assets, start=1):
            image_path = get_local_image_path(asset.image_path)
            if image_path is None or not image_path.is_file():
                skipped += 1
                continue

            try:
                with Image.open(image_path) as image:
                    colors = extract_dominant_colors(image)
            except (UnidentifiedImageError, OSError, ValueError):
                skipped += 1
                continue

            if not colors:
                skipped += 1
                continue

            asset.colors = colors
            updated += 1
            if index % 50 == 0 or index == total:
                print(f"Обработано записей: {index}/{total}")

        db.commit()

    print("\nИзвлечение цветовой палитры завершено.")
    print(f"Палитра сохранена: {updated}")
    print(f"Пропущено файлов: {skipped}")
    print("Цвета сохранены в PostgreSQL в поле assets.colors.")


if __name__ == "__main__":
    main()
