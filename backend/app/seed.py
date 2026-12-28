from sqlalchemy import select

from app.db.base import Base
from app.db.session import SessionLocal, engine
from app.models import Asset, Category, Tag


def get_or_create_category(db, name: str) -> Category:
    category = db.scalar(select(Category).where(Category.name == name))
    if category is None:
        category = Category(name=name, slug=name.lower().replace(" ", "-"))
        db.add(category)
        db.flush()
    return category


def get_or_create_tag(db, name: str) -> Tag:
    tag = db.scalar(select(Tag).where(Tag.name == name))
    if tag is None:
        tag = Tag(name=name, slug=name.lower().replace(" ", "-"))
        db.add(tag)
        db.flush()
    return tag


def main() -> None:
    Base.metadata.create_all(bind=engine)
    examples = [
        ("Ashen Greatsword", "Weapons", "Hand-painted", "A worn fantasy greatsword.", "sword.svg", ["fantasy", "medieval", "hand-painted"]),
        ("The Hollow Keep", "Environment", "Dark fantasy", "A lonely fortress above a pine valley.", "castle.svg", ["castle", "environment", "dark-fantasy"]),
        ("Mossbound Stone", "Textures", "Hand-painted", "A moss-covered stone wall texture.", "stone-wall.svg", ["stone", "texture", "hand-painted"]),
        ("Warden Shield", "Weapons", "Hand-painted", "A round shield with a forest emblem.", "shield.svg", ["shield", "medieval", "hand-painted"]),
    ]

    with SessionLocal() as db:
        for title, category_name, style, description, image_name, tag_names in examples:
            if db.scalar(select(Asset).where(Asset.title == title)) is not None:
                continue
            category = get_or_create_category(db, category_name)
            tags = [get_or_create_tag(db, tag_name) for tag_name in tag_names]
            db.add(
                Asset(
                    title=title,
                    category=category,
                    style=style,
                    description=description,
                    image_path=f"http://localhost:8000/static/assets/{image_name}",
                    tags=tags,
                )
            )
        db.commit()

    print("Demo data is ready.")


if __name__ == "__main__":
    main()
