# Asset Similarity Search

Учебное full-stack приложение для каталога графических ассетов и демонстрации поиска изображений, похожих по содержанию и художественному стилю.

**Важно о поиске:** приложение не использует нейросетевую модель и не анализирует пиксели загруженного изображения. Страница поиска показывает демонстрационную подборку, упорядоченную по выбранным категории и стилю, а также по совпадениям слов из имени файла с тегами и названиями ассетов.

## Что реализовано

- Каталог ассетов с поиском по названию и фильтрами по категории и стилю.
- Загрузка изображения на страницу поиска и предварительный просмотр.
- Демонстрационное ранжирование ассетов по метаданным каталога.
- Страница с описанием ассета, тегами и цветовой палитрой.
- Регистрация и вход по email и паролю.
- Хеширование паролей Argon2.
- JWT access token и refresh token в HttpOnly cookie с обновлением и отзывом сессии.
- Защищённые API-операции по добавлению, изменению и удалению ассетов.
- Избранное, которое хранится в PostgreSQL отдельно для каждого пользователя.
- Состояния загрузки, пустых результатов и ошибок API.

## Технологии

| Часть | Технологии |
|---|---|
| Frontend | React, TypeScript, Vite, React Router, Material UI |
| Backend | Python, FastAPI, Pydantic, SQLAlchemy |
| База данных | PostgreSQL, Psycopg 3 |
| Авторизация | JWT, Argon2, refresh-сессии |
| Контроль версий | Git |

## Структура проекта

```text
asset-similarity-search/
├── frontend/
│   └── src/
│       ├── app/               # маршруты и тема
│       ├── entities/asset/    # типы и загрузка ассетов из API
│       ├── features/          # авторизация, избранное, формы
│       ├── pages/             # страницы приложения
│       └── shared/            # API-клиент, общие компоненты и стили
├── backend/
│   └── app/
│       ├── api/routes/        # маршруты API
│       ├── core/              # конфигурация и безопасность
│       ├── db/                # подключение и сессии БД
│       ├── models/            # SQLAlchemy-модели
│       ├── schemas/           # схемы Pydantic
│       └── static/assets/     # демонстрационные изображения
├── docs/
│   ├── architecture.md
│   ├── labs-checklist.md
│   └── screenshots/
├── .env.example
└── README.md
```

## Требования

- Python 3.15 (используются актуальные версии библиотек с поддержкой этой версии).
- Node.js 20.19+ или 22.12+.
- PostgreSQL, локальный порт `5432`.
- Git.

Проверить установленные версии:

```powershell
py --version
node --version
npm --version
git --version
```

## Настройка базы и окружения

Создай в PostgreSQL базу `asset_similarity` и пользователя с известным паролем. В корне проекта скопируй пример настроек:

```powershell
Copy-Item .env.example .env
```

В `.env` укажи параметры своей локальной базы и секрет для подписи токенов:

```env
DATABASE_URL=postgresql+psycopg://postgres:YOUR_PASSWORD@localhost:5432/asset_similarity
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
AUTH_SECRET_KEY=your-long-random-secret
ACCESS_TOKEN_MINUTES=15
REFRESH_TOKEN_DAYS=7
FRONTEND_URL=http://localhost:5173
```

Сгенерировать секрет можно командой `py -c "import secrets; print(secrets.token_urlsafe(48))"`. Не добавляй `.env` в Git: он уже исключён в `.gitignore`. Файл `.env.example` содержит только шаблон.

## Запуск backend

Из корневой папки проекта:

```powershell
cd backend
py -3.15 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
uvicorn app.main:app --reload
```

При первом старте SQLAlchemy создаёт отсутствующие таблицы, не удаляя существующие данные. Открой:

- Swagger UI: http://127.0.0.1:8000/docs
- Проверка API и БД: http://127.0.0.1:8000/api/health

