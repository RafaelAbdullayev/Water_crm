"""
Загрузка картинок из админки.

До этого адреса картинок вписывались руками, а сами файлы кто-то должен
был класть на сервер отдельно. Теперь картинку можно выбрать прямо
с телефона: файл проверяется, сохраняется рядом с сайтом и сразу
доступен по обычной ссылке.
"""

import hashlib
import os
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile

from ...core.security import get_current_admin
from ...models.user import User

router = APIRouter(prefix="/uploads", tags=["uploads"])

# Каталог, откуда сайт отдаёт статику. Значение можно переопределить
# переменной окружения — на случай, если сайт переедет.
UPLOAD_DIR = Path(os.getenv("UPLOAD_DIR", "/var/www/water_crm/uploads"))
PUBLIC_PREFIX = "/uploads"

MAX_BYTES = 6 * 1024 * 1024

# Тип определяем по первым байтам файла, а не по названию и не по тому,
# что сказал браузер: и то и другое подделывается тривиально.
SIGNATURES = (
    (b"\x89PNG\r\n\x1a\n", ".png"),
    (b"\xff\xd8\xff", ".jpg"),
)


def _detect(data: bytes) -> str:
    for signature, suffix in SIGNATURES:
        if data.startswith(signature):
            return suffix
    # WebP: «RIFF....WEBP»
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return ".webp"
    raise HTTPException(
        status_code=400,
        detail="Подойдёт картинка PNG, JPG или WebP. Похоже, это файл другого вида.",
    )


@router.post("/image")
async def upload_image(
    file: UploadFile = File(...),
    _: User = Depends(get_current_admin),
):
    """Принимает картинку и возвращает ссылку на неё."""
    data = await file.read()

    if not data:
        raise HTTPException(status_code=400, detail="Файл пустой")
    if len(data) > MAX_BYTES:
        size_mb = len(data) / 1024 / 1024
        raise HTTPException(
            status_code=400,
            detail=f"Файл весит {size_mb:.1f} МБ, а можно до 6 МБ. Уменьшите картинку и попробуйте снова.",
        )

    suffix = _detect(data)

    # Имя из содержимого: одна и та же картинка не будет лежать дважды,
    # а разные никогда не перезапишут друг друга.
    name = hashlib.sha256(data).hexdigest()[:16] + suffix

    try:
        UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
        (UPLOAD_DIR / name).write_bytes(data)
    except OSError as error:
        raise HTTPException(
            status_code=500,
            detail=f"Не удалось сохранить файл в {UPLOAD_DIR}: {error}",
        )

    return {"url": f"{PUBLIC_PREFIX}/{name}", "size": len(data)}
