"""
Настройки магазина и служебные действия администратора.

Настройки хранятся парами «ключ — значение», значения строками.
Список DEFAULTS задаёт, какие ключи существуют и что подставлять,
пока администратор ничего не менял.
"""

import json

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import Dict
from pydantic import BaseModel

from ...core.database import get_db
from ...core.security import get_current_admin, verify_password, get_password_hash
from ...models.user import User
from ...models.setting import Setting

router = APIRouter(prefix="/admin", tags=["admin"])

# ключ -> значение по умолчанию
DEFAULTS: Dict[str, str] = {
    "company_name": "Грин Ворлд",
    "phone_main": "+7 922 798-93-65",
    "phone_extra": "",
    "email": "Emin.khalilov.89@mail.ru",
    "address": "г. Сургут, ул. Быстринская, д. 17, пом. 17",
    "work_hours": "Ежедневно с 09:00 до 21:00",
    "telegram": "https://t.me/RafaelAbdullayev",
    "delivery_price": "0",
    "free_delivery_from": "0",
    "delivery_time_minutes": "60",
    "min_order_sum": "0",
    "low_stock_threshold": "10",
    # Баннер на главной в приложении. Пусто — приложение само напишет
    # настоящие условия доставки, чтобы не обещать несуществующую скидку.
    "promo_title": "",
    "promo_text": "",
    # Первый экран приложения: фотография и надписи поверх неё
    "hero_title": "",
    "hero_subtitle": "",
    "hero_image": "",
    # Картинка фона: адрес загруженного файла и то, как её показывать.
    # Пусто — сайт рисует прежний градиент.
    "background_image": "",
    # Название сайта (в шапке, на вкладке браузера)
    "site_title": "Грин Ворлд",
    # Подзаголовок в hero-секции
    "hero_badge": "Доставка воды",
    "hero_description": "Кристальная чистота в каждой капле. Заботимся о вашем здоровье с 2015 года.",
    # Кнопки на главной
    "hero_button_text": "Заказать воду",
    "hero_link_text": "Посмотреть товары и услуги",
    # Заголовки секций
    "advantages_title": "Наши преимущества",
    "advantages_subtitle": "ПОЧЕМУ МЫ",
    "reviews_title": "Что говорят клиенты",
    "reviews_subtitle": "ОТЗЫВЫ",
    "contacts_title": "Свяжитесь с нами",
    "contacts_subtitle": "Мы всегда на связи",
    # hero — картинка на первом экране главной, page — фон всех страниц,
    # corner — картинка целиком в углу экрана
    "background_mode": "hero",
    # насколько приглушить картинку, чтобы текст поверх читался, в процентах
    "background_dim": "55",
    # Тексты сайта. Абзацы раздела «О нас» разделяются пустой строкой.
    "about_text": (
        "Приветствуем! Мы — служба доставки технологически чистой воды «Грин Ворлд».\n\n"
        "Мы не просто привозим воду, мы ценим ваше время. Специально для этого мы разработали "
        "собственную CRM-систему и умный сайт. Теперь заказ оформляется всего в 3 клика, а система "
        "сама помнит ваш график, присылает вежливое напоминание в SMS и рассчитывает идеальное "
        "время прибытия курьера.\n\n"
        "Никаких лишних звонков и опозданий — всё работает как часы, чтобы вы думали о здоровье, "
        "а не о логистике."
    ),
    # Что помощник в чате знает о компании. Администратор пишет сюда
    # факты своими словами; блоки разделяются пустой строкой, первая
    # строка блока — тема или вопрос.
    "assistant_knowledge": (
        "# Строки, начинающиеся с решётки, — подсказки для вас. Клиент их не видит.\n"
        "# Метка ___ означает «здесь нужен ваш факт». Пока она в блоке, помощник\n"
        "# этот блок не использует — клиент никогда не увидит «доплата ___ рублей».\n"
        "# Блоки отделяются пустой строкой, первая строка блока — тема вопроса.\n"
        "\n"
        "Опыт работы\n"
        "# Впишите год начала работы и примерное число постоянных клиентов.\n"
        "Возим воду с ___ года, у нас около ___ постоянных клиентов.\n"
        "\n"
        "Юридическим лицам\n"
        "Работаем с организациями по договору и безналичному расчёту, выставляем счета\n"
        "и закрывающие документы. Для постоянных клиентов возможна индивидуальная цена —\n"
        "обсудим с менеджером.\n"
        "\n"
        "Регулярная доставка по расписанию\n"
        "Можно договориться о доставке по графику — например, каждый вторник.\n"
        "Напоминание придёт заранее, звонить каждый раз не нужно.\n"
        "\n"
        "Отмена и перенос заказа\n"
        "Отменить или перенести заказ можно звонком до выезда курьера — это бесплатно.\n"
        "Если курьер уже в пути, всё равно позвоните: перенесём на удобное время.\n"
        "\n"
        "Доставка за город\n"
        "# Впишите посёлки и радиус, куда возите, и доплату за выезд.\n"
        "Возим в ___ в радиусе ___ км от города. Доплата за выезд — ___ рублей.\n"
        "Уточните адрес у оператора, посчитаем точно.\n"
        "\n"
        "Подъём на этаж\n"
        "# Впишите своё правило: бесплатно на любой этаж, или только при лифте,\n"
        "# или доплата за этаж без лифта.\n"
        "Курьер поднимает воду до квартиры или офиса: ___.\n"
        "\n"
        "Самовывоз\n"
        "# Если самовывоза нет, так и напишите — и уберите метку ___.\n"
        "___\n"
        "\n"
        "Кулеры в аренду\n"
        "# Впишите стоимость аренды в месяц и условия: от скольких бутылей бесплатно,\n"
        "# нужен ли залог за кулер.\n"
        "Аренда кулера — ___ рублей в месяц. От ___ бутылей в месяц аренда бесплатная.\n"
        "Залог за кулер ___.\n"
        "\n"
        "Продажа кулеров и помп\n"
        "# Впишите, что есть в продаже и по какой цене.\n"
        "В продаже есть ___. Механическая помпа — ___ рублей.\n"
        "\n"
        "Обслуживание кулеров\n"
        "# Впишите стоимость санобработки и условия выезда мастера.\n"
        "Рекомендуем санитарную обработку кулера раз в 6 месяцев.\n"
        "Стоимость — ___ рублей, выезд мастера ___.\n"
        "\n"
        "Документы на воду\n"
        "Сертификаты и результаты лабораторных анализов пришлём по запросу —\n"
        "в мессенджер или на почту. Просто попросите оператора.\n"
        "\n"
        "Срок хранения воды\n"
        "# Впишите свои сроки, они зависят от тары и условий хранения.\n"
        "Закрытая бутыль хранится ___ месяцев в тёмном прохладном месте.\n"
        "После вскрытия воду лучше выпить за ___ дней.\n"
        "\n"
        "Скидки постоянным клиентам\n"
        "# Если скидок нет, напишите «цена одинаковая для всех» и уберите метку ___.\n"
        "___\n"
        "\n"
        "Если что-то не так с заказом\n"
        "Позвоните нам, разберёмся: заменим бутыль, вернём деньги или привезём\n"
        "повторно — как вам удобнее. Претензии принимаем в день доставки.\n"
        "\n"
        "Праздники\n"
        "# Впишите, работаете ли в государственные праздники.\n"
        "Обычный режим — ежедневно с 09:00 до 21:00, включая выходные.\n"
        "В государственные праздники ___."
    ),
    # Карточки блока «Наши преимущества», список в формате JSON
    "advantages": json.dumps(
        [
            {"icon": "droplet", "title": "Кристальная чистота", "desc": "Многоступенчатая система фильтрации"},
            {"icon": "truck", "title": "Быстрая доставка", "desc": "Доставка в день заказа"},
            {"icon": "shield", "title": "Гарантия качества", "desc": "Сертифицированная вода"},
            {"icon": "star", "title": "Лучшие цены", "desc": "Прямые поставки от производителя"},
            {"icon": "clock", "title": "Ежедневно с 09:00 до 21:00", "desc": "Без выходных и перерывов"},
            {"icon": "heart", "title": "Свои люди", "desc": "Помним ваш график и не звоним лишний раз"},
        ],
        ensure_ascii=False,
    ),
}

