# Архитектура проекта

## Общая схема

```mermaid
flowchart TD
    U[Пользователь] --> FE[React + TypeScript]
    FE -->|HTTP / REST API| BE[FastAPI]
    BE --> ORM[SQLAlchemy]
    ORM --> DB[(PostgreSQL)]
```

В лабораторных №1–3 frontend работает на демонстрационном наборе данных. Backend и база уже подготовлены и проверяются отдельно через Swagger UI. Полное соединение пользовательских экранов с API выполняется на этапе интеграции.

## Основные сущности базы данных

```mermaid
erDiagram
    CATEGORIES ||--o{ ASSETS : contains
    ASSETS ||--o{ ASSET_TAGS : has
    TAGS ||--o{ ASSET_TAGS : describes

    CATEGORIES {
        int id PK
        string name
        string slug
    }
    ASSETS {
        int id PK
        string title
        text description
        string image_path
        string style
        int category_id FK
        datetime created_at
    }
    TAGS {
        int id PK
        string name
        string slug
    }
    ASSET_TAGS {
        int asset_id PK,FK
        int tag_id PK,FK
    }
```

- Одна категория может содержать много ассетов (1:N).
- Один ассет может иметь несколько тегов, и один тег может относиться к нескольким ассетам (M:N).
- `id` — первичный ключ; поля `category_id`, `asset_id` и `tag_id` — внешние ключи.

## Frontend

- `app` — точка входа, маршруты и тема приложения.
- `pages` — отдельные экраны.
- `features` — действия пользователя: фильтрация, избранное и поиск.
- `entities/asset` — тип ассета, демонстрационные данные и состояние каталога.
- `shared` — общие компоненты и стили.

Структура вдохновлена Feature-Sliced Design, но намеренно оставлена компактной.
