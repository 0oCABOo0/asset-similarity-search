"""Импортирует реальные превью игровых ассетов из набора OpenGameArt CC0.

Полный набор слишком велик для локального проекта, поэтому импортёр скачивает
только превью выбранного количества публикаций и сохраняет сведения об источнике,
авторе и лицензии.
"""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import random
import re
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from typing import Any
from urllib.parse import quote, urlparse

import requests
import zstandard
from PIL import Image, ImageOps, UnidentifiedImageError
from sqlalchemy import delete, func, select

from app.db.base import Base
from app.db.migrations import upgrade_asset_columns
from app.db.session import SessionLocal, engine
from app.models import Asset, Category, Tag, asset_tags, user_favorites
from app.services.palette import extract_dominant_colors
from app.services.visual_search import encode_images

DATASET_BASE = "https://huggingface.co/datasets/nyuuzyou/OpenGameArt-CC0/resolve/main/"
DATASET_PAGE = "https://huggingface.co/datasets/nyuuzyou/OpenGameArt-CC0"
USER_AGENT = "AssetSimilaritySearch/1.0 (educational project; CC0 asset indexer)"
MAX_PREVIEW_BYTES = 8 * 1024 * 1024
STATIC_DIR = Path(__file__).resolve().parent / "static" / "community-assets"
SPLITS = [
    ("2D_Art.jsonl.zst", "2D Art"),
    ("Texture.jsonl.zst", "Texture"),
    ("Concept_Art.jsonl.zst", "Concept Art"),
    ("3D_Art.jsonl.zst", "3D Art"),
]
LEGACY_DEMO_TITLES = [
    "Ashen Greatsword",
    "The Hollow Keep",
    "Mossbound Stone",
    "Warden Shield",
    "Whispering Pines",
    "Ember Tonic",
    "Mossstone Sentinel",
    "Quiet Rune",
]


def fetch_metadata(filename: str) -> list[dict[str, Any]]:
    url = DATASET_BASE + quote(filename)
    response = requests.get(url, headers={"User-Agent": USER_AGENT}, timeout=60)
    response.raise_for_status()

    decompressor = zstandard.ZstdDecompressor()
    rows: list[dict[str, Any]] = []
    with decompressor.stream_reader(io.BytesIO(response.content)) as reader:
        with io.TextIOWrapper(reader, encoding="utf-8") as text_stream:
            for line in text_stream:
                if line.strip():
                    try:
                        rows.append(json.loads(line))
                    except json.JSONDecodeError:
                        continue
    return rows


def is_cc0(row: dict[str, Any]) -> bool:
    licenses = row.get("licenses") or []
    return any("cc0" in str(item).lower() for item in licenses)


def normalize_image_url(value: str) -> str | None:
    if not isinstance(value, str):
        return None
    value = value.strip()
    parsed = urlparse(value)
    if parsed.scheme not in {"https", "http"} or not parsed.netloc:
        return None
    if parsed.scheme == "http":
        value = "https://" + parsed.netloc + parsed.path
        if parsed.query:
            value += "?" + parsed.query
    return value


def download_preview(row: dict[str, Any]):
    """Пробует доступные превью и возвращает первое изображение, которое удалось открыть."""
    headers = {"User-Agent": USER_AGENT, "Referer": "https://opengameart.org/"}
    for preview_url in row.get("preview_images") or []:
        url = normalize_image_url(preview_url)
        if not url:
            continue
        try:
            response = requests.get(url, headers=headers, timeout=25)
            response.raise_for_status()
            if len(response.content) > MAX_PREVIEW_BYTES:
                continue
            image = Image.open(io.BytesIO(response.content))
            image.seek(0)
            image = ImageOps.exif_transpose(image).convert("RGBA")
            if image.width < 48 or image.height < 48:
                continue
            image.thumbnail((1200, 1200))
            output = io.BytesIO()
            image.save(output, format="WEBP", quality=88, method=4)
            return image.copy(), output.getvalue(), url
        except (requests.RequestException, UnidentifiedImageError, OSError, ValueError, EOFError):
            continue
    return None


def slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    return slug[:60] or hashlib.sha1(value.encode("utf-8")).hexdigest()[:10]


def get_or_create_category(db, name: str) -> Category:
    category = db.scalar(select(Category).where(Category.name == name))
    if category is None:
        base_slug = slugify(name)
        slug = base_slug
        suffix = 2
        while db.scalar(select(Category.id).where(Category.slug == slug)) is not None:
            slug = f"{base_slug[:75]}-{suffix}"
            suffix += 1
        category = Category(name=name[:80], slug=slug[:90])
        db.add(category)
        db.flush()
    return category


def get_or_create_tag(db, name: str) -> Tag | None:
    clean_name = str(name).strip()[:60]
    if len(clean_name) < 2:
        return None
    tag = db.scalar(select(Tag).where(Tag.name.ilike(clean_name)))
    if tag is None:
        base_slug = slugify(clean_name)
        slug = base_slug
        suffix = 2
        while db.scalar(select(Tag.id).where(Tag.slug == slug)) is not None:
            slug = f"{base_slug[:62]}-{suffix}"
            suffix += 1
        tag = Tag(name=clean_name, slug=slug[:70])
        db.add(tag)
        db.flush()
    return tag