# Иконки, которые умеет рисовать сайт. Чужое имя подменяем на каплю,
# иначе на месте карточки была бы пустота.
ALLOWED_ICONS = [
    "droplet", "truck", "shield", "star", "clock", "users",
    "award", "heart", "thumbs-up", "package", "phone", "leaf",
    "wallet", "map-pin", "check",
]

# настройки, которые разрешено читать без авторизации:
# их показывает сам сайт в разделе контактов и доставки
PUBLIC_KEYS = [
    "company_name",
    "phone_main",
    "phone_extra",
    "email",
    "address",
    "work_hours",
    "telegram",
    "delivery_price",
    "free_delivery_from",
    "delivery_time_minutes",
    "min_order_sum",
    "promo_title",
    "promo_text",
    "hero_title",
    "hero_subtitle",
    "hero_image",
    "about_text",
    "advantages",
    "background_image",
    "background_mode",
    "background_dim",
    "assistant_knowledge",
    "site_title",
    "hero_badge",
    "hero_description",
    "hero_button_text",
    "hero_link_text",
    "advantages_title",
    "advantages_subtitle",
    "reviews_title",
    "reviews_subtitle",
    "contacts_title",
    "contacts_subtitle",
]


class SettingsIn(BaseModel):
    settings: Dict[str, str]


