import re
import uuid

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Tag

_CYRILLIC = str.maketrans({
    "а": "a", "б": "b", "в": "v", "г": "g", "д": "d", "е": "e", "ё": "yo",
    "ж": "zh", "з": "z", "и": "i", "й": "y", "к": "k", "л": "l",
    "м": "m", "н": "n", "о": "o", "п": "p", "р": "r", "с": "s", "т": "t",
    "у": "u", "ф": "f", "х": "kh", "ц": "ts", "ч": "ch", "ш": "sh",
    "щ": "shch", "ъ": "", "ы": "y", "ь": "", "э": "e", "ю": "yu", "я": "ya",
})


def make_tag_slug(name: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", name.lower().translate(_CYRILLIC)).strip("-")
    return slug or f"tag-{uuid.uuid4().hex[:10]}"


def get_or_create_tags(db: Session, names: list[str] | None) -> list[Tag]:
    clean_names: list[str] = []
    seen: set[str] = set()

    for raw_name in names or []:
        name = " ".join(raw_name.strip().lstrip("#").split())
        if not name:
            continue
        if len(name) < 2 or len(name) > 60:
            raise HTTPException(status_code=422, detail="Каждый тег должен содержать от 2 до 60 символов.")
        key = name.casefold()
        if key not in seen:
            seen.add(key)
            clean_names.append(name)

    if len(clean_names) > 20:
        raise HTTPException(status_code=422, detail="Можно добавить не более 20 тегов.")

    result: list[Tag] = []
    for name in clean_names:
        tag = db.scalar(select(Tag).where(func.lower(Tag.name) == name.lower()))
        if tag is None:
            base_slug = make_tag_slug(name)
            slug = base_slug
            suffix = 2
            while db.scalar(select(Tag.id).where(Tag.slug == slug)) is not None:
                slug = f"{base_slug}-{suffix}"
                suffix += 1
            tag = Tag(name=name, slug=slug)
            db.add(tag)
        result.append(tag)

    db.flush()
    return result
