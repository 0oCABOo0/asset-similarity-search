"""Small additive schema updates for databases created by earlier lab versions."""

from sqlalchemy import inspect, text
from sqlalchemy.engine import Engine


def upgrade_asset_columns(engine: Engine) -> None:
    """Add source metadata and visual embeddings without deleting existing assets."""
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