class PasswordIn(BaseModel):
    current_password: str
    new_password: str


def _read_all(db: Session) -> Dict[str, str]:
    saved = {s.key: (s.value or "") for s in db.query(Setting).all()}
    return {key: saved.get(key, default) for key, default in DEFAULTS.items()}


def _clean_advantages(raw: str) -> str:
    """
    Проверяет и нормализует список преимуществ.

    Значение приходит строкой JSON. Битую строку сюда пускать нельзя:
    сайт не смог бы разобрать её и блок пропал бы со страницы.
    """
    try:
        items = json.loads(raw)
    except (ValueError, TypeError):
        raise HTTPException(status_code=400, detail="Список преимуществ повреждён и не был сохранён")

    if not isinstance(items, list):
        raise HTTPException(status_code=400, detail="Преимущества должны быть списком")

    if len(items) > 12:
        raise HTTPException(status_code=400, detail="Больше 12 карточек преимуществ не поместится на страницу")

    cleaned = []
    for item in items:
        if not isinstance(item, dict):
            raise HTTPException(status_code=400, detail="Каждое преимущество должно быть карточкой с заголовком")

        title = str(item.get("title") or "").strip()
        if not title:
            raise HTTPException(status_code=400, detail="У каждой карточки должен быть заголовок")

        icon = str(item.get("icon") or "").strip()
        cleaned.append({
            "icon": icon if icon in ALLOWED_ICONS else "droplet",
            "title": title[:80],
            "desc": str(item.get("desc") or "").strip()[:200],
        })

    return json.dumps(cleaned, ensure_ascii=False)


@router.get("/settings")
def get_settings(db: Session = Depends(get_db), _: User = Depends(get_current_admin)):
    """Все настройки магазина для админки."""
    return _read_all(db)


@router.put("/settings")
def update_settings(
    data: SettingsIn,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """
    Сохраняет переданные настройки. Ключи, которых нет в DEFAULTS,
    игнорируем — иначе в таблицу попадёт мусор с любой опечаткой.
    """
    unknown = [k for k in data.settings if k not in DEFAULTS]
    if unknown:
        raise HTTPException(status_code=400, detail=f"Неизвестные настройки: {', '.join(unknown)}")

    for key, value in data.settings.items():
        if key == "advantages":
            value = _clean_advantages(value)

        row = db.query(Setting).filter(Setting.key == key).first()
        if row:
            row.value = value
        else:
            db.add(Setting(key=key, value=value))

    db.commit()
    return {"message": "Настройки сохранены", "settings": _read_all(db)}


@router.get("/knowledge-template")
def get_knowledge_template(_: User = Depends(get_current_admin)):
    """
    Пустой шаблон базы знаний — чтобы в админке можно было начать заново,
    если текст случайно стёрли или запутались в правках.
    """
    return {"template": DEFAULTS["assistant_knowledge"]}


@router.get("/icons")
def get_icons(_: User = Depends(get_current_admin)):
    """Иконки, доступные для карточек преимуществ."""
    return {"icons": ALLOWED_ICONS}


@router.get("/settings/public")
def get_public_settings(db: Session = Depends(get_db)):
    """Контакты и условия доставки для показа на сайте — без авторизации."""
    everything = _read_all(db)
    return {key: everything[key] for key in PUBLIC_KEYS}


@router.post("/change-password")
def change_admin_password(
    data: PasswordIn,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    """Смена собственного пароля администратора."""
    if not verify_password(data.current_password, current_admin.hashed_password):
        raise HTTPException(status_code=400, detail="Текущий пароль указан неверно")

    if len(data.new_password) < 8:
        raise HTTPException(status_code=400, detail="Новый пароль должен быть не короче 8 символов")

    if data.new_password == data.current_password:
        raise HTTPException(status_code=400, detail="Новый пароль совпадает со старым")

    current_admin.hashed_password = get_password_hash(data.new_password)
    db.commit()
    return {"message": "Пароль изменён. Войдите заново с новым паролем."}
