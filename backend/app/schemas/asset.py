from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator


class CategoryShort(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    slug: str


class TagShort(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    slug: str


class AssetCreate(BaseModel):
    title: str = Field(min_length=2, max_length=120)
    description: str | None = Field(default=None, max_length=2000)
    image_path: str = Field(default="/static/assets/sword.svg", min_length=1, max_length=500)
    style: str = Field(default="Не классифицировано", min_length=2, max_length=80)
    category_id: int | None = None
    tag_ids: list[int] = Field(default_factory=list)
    tag_names: list[str] = Field(default_factory=list, max_length=20)


class AssetUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=120)
    description: str | None = Field(default=None, max_length=2000)
    image_path: str | None = Field(default=None, min_length=1, max_length=500)
    style: str | None = Field(default=None, min_length=2, max_length=80)
    category_id: int | None = None
    tag_ids: list[int] | None = None
    tag_names: list[str] | None = Field(default=None, max_length=20)


class AssetRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str | None
    image_path: str
    style: str
    category_id: int | None
    owner_id: int | None = None
    category: CategoryShort | None
    tags: list[TagShort]
    source_url: str | None = None
    source_name: str | None = None
    author: str | None = None
    author_url: str | None = None
    license: str | None = None
    original_file_url: str | None = None
    colors: list[str] = Field(default_factory=list)
    created_at: datetime

    @field_validator("colors", mode="before")
    @classmethod
    def empty_colors_when_missing(cls, value):
        return value or []
