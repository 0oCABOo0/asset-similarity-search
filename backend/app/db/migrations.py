"""Дополнение схемы БД для сохранения совместимости с предыдущими версиями."""

from sqlalchemy import inspect, text
from sqlalchemy.engine import Engine


def upgrade_asset_columns(engine: Engine) -> None:
    """Добавляет сведения об источниках и визуальные эмбеддинги без удаления ассетов."""
    inspector = inspect(engine)
    if not inspector.has_table("assets"):
        return

    existing = {column["name"] for column in inspector.get_columns("assets")}
    additions = {
        "source_url": "VARCHAR(1000)",
        "source_name": "VARCHAR(100)",
        "author": "VARCHAR(160)",
        "author_url": "VARCHAR(1000)",
        "license": "VARCHAR(120)",
        "original_file_url": "VARCHAR(1000)",
        "embedding": "JSON",
        "colors": "JSON",
    }

    with engine.begin() as connection:
        for column_name, column_type in additions.items():
            if column_name not in existing:
                connection.execute(
                    text(f"ALTER TABLE assets ADD COLUMN {column_name} {column_type}")
                )
        connection.execute(
            text(
                "CREATE UNIQUE INDEX IF NOT EXISTS uq_assets_source_url "
                "ON assets (source_url) WHERE source_url IS NOT NULL"
            )
        )


def upgrade_asset_ownership(engine: Engine, admin_email: str = "") -> None:
    """Добавляет владельцев ассетов и признак администратора без удаления данных."""
    inspector = inspect(engine)
    if not inspector.has_table("assets") or not inspector.has_table("users"):
        return

    asset_columns = {column["name"] for column in inspector.get_columns("assets")}
    user_columns = {column["name"] for column in inspector.get_columns("users")}

    with engine.begin() as connection:
        if "owner_id" not in asset_columns:
            connection.execute(
                text(
                    "ALTER TABLE assets ADD COLUMN owner_id INTEGER "
                    "REFERENCES users(id) ON DELETE SET NULL"
                )
            )
        if "is_admin" not in user_columns:
            connection.execute(
                text("ALTER TABLE users ADD COLUMN is_admin BOOLEAN NOT NULL DEFAULT FALSE")
            )
        connection.execute(
            text("CREATE INDEX IF NOT EXISTS ix_assets_owner_id ON assets (owner_id)")
        )
        connection.execute(
            text(
                "UPDATE users SET is_admin = "
                "CASE WHEN :email <> '' AND lower(email) = :email THEN TRUE ELSE FALSE END"
            ),
            {"email": admin_email.lower()},
        )
