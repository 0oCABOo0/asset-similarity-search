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
        ("Whispering Pines", "Environment", "Concept art", "A misty forest clearing with layered pines.", "forest.svg", ["forest", "nature", "environment"]),
        ("Ember Tonic", "Props", "Dark fantasy", "A small glass vial with ember-coloured liquid.", "potion.svg", ["potion", "alchemy", "dark-fantasy"]),
        ("Mossstone Sentinel", "Characters", "Low poly", "A stone guardian covered with moss.", "golem.svg", ["golem", "character", "low-poly"]),
        ("Quiet Rune", "Textures", "Pixel art", "A luminous rune on a dark stone tile.", "rune.svg", ["rune", "pixel-art", "magic"]),
    ]

    with SessionLocal() as db:
        for title, category_name, style, description, image_name, tag_names in examples:
            category = get_or_create_category(db, category_name)
            tags = [get_or_create_tag(db, tag_name) for tag_name in tag_names]
            asset = db.scalar(select(Asset).where(Asset.title == title))
            if asset is None:
                asset = Asset(title=title)
                db.add(asset)
            asset.category = category
            asset.style = style
            asset.description = description
            asset.image_path = f"/static/assets/{image_name}"
            asset.tags = tags
        db.commit()

    print("Demo data is ready.")


if __name__ == "__main__":
    main()
