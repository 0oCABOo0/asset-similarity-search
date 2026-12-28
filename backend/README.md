# Backend

Запускай команды из папки `backend`, а файл `.env` храни в корне всего проекта.

```powershell
py -3.15 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload
```

При старте создаются таблицы PostgreSQL. Демонстрационные записи можно добавить отдельной командой:

```powershell
python -m app.seed
```

Документация: http://127.0.0.1:8000/docs
