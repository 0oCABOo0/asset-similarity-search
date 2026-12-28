"""Legacy demo seeding is replaced by the real CC0 asset importer."""


def main() -> None:
    print("Локальные нарисованные примеры больше не используются в каталоге.")
    print("Для импорта реальных изображений OpenGameArt запусти:")
    print("python -m app.import_assets --limit 400")


if __name__ == "__main__":
    main()