def prepare_rows(limit: int, existing_urls: set[str]) -> list[tuple[dict, str, Any]]:
    randomizer = random.Random(20261228)
    shares = [int(limit * 0.50), int(limit * 0.20), int(limit * 0.15)]
    shares.append(limit - sum(shares))
    selected: list[tuple[dict, str, Any]] = []

    for (filename, category_name), target in zip(SPLITS, shares):
        if target <= 0:
            continue
        print(f"\nЧитаю метаданные: {filename}")
        rows = fetch_metadata(filename)
        randomizer.shuffle(rows)
        candidates = []
        for row in rows:
            source_url = row.get("url")
            if not source_url or source_url in existing_urls or not is_cc0(row):
                continue
            if not (row.get("preview_images") or []):
                continue
            candidates.append(row)
            if len(candidates) >= target * 3:
                break

        print(f"Найдено подходящих записей: {len(candidates)}; цель: {target}")
        downloaded = 0
        with ThreadPoolExecutor(max_workers=8) as pool:
            future_to_row = {pool.submit(download_preview, row): row for row in candidates}
            for future in as_completed(future_to_row):
                row = future_to_row[future]
                try:
                    preview = future.result()
                except Exception:
                    preview = None
                if preview is None:
                    continue
                selected.append((row, category_name, preview))
                existing_urls.add(row["url"])
                downloaded += 1
                if downloaded % 10 == 0 or downloaded == target:
                    print(f"  {category_name}: {downloaded}/{target}")
                if downloaded >= target:
                    for pending in future_to_row:
                        pending.cancel()
                    break
        print(f"Изображений получено: {downloaded}")

    return selected


def main() -> None:
    parser = argparse.ArgumentParser(description="Импорт реальных ассетов OpenGameArt CC0 и их индексация с помощью CLIP.")
    parser.add_argument("--limit", type=int, default=400, help="Максимальное количество новых ассетов за запуск (по умолчанию: 400).")
    parser.add_argument("--keep-demo", action="store_true", help="Не удалять восемь старых локальных демонстрационных иллюстраций.")
    args = parser.parse_args()

    if args.limit < 1 or args.limit > 1500:
        parser.error("Параметр --limit должен быть в диапазоне от 1 до 1500.")

    Base.metadata.create_all(bind=engine)
    upgrade_asset_columns(engine)
    STATIC_DIR.mkdir(parents=True, exist_ok=True)

    with SessionLocal() as db:
        existing_urls = set(db.scalars(select(Asset.source_url).where(Asset.source_url.is_not(None))).all())
        selected = prepare_rows(args.limit, existing_urls)
        if not selected:
            print("Новые CC0-изображения не найдены. Проверь интернет или увеличь --limit.")
            return

        print(f"\nЗагружаю CLIP и рассчитываю признаки для {len(selected)} изображений...")
        images = [item[2][0] for item in selected]
        embeddings = encode_images(images, batch_size=24)

        imported = 0
        for (row, category_name, preview), embedding in zip(selected, embeddings):
            image, image_bytes, preview_url = preview
            source_url = row["url"]
            digest = hashlib.sha256((source_url + preview_url).encode("utf-8")).hexdigest()[:24]
            file_name = f"oga-{digest}.webp"
            file_path = STATIC_DIR / file_name
            file_path.write_bytes(image_bytes)

            category = get_or_create_category(db, category_name)
            tags = []
            seen_tags = set()
            for tag_name in (row.get("tags") or [])[:12]:
                tag = get_or_create_tag(db, tag_name)
                if tag is not None and tag.id not in seen_tags:
                    tags.append(tag)
                    seen_tags.add(tag.id)

            style_labels = embedding.get("style_label") or ["Не классифицировано"]
            asset = db.scalar(select(Asset).where(Asset.source_url == source_url))
            if asset is None:
                asset = Asset(title=str(row.get("title") or "Без названия")[:120])
                db.add(asset)

            asset.title = str(row.get("title") or "Без названия")[:120]
            asset.description = str(row.get("description") or "")[:2000]
            asset.image_path = f"/static/community-assets/{file_name}"
            asset.style = style_labels[0][:80]
            asset.category = category
            asset.tags = tags
            asset.source_url = source_url[:1000]
            asset.source_name = "OpenGameArt.org"
            asset.author = str(row.get("author") or "Неизвестный автор")[:160]
            asset.author_url = str(row.get("author_url") or "")[:1000] or None
            asset.license = "CC0 1.0 Universal"
            files = row.get("files") or []
            asset.original_file_url = str(files[0].get("url"))[:1000] if files and files[0].get("url") else None
            asset.embedding = {"clip": embedding["clip"], "style": embedding["style"]}
            asset.colors = extract_dominant_colors(image)
            imported += 1

        if not args.keep_demo:
            demo_assets = list(db.scalars(select(Asset).where(Asset.source_url.is_(None), Asset.title.in_(LEGACY_DEMO_TITLES))).all())
            demo_ids = [asset.id for asset in demo_assets]
            if demo_ids:
                db.execute(delete(user_favorites).where(user_favorites.c.asset_id.in_(demo_ids)))
                db.execute(delete(asset_tags).where(asset_tags.c.asset_id.in_(demo_ids)))
                db.execute(delete(Asset).where(Asset.id.in_(demo_ids)))
                print(f"Удалено старых нарисованных примеров: {len(demo_ids)}")

        db.commit()
        total_opengameart = db.scalar(
            select(func.count()).select_from(Asset).where(Asset.source_url.is_not(None))
        ) or 0

    print("\nИмпорт завершён.")
    print(f"Добавлено/обновлено изображений: {imported}")
    print(f"Всего записей OpenGameArt в базе: {total_opengameart}")
    print("Источник: OpenGameArt.org; лицензия набора: CC0 1.0 Universal")
    print(f"Каталог данных: {STATIC_DIR}")
    print("Модель: CLIP ViT-B/32; эмбеддинги сохранены в PostgreSQL.")


if __name__ == "__main__":
    main()
