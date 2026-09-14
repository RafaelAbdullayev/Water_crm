import os
from pathlib import Path
from typing import List


def _env_file_value(key: str, default: str = "") -> str:
    """
    Читает одно значение из backend/.env.

    Загрузить весь файл через load_dotenv() нельзя: в нём лежат свои
    DATABASE_URL и SECRET_KEY, отличные от тех, с которыми сейчас работает
    сервис. Их подмена отцепила бы приложение от рабочей базы и разлогинила
    всех пользователей. Поэтому берём ровно тот параметр, который нужен.

    Переменная окружения важнее файла — так ключ можно задать и через systemd.
    """
    from_env = os.getenv(key)
    if from_env:
        return from_env

    env_path = Path(__file__).resolve().parents[2] / ".env"
    try:
        for raw_line in env_path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            name, _, value = line.partition("=")
            if name.strip() == key:
                return value.strip().strip('"').strip("'").strip()
    except OSError:
        pass

    return default


class Settings:
    database_url: str = os.getenv("DATABASE_URL", "sqlite:///./water_delivery.db")
    secret_key: str = os.getenv("SECRET_KEY", "change-this-secret-key-in-production")
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 1440
    cors_origins: List[str] = [
        "http://localhost:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",
    ]
    debug: bool = os.getenv("DEBUG", "True").lower() == "true"

    # Ключ для обмена с 1С. Пустое значение = обмен выключен,
    # чтобы случайно не открыть доступ к данным без ключа.
    integration_api_key: str = _env_file_value("INTEGRATION_API_KEY")

    # Помощник в чате. Без ключа отвечает по базе знаний сайта;
    # с ключом ответ составляет языковая модель.
    #
    # ASSISTANT_PROVIDER выбирает, куда обращаться: gigachat, anthropic
    # или openai (этот подходит и для Ollama, и для Groq — у них общий
    # формат запроса). Пусто — значит anthropic, как было раньше.
    assistant_provider: str = _env_file_value("ASSISTANT_PROVIDER").strip().lower()
    assistant_api_key: str = _env_file_value("ASSISTANT_API_KEY")
    assistant_model: str = _env_file_value("ASSISTANT_MODEL")
    assistant_api_url: str = _env_file_value("ASSISTANT_API_URL")

    # Способ подписи запроса. Почти везде это «Bearer», но Яндекс ждёт
    # «Api-Key». Отдельная настройка избавляет от правки кода, если
    # провайдер окажется с причудой.
    assistant_auth_scheme: str = _env_file_value("ASSISTANT_AUTH_SCHEME", "Bearer")

    # Только для GigaChat: адрес выдачи токена, область доступа и файл
    # с корневым сертификатом НУЦ Минцифры. Без сертификата запрос
    # обрывается на проверке подлинности сервера Сбера.
    assistant_auth_url: str = _env_file_value("ASSISTANT_AUTH_URL")
    assistant_scope: str = _env_file_value("ASSISTANT_SCOPE", "GIGACHAT_API_PERS")
    assistant_ca_bundle: str = _env_file_value("ASSISTANT_CA_BUNDLE")

settings = Settings()
