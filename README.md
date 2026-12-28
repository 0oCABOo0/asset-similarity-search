# Asset Similarity Search

Учебное full-stack приложение для каталога графических ассетов и демонстрации поиска изображений, похожих по содержанию и художественному стилю.

> В рамках лабораторных работ №1–3 реализованы интерфейс, серверная часть, база данных и интерактивность. Поиск на странице Search пока демонстрационный: приложение показывает заранее подготовленные результаты и **не выполняет нейросетевое сравнение изображений**. Реальный алгоритм поиска можно добавить отдельным этапом.

## Технологии

- **Frontend:** React, TypeScript, Vite, React Router, Material UI.
- **Backend:** Python, FastAPI, Pydantic, SQLAlchemy.
- **Database:** PostgreSQL, Psycopg 3.
- **Version control:** Git.

## Возможности

- Каталог ассетов с поиском по названию и фильтрами по категории и стилю.
- Загрузка изображения на экран поиска с предварительным просмотром.
- Демонстрационная выдача похожих ассетов.
- Страница с подробной информацией об ассете.
- Избранное с сохранением в браузере.
- Локальная форма добавления демонстрационного ассета в каталог.
- REST API для создания, чтения, изменения и удаления ассетов, категорий и тегов.
- Проверка входных данных и понятные HTTP-ошибки.

## Структура проекта

```text
asset-similarity-search/
├── frontend/                 # React + TypeScript
│   └── src/
│       ├── app/               # запуск, маршруты и тема
│       ├── entities/asset/    # типы, демонстрационные данные и состояние
│       ├── features/          # избранное, фильтры, загрузка изображения
│       ├── pages/             # страницы приложения
│       └── shared/            # общие компоненты и стили
├── backend/                  # FastAPI + SQLAlchemy
│   └── app/
│       ├── api/routes/        # API-маршруты
│       ├── core/              # конфигурация
│       ├── db/                # подключение и базовый класс моделей
│       ├── models/            # таблицы БД
│       ├── schemas/           # схемы Pydantic
│       └── static/assets/     # примеры изображений для API
├── docs/
│   ├── architecture.md
│   ├── labs-checklist.md
│   └── screenshots/
├── .env.example
└── README.md
```

## Требования

- Python 3.15 (проект использует актуальные версии FastAPI, SQLAlchemy и Psycopg с поддержкой Python 3.15).
- Node.js 20.19+ или 22.12+.
- PostgreSQL 10+; локально используется порт `5432`.
- Git.

Проверить версии можно командами:

```powershell
py --version
node --version
npm --version
git --version
```

## 1. Подготовка базы данных

В PostgreSQL должна существовать база `asset_similarity` и пользователь `postgres` с известным тебе паролем.

Если база ещё не создана, её можно создать через DataGrip или выполнить в Query Console:

```sql
CREATE DATABASE asset_similarity;
```

В корне проекта скопируй пример настроек:

```powershell
Copy-Item .env.example .env
```

Открой `.env` и замени `YOUR_PASSWORD` на пароль локального пользователя PostgreSQL:

```env
DATABASE_URL=postgresql+psycopg://postgres:YOUR_PASSWORD@localhost:5432/asset_similarity
CORS_ORIGINS=http://localhost:5173
```

Не добавляй `.env` в Git. Он уже исключён в `.gitignore`.

## 2. Запуск backend

Открой первый терминал VS Code в корне проекта и выполни:

```powershell
cd backend
py -3.15 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
```

Перейди в корень проекта и создай `.env` по инструкции выше, если ещё не сделал этого. После этого вернись в папку `backend` и запусти сервер:

```powershell
uvicorn app.main:app --reload
```

При первом запуске таблицы создаются автоматически. Открой документацию API:

- Swagger UI: http://127.0.0.1:8000/docs
- Проверка состояния: http://127.0.0.1:8000/api/health

Чтобы добавить в БД несколько демонстрационных категорий, тегов и ассетов, открой второй терминал:

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python -m app.seed
```

Повторный запуск seed не создаёт дубликаты.

## 3. Запуск frontend

Открой второй терминал VS Code в корне проекта (если использовал его для seed — сначала вернись в корень):

```powershell
cd frontend
npm install
npm run dev
```

Vite выведет локальный адрес, обычно это http://localhost:5173.

Frontend в лабораторных №1–3 использует локальные демонстрационные данные. Backend и PostgreSQL запускаются отдельно и проверяются через Swagger UI. Подключение всех экранов к реальному API относится к этапу интеграции проекта.

## 4. Проверка CRUD через Swagger

После запуска backend открой http://127.0.0.1:8000/docs.

Основные маршруты:

| Метод | Маршрут | Действие |
|---|---|---|
| GET | `/api/assets` | Список ассетов; доступны `q`, `category_id`, `style`, `tag` |
| GET | `/api/assets/{id}` | Один ассет |
| POST | `/api/assets` | Создать ассет |
| PUT | `/api/assets/{id}` | Изменить ассет |
| DELETE | `/api/assets/{id}` | Удалить ассет |
| GET/POST | `/api/categories` | Список / создание категорий |
| GET/PUT/DELETE | `/api/categories/{id}` | Просмотр / изменение / удаление категории |
| GET/POST | `/api/tags` | Список / создание тегов |
| GET/PUT/DELETE | `/api/tags/{id}` | Просмотр / изменение / удаление тега |

Пример тела запроса для `POST /api/assets`:

```json
{
  "title": "Moonlit Sword",
  "description": "A hand-painted fantasy sword.",
  "image_path": "http://localhost:8000/static/assets/sword.svg",
  "style": "Hand-painted",
  "category_id": 1,
  "tag_ids": [1, 2]
}
```

Для создания ассета `category_id` можно оставить `null`. Переданные `tag_ids` должны существовать.

## 5. Скриншоты для лабораторной работы

После запуска frontend сделай скриншоты четырёх экранов и сохрани их в `docs/screenshots/`:

- `catalog.png` — `/`
- `search.png` — `/search`
- `asset-details.png` — `/asset/sword-01`
- `favorites.png` — `/favorites`

В Windows можно использовать `Win + Shift + S`. Инструкция также лежит в `docs/screenshots/README.md`.

## 6. Остановка

Остановить backend и frontend можно сочетанием `Ctrl + C` в соответствующих терминалах.

## Лабораторные работы

- ЛР №1 — интерфейс приложения и каркас frontend.
- ЛР №2 — backend, API и работа с PostgreSQL.
- ЛР №3 — архитектура frontend и динамический интерфейс.

Подробная таблица соответствия заданиям находится в `docs/labs-checklist.md`.
