# Серверная часть

Backend приложения реализован на Python, FastAPI и SQLAlchemy. Для хранения данных используется PostgreSQL, для авторизации — JWT-токен доступа и сессии обновления, для визуального поиска — OpenCLIP ViT-B/32.

Подробная инструкция по установке, настройке базы и запуску всего приложения находится в корневом [`README.md`](../README.md).

## Быстрый запуск

Из корневой папки проекта:

```powershell
cd backend
py -3.15 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install torch==2.14.0 torchvision==0.29.0 --index-url https://download.pytorch.org/whl/cpu
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Перед запуском должен быть создан корневой `.env` и база PostgreSQL `asset_similarity`.

## Импорт каталога

Для загрузки реальных изображений и расчёта эмбеддингов из папки `backend`:

```powershell
python -m app.import_assets --limit 400
```

Параметр `--limit` задаёт число новых записей за один запуск. Повторный импорт пропускает публикации, которые уже есть в базе.

## Пересчёт палитры

Если в базе остались старые изображения без цветовой палитры:

```powershell
python -m app.backfill_palette
```

Команда обновляет поле `assets.colors`, не пересчитывая CLIP-эмбеддинги.

## Проверка API

- Swagger UI: http://127.0.0.1:8000/docs
- Состояние API и подключения к БД: http://127.0.0.1:8000/api/health