В другом терминале заполни каталог демонстрационными данными:

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python -m app.seed
```

Команду seed можно запускать повторно: существующие демонстрационные записи обновляются, дубликаты не создаются.

## Запуск frontend

Открой ещё один терминал из корня проекта:

```powershell
cd frontend
Copy-Item .env.example .env.local
npm install
npm run dev
```

В `frontend/.env.local` по умолчанию указано:

```env
VITE_API_URL=http://localhost:8000
```

Открой http://localhost:5173.

Проверка production-сборки:

```powershell
cd frontend
npm run build
```

## Авторизация

1. Открой `/register` и создай аккаунт (email и пароль не короче 8 символов).
2. После регистрации приложение автоматически войдёт в аккаунт.
3. Access token живёт 15 минут и отправляется в заголовке `Authorization: Bearer ...`.
4. Refresh token — случайный секрет в HttpOnly cookie. В БД хранится его SHA-256 хеш.
5. При обновлении refresh-сессия ротируется. При выходе текущая refresh-сессия отзывается.
6. Избранное привязано к пользователю. Добавление, изменение и удаление ассетов доступны после входа.

Чтение каталога доступно без авторизации. Регистрация и вход выполняются через `/api/auth/register` и `/api/auth/login`.

## Локальная демонстрация на ноутбуке без копирования проекта

Если основной компьютер и ноутбук подключены к одной локальной сети, не нужно переносить проект и устанавливать PostgreSQL на ноутбук. Оба сервера и база продолжают работать на основном ПК, а ноутбук открывает сайт в браузере.

1. На основном ПК узнай IPv4-адрес активного Wi-Fi/Ethernet адаптера командой `ipconfig` (например, `192.168.1.25`).
2. Добавь этот адрес в корневой `.env` в список `CORS_ORIGINS`:

```env
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173,http://192.168.1.25:5173
```

3. Создай `frontend/.env.local` с адресом основного ПК:

```env
VITE_API_URL=http://192.168.1.25:8000
```

4. Перезапусти backend и запусти его с доступом из локальной сети:

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

5. В другом терминале запусти Vite:

```powershell
cd frontend
npm run dev -- --host 0.0.0.0
```

6. На ноутбуке открой `http://192.168.1.25:5173` (подставь реальный IP основного ПК).

При первом запуске Windows может запросить разрешение для Python и Node.js в частной сети — разреши доступ. Оба компьютера должны быть в одной сети; основной ПК должен оставаться включённым. Если школьная/университетская Wi-Fi сеть блокирует соединения между устройствами, можно подключить оба компьютера к одной точке доступа телефона. Не открывай эти порты в публичный интернет.

## Если проект нужно запустить непосредственно на ноутбуке

После отправки проекта в GitHub его можно получить командой:

```powershell
git clone https://github.com/0oCABOo0/asset-similarity-search.git
```

Затем нужно установить Python, Node.js и PostgreSQL, создать базу `asset_similarity`, настроить `.env`, выполнить инструкции запуска backend и frontend выше и запустить `python -m app.seed`. Пароли и локальная база не переносятся через Git.

## Основные API-маршруты

| Метод | Маршрут | Назначение | Доступ |
|---|---|---|---|
| POST | `/api/auth/register` | Регистрация | Публичный |
| POST | `/api/auth/login` | Вход | Публичный |
| POST | `/api/auth/refresh` | Обновить токены | Refresh cookie |
| POST | `/api/auth/logout` | Завершить refresh-сессию | Refresh cookie |
| GET | `/api/auth/me` | Текущий пользователь | Access token |
| GET | `/api/assets` | Список ассетов | Публичный |
| GET | `/api/assets/{id}` | Один ассет | Публичный |
| POST | `/api/assets` | Создать ассет | Access token |
| PUT | `/api/assets/{id}` | Изменить ассет | Access token |
| DELETE | `/api/assets/{id}` | Удалить ассет | Access token |
| GET | `/api/categories` | Список категорий | Публичный |
| POST/PUT/DELETE | `/api/categories...` | Управление категориями | Access token |
| GET | `/api/tags` | Список тегов | Публичный |
| POST/PUT/DELETE | `/api/tags...` | Управление тегами | Access token |
| GET | `/api/me/favorites` | Список избранного | Access token |
| POST/DELETE | `/api/me/favorites/{asset_id}` | Добавить/убрать избранное | Access token |

## Скриншоты для отчёта

Сохрани скриншоты реально запущенного приложения в `docs/screenshots/`:

- `catalog.png` — каталог `/`.
- `search.png` — поиск `/search` с демонстрационными результатами.
- `asset-details.png` — страница ассета `/asset/1` (выбери существующую запись, если ID отличается).
- `favorites.png` — избранное `/favorites` после входа и добавления нескольких ассетов.
- `login.png` и `register.png` — страницы входа и регистрации.

## Лабораторные работы

- ЛР №1 — интерфейс приложения и каркас frontend.
- ЛР №2 — backend, API и работа с PostgreSQL.
- ЛР №3 — архитектура frontend и динамический интерфейс.
- ЛР №4 — аутентификация и авторизация.
- ЛР №5 — интеграция frontend и backend.

Подробное соответствие пунктам методички находится в `docs/labs-checklist.md`.
