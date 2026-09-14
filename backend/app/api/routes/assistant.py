"""
Помощник в чате на сайте.

Отвечает по данным самого сайта: товары и цены берутся из базы,
контакты и условия доставки — из настроек магазина, остальное —
из подготовленных ответов на частые вопросы.

Если в .env задан ASSISTANT_API_KEY, ответ составляет языковая модель,
а подборка данных уходит ей как справка. При любой ошибке обращения
к модели отвечаем из базы знаний: посетитель не должен видеть сбой.
"""

import base64
import json
import re
import ssl
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
from collections import defaultdict
from pathlib import Path
from typing import Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ...core.config import settings
from ...core.database import get_db
from ...core.security import get_current_admin
from ...models.product import Product
from ...models.setting import Setting
from ...models.user import User
from .admin_settings import DEFAULTS

router = APIRouter(prefix="/assistant", tags=["assistant"])

MAX_MESSAGE_LENGTH = 1000
MAX_HISTORY = 10

# Ограничение частоты: столько обращений с одного адреса за окно.
# Нужно и от перебора, и чтобы обращения к платной модели не ушли в разнос.
RATE_LIMIT = 20
RATE_WINDOW_SECONDS = 60
_requests: Dict[str, List[float]] = defaultdict(list)


class ChatIn(BaseModel):
    message: str
    history: Optional[List[Dict[str, str]]] = None


def _check_rate_limit(request: Request) -> None:
    who = request.client.host if request.client else "unknown"
    now = time.time()

    recent = [t for t in _requests[who] if now - t < RATE_WINDOW_SECONDS]
    if len(recent) >= RATE_LIMIT:
        raise HTTPException(
            status_code=429,
            detail="Слишком много сообщений подряд. Подождите минуту или позвоните нам.",
        )

    recent.append(now)
    _requests[who] = recent

    # чистим адреса, с которых давно не писали, чтобы словарь не рос вечно
    if len(_requests) > 500:
        for key in [k for k, v in _requests.items() if not v or now - v[-1] > RATE_WINDOW_SECONDS * 10]:
            _requests.pop(key, None)


def _shop(db: Session) -> Dict[str, str]:
    saved = {s.key: (s.value or "") for s in db.query(Setting).all()}
    return {key: saved.get(key) or default for key, default in DEFAULTS.items()}


def _products(db: Session) -> List[Product]:
    return db.query(Product).filter(Product.is_active != False).all()  # noqa: E712


def _price_list(products: List[Product]) -> str:
    if not products:
        return "Список товаров сейчас уточняется — позвоните нам, подскажем цены."
    lines = []
    for p in products:
        stock = "в наличии" if (p.stock_quantity or 0) > 0 else "под заказ"
        # объём без лишнего нуля: «19 л», а не «19.0 л»
        volume = f"{p.volume_liters:g}"
        lines.append(f"• {p.name} ({volume} л) — {int(p.price)} ₽, {stock}")
    return "\n".join(lines)


def _delivery_text(shop: Dict[str, str]) -> str:
    price = shop.get("delivery_price", "0").strip()
    free_from = shop.get("free_delivery_from", "0").strip()
    minutes = shop.get("delivery_time_minutes", "").strip()

    parts = []
    if price and price != "0":
        parts.append(f"Доставка стоит {price} ₽")
        if free_from and free_from != "0":
            parts.append(f"а от {free_from} ₽ — бесплатно")
    else:
        parts.append("Доставка по городу бесплатная")

    text = ", ".join(parts) + "."
    if minutes and minutes != "0":
        text += f" Обычно привозим примерно за {minutes} минут."
    text += " При заказе до 12:00 стараемся доставить в тот же день."
    return text


def _contacts_text(shop: Dict[str, str]) -> str:
    lines = []
    if shop.get("phone_main"):
        lines.append(f"Телефон: {shop['phone_main']}")
    if shop.get("phone_extra"):
        lines.append(f"Ещё телефон: {shop['phone_extra']}")
    if shop.get("email"):
        lines.append(f"Почта: {shop['email']}")
    if shop.get("work_hours"):
        lines.append(f"Работаем: {shop['work_hours']}")
    return "\n".join(lines) if lines else "Свяжитесь с нами по телефону на странице контактов."


# ==================== БАЗА ЗНАНИЙ ====================

def _normalize(text: str) -> str:
    """Приводим к нижнему регистру и убираем всё, кроме букв и цифр."""
    text = text.lower().replace("ё", "е")
    return re.sub(r"[^a-zа-я0-9]+", " ", text).strip()


def _intents(shop: Dict[str, str], products: List[Product]):
    """
    Темы вопросов и ответы на них.

    Ключевые слова — это начала слов: «цен» найдётся и в «цена»,
    и в «цены», и в «ценам». Для русского языка этого хватает,
    и не нужен отдельный разборщик словоформ.
    """
    address = shop.get("address", "")
    min_sum = shop.get("min_order_sum", "0").strip()

    return [
        {
            "name": "greeting",
            "keywords": [["привет", "здравств", "добрый ден", "добрый веч", "доброе утр", "здоров", "хай"]],
            "answer": "Здравствуйте! Я помощник службы доставки воды. Подскажу по ценам, доставке и заказу — спрашивайте.",
        },
        {
            "name": "thanks",
            "keywords": [["спасиб", "благодар", "пасиб", "спс"]],
            "answer": "Пожалуйста! Если появятся вопросы — пишите, я здесь.",
        },
        {
            "name": "bye",
            "keywords": [["пока", "до свидан", "всего доброг", "досвидан"]],
            "answer": "До связи! Хорошего дня.",
        },
        {
            # Вес выше: про цену спрашивают чаще всего, а слово «цена» короткое
            # и проигрывало длинным словам из других тем («бутыль», «доставка»).
            "name": "price",
            "priority": 2,
            # Голого «сколько» здесь нет намеренно: «сколько ждать доставку» —
            # это вопрос про сроки, а не про деньги.
            "keywords": [["цена", "цену", "цены", "цен", "стоит", "стоимост", "почем", "прайс",
                          "сколько стоит", "сколько буд", "сколько за", "дорог", "рубл", "тариф"]],
            "answer": "Вот наши цены:\n\n" + _price_list(products)
            + ("\n\nДля юрлиц и постоянных клиентов возможна своя цена — уточните у оператора."),
        },
        {
            # Вес такой же, как у цен: «сколько стоит доставка» — это вопрос
            # про доставку, а не про прайс, хотя слово «стоит» там есть.
            # Второй набор слов добавляет очков именно такому вопросу.
            "name": "delivery",
            "priority": 2,
            "keywords": [
                ["достав", "привез", "привоз", "курьер", "когда буд", "быстро", "срок"],
                ["стоит доставк", "стоимост доставк", "цена доставк", "за доставку",
                 "доставка платн", "платная достав", "бесплатная достав"],
            ],
            "answer": _delivery_text(shop),
        },
        {
            "name": "order",
            "keywords": [["заказ", "оформ", "купит", "заказат", "хочу вод", "нужна вод", "как приобрест"]],
            "answer": "Заказать просто: нажмите «Заказать воду» на главной странице, выберите товар "
                      "и количество, укажите адрес и телефон. Мы перезвоним для подтверждения."
                      + (f"\n\nМинимальная сумма заказа — {min_sum} ₽." if min_sum and min_sum != "0" else ""),
        },
        {
            "name": "payment",
            "keywords": [["оплат", "оплачив", "карт", "налич", "перевод", "счет", "безнал", "плат"]],
            "answer": "Оплатить можно наличными или картой курьеру, а также онлайн при оформлении. "
                      "Юридическим лицам выставляем счёт — накладную можно скачать в личном кабинете.",
        },
        {
            "name": "hours",
            "keywords": [["график", "режим работ", "во сколько", "часы работ", "работает", "выходн", "открыт"]],
            "answer": f"Режим работы: {shop.get('work_hours') or 'уточните по телефону'}.\n\n"
                      + _contacts_text(shop),
        },
        {
            "name": "contacts",
            "keywords": [["телефон", "контакт", "позвон", "связат", "номер", "почт", "email", "мейл", "оператор", "человек", "менеджер"]],
            "answer": "Вот как с нами связаться:\n\n" + _contacts_text(shop)
                      + "\n\nМожно написать и в мессенджер — кнопки есть внизу главной страницы.",
        },
        {
            "name": "address",
            # «офис» здесь намеренно нет: «вода в офис» — это вопрос
            # организации о поставках, а не о том, где нас найти
            "keywords": [["адрес", "где вы", "где наход", "самовывоз", "заеха", "приеха", "как добрат"]],
            "answer": (f"Мы находимся по адресу: {address}." if address else "Адрес уточните у оператора по телефону.")
                      + f"\n\n{_contacts_text(shop)}",
        },
        {
            "name": "bottles",
            # Длинные обороты про «свою» тару стоят рядом с короткими не зря:
            # без них «привезти воду в мою бутыль» перевешивало в сторону
            # доставки — там нашлось «привез».
            "keywords": [
                ["тар", "бутыл", "залог", "вернут бутыл", "обмен", "пуст", "19 литр", "19л", "емкост"],
                ["своя бутыл", "свою бутыл", "своей бутыл", "своя тар", "свою тар", "своей тар",
                 "мою бутыл", "моя бутыл", "моей бутыл", "мою тар", "своя ем", "чужие бутыл", "чужую бутыл"],
            ],
            "answer": "Залога за тару у нас нет. Если бутыль своя — привезём воду в неё, платить за тару "
                      "не нужно. Если своей тары нет, бутыль покупается один раз и остаётся вашей. "
                      "Обратно бутыли не выкупаем.",
        },
        {
            "name": "quality",
            "keywords": [["качеств", "откуда", "очищ", "очист", "фильтр", "скважин", "сертификат",
                          "кипяч", "кипят", "безопасн", "состав", "польз", "чист", "какая вод",
                          "сыр", "минерал", "артезиан", "хлор", "примес", "запах вод"]],
            "answer": "Воду мы очищаем сами — она проходит многоступенчатую систему фильтрации, "
                      "которая убирает хлор, тяжёлые металлы, механические примеси и запах. "
                      "Пить можно без кипячения: она безопасна и подходит для ежедневного употребления. "
                      "Сертификаты качества пришлём по запросу в мессенджер.",
        },
        {
            "name": "cooler",
            "keywords": [["кулер", "помп", "аренд", "оборудован", "диспенсер", "чистк", "санитарн", "обслужив"]],
            "answer": "Кулеры и помпы даём в аренду — настольные и напольные. Санитарную обработку "
                      "кулера рекомендуем раз в 6 месяцев, эту услугу тоже можно заказать у нас.",
        },
        {
            "name": "minimum",
            "keywords": [["минимальн", "от скольк", "меньше", "одну бутыл", "1 бутыл"]],
            "answer": "Доставляем от 2 бутылей по 19 литров или от 1 упаковки мелкой тары."
                      + (f" Минимальная сумма заказа — {min_sum} ₽." if min_sum and min_sum != "0" else ""),
        },
        {
            "name": "account",
            "keywords": [["кабинет", "мои заказ", "истори", "войти", "логин", "парол", "регистрац", "избранн"]],
            "answer": "В личном кабинете видно историю заказов, избранное и настройки. Вход — кнопка "
                      "в меню сайта. Заказ можно повторить в один клик из истории.",
        },
        {
            "name": "status",
            # вес выше: «где мой заказ» иначе перебивался общим ответом про доставку
            "priority": 3,
            "keywords": [["где мой заказ", "мой заказ", "статус", "отслед", "не привезл", "не приехал", "задерж", "до сих пор"]],
            "answer": "Статус заказа виден в личном кабинете, в разделе «Мои заказы». Если заказ "
                      "задерживается — позвоните нам, разберёмся быстро:\n\n" + _contacts_text(shop),
        },
        {
            "name": "about",
            # вес выше: «давно работаете» — это вопрос про опыт компании,
            # а не про режим работы, хотя слово «работаете» есть и там
            "priority": 2,
            "keywords": [["о компан", "о вас", "кто вы", "расскажи о", "расскажите о", "чем занимаетес",
                          "давно", "сколько лет", "опыт", "надежн", "доверя", "с какого год"]],
            # текст из админки, обрезанный до первого абзаца: в чате
            # уместен короткий ответ, а не вся страница «О нас»
            "answer": (shop.get("about_text", "").split("\n\n")[0].strip()
                       or "Мы служба доставки питьевой воды.")
                      + "\n\nПодробнее — в разделе «О нас» на сайте.",
        },
        {
            "name": "legal",
            # вес выше: у вопросов организаций свои слова («безнал», «офис»),
            # но они встречаются и в темах про оплату и адрес
            "priority": 2,
            "keywords": [["юрлиц", "юридическ", "организац", "офис", "договор", "безнал",
                          "закрывающ", "бухгалт", "ндс", "реквизит", "оптом", "опт"]],
            "answer": "Работаем с организациями по договору и безналичному расчёту, выставляем счета "
                      "и закрывающие документы. Для постоянных клиентов возможна своя цена — "
                      "оставьте заявку или позвоните:\n\n" + _contacts_text(shop),
        },
        {
            "name": "schedule",
            "keywords": [["регулярн", "по расписан", "каждую недел", "постоянн", "подписк", "абонемент",
                          "график постав", "раз в недел", "автоматическ"]],
            "answer": "Можно договориться о регулярной доставке по расписанию — например, каждый вторник. "
                      "Напоминание придёт заранее, звонить каждый раз не нужно. Настроим по телефону.",
        },
        {
            "name": "cancel",
            # вес выше: «хочу отменить заказ» иначе перебивалось общим
            # ответом о том, как оформить заказ — из-за слова «заказ»
            "priority": 3,
            "keywords": [["отмен", "перенест", "перенос", "передумал", "не нужно больш", "изменить заказ",
                          "поменять адрес", "другой ден"]],
            "answer": "Отменить или перенести заказ можно звонком до выезда курьера — это бесплатно:\n\n"
                      + _contacts_text(shop),
        },
        {
            "name": "discount",
            "keywords": [["скидк", "акци", "выгодн", "дешевл", "бонус", "промокод", "подарок", "распродаж"]],
            "answer": "Постоянным клиентам и организациям делаем индивидуальную цену — она зависит "
                      "от объёма. Про действующие предложения спросите у оператора:\n\n"
                      + _contacts_text(shop),
        },
        {
            "name": "documents",
            "keywords": [["документ", "накладн", "чек", "счет фактур", "акт", "отчетн", "квитанц"]],
            "answer": "Накладную по заказу можно скачать в личном кабинете. Организациям выставляем "
                      "счёт и передаём закрывающие документы — уточните у оператора, что именно нужно.",
        },
        {
            "name": "complaint",
            # вес выше: в жалобе часто есть слова из других тем
            # («привезли», «заказал»), и без веса побеждала не та тема
            "priority": 3,
            "keywords": [["жалоб", "пожалов", "недовол", "плох", "верните деньг", "вернуть деньг",
                          "обман", "испорч", "брак", "претенз", "грязн", "мутн", "запах", "невкусн",
                          "хамств", "нагруб", "ужасн", "отврат"]],
            "answer": "Извините за неудобства — разберёмся. Опишите, что случилось, оператору по телефону, "
                      "и мы решим вопрос:\n\n" + _contacts_text(shop),
        },
    ]


def _match_intent(question: str, intents) -> Optional[dict]:
    """
    Подбираем тему вопроса.

    Считаем не количество совпадений, а их длину: длинное слово точнее
    короткого. Плюс у темы есть вес — жалоба важнее доставки, иначе
    «пожаловаться, привезли грязную воду» уходило в ответ про сроки,
    потому что там нашлось «привез».
    """
    normalized = _normalize(question)
    if not normalized:
        return None

    best, best_score = None, 0.0
    for intent in intents:
        score = 0
        for group in intent["keywords"]:
            matched = [word for word in group if word in normalized]
            if matched:
                score += max(len(word) for word in matched)

        weighted = score * intent.get("priority", 1)
        if weighted > best_score:
            best, best_score = intent, weighted

    return best if best_score > 0 else None


# Разметка шаблона базы знаний.
#
# PLACEHOLDER стоит там, где факт знает только владелец: цену выезда
# за город, радиус доставки, условия аренды кулера. Блок с такой меткой
# помощник обходит стороной — клиент не должен увидеть «доплата ___ ₽».
# COMMENT_PREFIX помечает подсказки для того, кто заполняет шаблон:
# в ответ они не попадают.
PLACEHOLDER = "___"
COMMENT_PREFIX = "#"


def block_body(block: str) -> List[str]:
    """Строки блока без подсказок — то, что реально может увидеть клиент."""
    return [line for line in block.split("\n") if not line.lstrip().startswith(COMMENT_PREFIX)]


def is_block_unfilled(block: str) -> bool:
    """Блок не готов к показу, пока в нём осталась метка ___."""
    return PLACEHOLDER in "\n".join(block_body(block))


def knowledge_stats(raw: str) -> Dict[str, int]:
    """
    Сколько блоков заполнено, а сколько ждёт ваших фактов.

    Блоки из одних подсказок (шапка шаблона) не считаем: это пояснение
    для того, кто заполняет, а не тема для ответа.
    """
    blocks = [
        b.strip() for b in re.split(r"\n\s*\n", raw or "")
        if b.strip() and "".join(block_body(b)).strip()
    ]
    unfilled = [b for b in blocks if is_block_unfilled(b)]
    return {"total": len(blocks), "unfilled": len(unfilled), "ready": len(blocks) - len(unfilled)}


# Насколько уверенным должно быть совпадение с текстом из админки,
# чтобы он вытеснил встроенный ответ. Одного слова мало: иначе блок
# со словом «доставка» в теме перехватывал бы все вопросы о сроках.
STRONG_MATCH = 6
WEAK_MATCH = 3


def _search_knowledge(question: str, shop: Dict[str, str]) -> tuple:
    """
    Ищет ответ в тексте, который администратор написал в админке.

    Текст разбит на блоки пустой строкой, первая строка блока — тема.
    Совпадение считаем по словам вопроса длиннее трёх букв: короткие
    («как», «что», «мне») есть почти везде и только мешают.

    Возвращает пару «ответ, оценка совпадения».
    """
    raw = shop.get("assistant_knowledge", "")
    if not raw.strip():
        return None, 0

    words = [w for w in _normalize(question).split() if len(w) > 3]
    if not words:
        return None, 0

    best, best_score = None, 0
    for block in re.split(r"\n\s*\n", raw):
        block = block.strip()
        if not block or is_block_unfilled(block):
            continue

        # Строки-подсказки нужны тому, кто заполняет шаблон, а не клиенту:
        # из ответа их убираем и в поиске не учитываем, иначе слово
        # из подсказки перетянуло бы вопрос не на тот блок.
        lines = [line for line in block_body(block) if line.strip()]
        if not lines:
            continue

        normalized_block = _normalize("\n".join(lines))
        # тема блока весомее его содержимого: она и есть заголовок вопроса
        topic = _normalize(lines[0]) if len(lines) > 1 else ""

        score = 0
        for word in words:
            stem = word[:5]
            if topic and stem in topic:
                score += 4
            elif stem in normalized_block:
                score += 2

        if score > best_score:
            best, best_score = lines, score

    if not best or best_score < WEAK_MATCH:
        return None, 0

    # заголовок в ответе не нужен — он служит для поиска, а не клиенту
    answer = "\n".join(best[1:]).strip() if len(best) > 1 else "\n".join(best)
    return answer, best_score


def _fallback(shop: Dict[str, str]) -> str:
    return (
        "Не уверен, что понял вопрос. Могу рассказать про цены, доставку, оплату, тару "
        "и качество воды — спросите об этом, или свяжитесь с оператором:\n\n"
        + _contacts_text(shop)
    )


def _knowledge_answer(question: str, shop: Dict[str, str], products: List[Product]) -> str:
    """
    Порядок такой:

    1. Уверенное совпадение с текстом из админки — администратор описал
       этот случай сам, и его слова точнее общего ответа.
    2. Готовые темы: там живые данные — цены, контакты, условия.
    3. Слабое совпадение с текстом из админки.
    4. Признаёмся, что не поняли вопрос.
    """
    from_admin, score = _search_knowledge(question, shop)

    if from_admin and score >= STRONG_MATCH:
        return from_admin

    intent = _match_intent(question, _intents(shop, products))
    if intent:
        return intent["answer"]

    if from_admin:
        return from_admin

    return _fallback(shop)


# ==================== ЯЗЫКОВАЯ МОДЕЛЬ ====================

def _system_prompt(shop: Dict[str, str], products: List[Product]) -> str:
    return (
        f"Ты — оператор службы доставки питьевой воды «{shop.get('company_name', 'Грин Ворлд')}». "
        "Отвечай на русском, коротко и по-человечески, максимум 4 предложения. "
        "Опирайся только на приведённые ниже данные. Если данных для ответа нет — так и скажи "
        "и предложи позвонить. Не выдумывай цены, сроки и условия.\n\n"
        f"ТОВАРЫ И ЦЕНЫ:\n{_price_list(products)}\n\n"
        f"ДОСТАВКА: {_delivery_text(shop)}\n\n"
        f"КОНТАКТЫ:\n{_contacts_text(shop)}\n\n"
        f"АДРЕС: {shop.get('address') or 'не указан'}\n\n"
        f"О КОМПАНИИ:\n{shop.get('about_text', '').strip()}\n\n"
        "ТАРА: залога нет. Клиент либо привозит свою бутыль, либо покупает бутыль у нас один раз, "
        "и она остаётся ему. Обратно тару не выкупаем и денег за неё не возвращаем — не обещай "
        "возврата залога. Про приём чужих бутылей ничего не обещай.\n"
        "КАЧЕСТВО: воду очищаем сами, многоступенчатая фильтрация — убирает хлор, тяжёлые "
        "металлы, механические примеси и запах. Можно пить без кипячения. Скважины у нас нет, "
        "вода не артезианская — не говори обратного.\n"
        "ОБОРУДОВАНИЕ: кулеры и помпы в аренду, санитарная обработка раз в 6 месяцев.\n"
        "ЗАКАЗ: кнопка «Заказать воду» на главной, минимум 2 бутыли по 19 л или 1 упаковка мелкой тары.\n"
        "ОПЛАТА: наличными или картой курьеру, онлайн при оформлении, организациям — счёт.\n\n"
        f"ДОПОЛНИТЕЛЬНО ОТ КОМПАНИИ:\n{shop.get('assistant_knowledge', '').strip()}"
    )


# Настройки по умолчанию для каждого поставщика модели. Задавать в .env
# нужно только ключ и название поставщика — остальное подставится само.
PROVIDERS = {
    "gigachat": {
        "url": "https://gigachat.devices.sberbank.ru/api/v1/chat/completions",
        "auth_url": "https://ngw.devices.sberbank.ru:9443/api/v2/oauth",
        "model": "GigaChat-2",
    },
    "anthropic": {
        "url": "https://api.anthropic.com/v1/messages",
        "model": "claude-haiku-4-5-20251001",
    },
    # Общий формат OpenAI. Под него работают Ollama, Groq, OpenRouter
    # и почти всё остальное, поэтому отдельный переходник им не нужен.
    "openai": {
        "url": "",
        "model": "",
    },
}

# Последняя ошибка обращения к модели — её показывает раздел проверки
# в админке, чтобы не искать причину в журнале сервера.
_last_model_error: str = ""

# Токен GigaChat живёт около 30 минут. Просить новый на каждый вопрос
# клиента — лишний запрос и лишняя задержка, поэтому держим его тут.
_gigachat_token: Dict[str, object] = {"value": "", "expires_at": 0.0}


def _provider() -> str:
    """Какой поставщик модели выбран. Пусто — модель не подключена."""
    name = settings.assistant_provider
    if name in PROVIDERS:
        return name
    # Раньше поставщик не указывался вовсе, был только ключ Anthropic.
    # Чтобы такие установки не сломались, считаем их anthropic.
    return "anthropic" if settings.assistant_api_key else ""


def _provider_setting(provider: str, key: str, override: str) -> str:
    return (override or "").strip() or str(PROVIDERS.get(provider, {}).get(key, ""))


def _ssl_context():
    """
    Контекст проверки сертификата, если задан ASSISTANT_CA_BUNDLE.

    Сбер выдаёт сертификаты своего удостоверяющего центра (НУЦ Минцифры),
    а его нет в стандартном наборе доверенных — без отдельного файла
    соединение обрывается на проверке подлинности. Тот же путь пригодится
    и для своего сервера с самоподписанным сертификатом.
    """
    bundle = (settings.assistant_ca_bundle or "").strip()
    if not bundle:
        return None
    try:
        return ssl.create_default_context(cafile=bundle)
    except (OSError, ssl.SSLError) as error:
        print(f"Помощник: не читается сертификат {bundle} ({error})")
        return None


def _cert_hint() -> str:
    """Подсказка про сертификат — своя для каждого поставщика."""
    if _provider() == "gigachat":
        return ("Для GigaChat нужен корневой сертификат НУЦ Минцифры — "
                "путь к нему задаётся в ASSISTANT_CA_BUNDLE.")
    return "Путь к нужному корневому сертификату задаётся в ASSISTANT_CA_BUNDLE."


def _post_json(url: str, payload: bytes, headers: Dict[str, str], context, timeout: int = 25) -> Optional[dict]:
    """Запрос к внешнему сервису. Любая беда — None и запись в журнал."""
    global _last_model_error

    request = urllib.request.Request(url, data=payload, headers=headers, method="POST")
    try:
        with urllib.request.urlopen(request, timeout=timeout, context=context) as response:
            return json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as error:
        body = ""
        try:
            body = error.read().decode("utf-8", "replace")[:300]
        except OSError:
            pass
        _last_model_error = f"{url} ответил {error.code}: {body}"
    except (urllib.error.URLError, TimeoutError, ValueError, OSError) as error:
        # urllib заворачивает ошибку сертификата в URLError, поэтому
        # отдельным except её не поймать — узнаём по тексту и подсказываем,
        # чего не хватает: без этой подсказки причина совершенно неочевидна.
        reason = getattr(error, "reason", error)
        if isinstance(reason, ssl.SSLError) or "CERTIFICATE_VERIFY_FAILED" in str(error):
            _last_model_error = (
                f"Сервер {url} не прошёл проверку подлинности ({reason}). "
                f"{_cert_hint()}"
            )
        else:
            _last_model_error = f"Не удалось обратиться к {url}: {error}"

    print(f"Помощник: {_last_model_error}")
    return None


def _gigachat_access_token() -> Optional[str]:
    """Токен доступа GigaChat: берём сохранённый, пока он не истёк."""
    global _last_model_error

    now = time.time()
    # Обновляем за минуту до конца: иначе токен может протухнуть
    # ровно между проверкой и ответом сервера.
    if _gigachat_token["value"] and now < float(_gigachat_token["expires_at"]) - 60:
        return str(_gigachat_token["value"])

    key = settings.assistant_api_key.strip()
    if not key:
        return None

    # В личном кабинете Сбера выдают готовый ключ авторизации — он уже
    # закодирован. Но если вписали пару «идентификатор:секрет», закодируем
    # сами, чтобы не заставлять делать это вручную.
    if ":" in key:
        key = base64.b64encode(key.encode("utf-8")).decode("ascii")

    auth_url = _provider_setting("gigachat", "auth_url", settings.assistant_auth_url)
    data = urllib.parse.urlencode({"scope": settings.assistant_scope or "GIGACHAT_API_PERS"}).encode("utf-8")

    payload = _post_json(
        auth_url,
        data,
        {
            "Content-Type": "application/x-www-form-urlencoded",
            "Accept": "application/json",
            "RqUID": str(uuid.uuid4()),
            "Authorization": f"Basic {key}",
        },
        _ssl_context(),
        timeout=15,
    )
    if not payload:
        return None

    token = payload.get("access_token")
    if not token:
        _last_model_error = f"В ответе на запрос токена нет access_token: {str(payload)[:200]}"
        print(f"Помощник: {_last_model_error}")
        return None

    # expires_at приходит в миллисекундах. Если поля нет — считаем,
    # что токен живёт 25 минут: это меньше обещанных 30, с запасом.
    expires_at = payload.get("expires_at")
    _gigachat_token["value"] = token
    _gigachat_token["expires_at"] = float(expires_at) / 1000 if expires_at else now + 25 * 60
    return str(token)


def _chat_messages(question: str, history: List[Dict[str, str]]) -> List[Dict[str, str]]:
    messages = []
    for item in (history or [])[-MAX_HISTORY:]:
        role = item.get("role")
        content = (item.get("content") or "").strip()
        if role in ("user", "assistant") and content:
            messages.append({"role": role, "content": content[:MAX_MESSAGE_LENGTH]})
    messages.append({"role": "user", "content": question})
    return messages


def _ask_gigachat(question, history, system_prompt) -> Optional[str]:
    token = _gigachat_access_token()
    if not token:
        return None

    url = _provider_setting("gigachat", "url", settings.assistant_api_url)
    body = json.dumps({
        "model": _provider_setting("gigachat", "model", settings.assistant_model),
        "messages": [{"role": "system", "content": system_prompt}] + _chat_messages(question, history),
        "temperature": 0.3,
        "max_tokens": 500,
    }, ensure_ascii=False).encode("utf-8")

    data = _post_json(
        url,
        body,
        {"Content-Type": "application/json", "Accept": "application/json", "Authorization": f"Bearer {token}"},
        _ssl_context(),
    )
    return _openai_style_text(data)


def _ask_openai(question, history, system_prompt) -> Optional[str]:
    """Общий формат OpenAI: подходит и для Ollama, и для Groq, и для прочих."""
    global _last_model_error

    url = _provider_setting("openai", "url", settings.assistant_api_url)
    if not url:
        _last_model_error = "Не указан ASSISTANT_API_URL — некуда обращаться"
        return None

    headers = {"Content-Type": "application/json"}
    if settings.assistant_api_key:
        scheme = (settings.assistant_auth_scheme or "Bearer").strip()
        headers["Authorization"] = f"{scheme} {settings.assistant_api_key}"

    body = json.dumps({
        "model": _provider_setting("openai", "model", settings.assistant_model),
        "messages": [{"role": "system", "content": system_prompt}] + _chat_messages(question, history),
        "temperature": 0.3,
        "max_tokens": 500,
        "stream": False,
    }, ensure_ascii=False).encode("utf-8")

    return _openai_style_text(_post_json(url, body, headers, _ssl_context()))


def _openai_style_text(data: Optional[dict]) -> Optional[str]:
    global _last_model_error

    if not data:
        return None
    try:
        text = (data["choices"][0]["message"]["content"] or "").strip()
    except (KeyError, IndexError, TypeError):
        _last_model_error = f"Непонятный ответ модели: {str(data)[:200]}"
        print(f"Помощник: {_last_model_error}")
        return None
    return text or None


def _ask_anthropic(question, history, system_prompt) -> Optional[str]:
    global _last_model_error

    url = _provider_setting("anthropic", "url", settings.assistant_api_url)
    body = json.dumps({
        "model": _provider_setting("anthropic", "model", settings.assistant_model),
        "max_tokens": 500,
        "system": system_prompt,
        "messages": _chat_messages(question, history),
    }, ensure_ascii=False).encode("utf-8")

    data = _post_json(
        url,
        body,
        {"content-type": "application/json", "x-api-key": settings.assistant_api_key,
         "anthropic-version": "2023-06-01"},
        None,
    )
    if not data:
        return None

    try:
        blocks = data.get("content") or []
        text = "".join(b.get("text", "") for b in blocks if b.get("type") == "text").strip()
    except (AttributeError, TypeError):
        _last_model_error = f"Непонятный ответ модели: {str(data)[:200]}"
        return None
    return text or None


def _ask_model(question: str, history: List[Dict[str, str]], shop: Dict[str, str], products: List[Product]) -> Optional[str]:
    """
    Обращение к языковой модели. Возвращает None, если модель не настроена
    или запрос не удался — тогда вызывающий код ответит из базы знаний.
    Клиент сбоя не замечает: он в любом случае получает ответ.
    """
    provider = _provider()
    if not provider or not settings.assistant_api_key:
        return None

    system_prompt = _system_prompt(shop, products)
    if provider == "gigachat":
        return _ask_gigachat(question, history, system_prompt)
    if provider == "openai":
        return _ask_openai(question, history, system_prompt)
    return _ask_anthropic(question, history, system_prompt)


# ==================== ЭНДПОИНТЫ ====================

@router.post("/chat")
def chat(data: ChatIn, request: Request, db: Session = Depends(get_db)):
    """Ответ помощника на вопрос посетителя."""
    _check_rate_limit(request)

    question = (data.message or "").strip()
    if not question:
        raise HTTPException(status_code=400, detail="Пустой вопрос")
    question = question[:MAX_MESSAGE_LENGTH]

    shop = _shop(db)
    products = _products(db)

    answer = _ask_model(question, data.history or [], shop, products)
    source = "model"

    if not answer:
        answer = _knowledge_answer(question, shop, products)
        source = "knowledge"

    return {"answer": answer, "source": source}


@router.get("/status")
def status(_: User = Depends(get_current_admin)):
    """
    Проверка подключения модели — для админки.

    Делает настоящий запрос к модели и показывает, что вернулось.
    Так причину сбоя видно сразу, без чтения журнала сервера.
    """
    provider = _provider()
    bundle = (settings.assistant_ca_bundle or "").strip()

    info = {
        "provider": provider or "не подключена",
        "model": _provider_setting(provider, "model", settings.assistant_model) if provider else "",
        "key_set": bool(settings.assistant_api_key),
        "auth_scheme": settings.assistant_auth_scheme if provider == "openai" else "",
        "scope": settings.assistant_scope if provider == "gigachat" else "",
        "ca_bundle": bundle,
        "ca_bundle_found": bool(bundle) and Path(bundle).is_file(),
        "working": False,
        "answer": "",
        "error": "",
    }

    if not provider or not settings.assistant_api_key:
        info["error"] = "Ключ не задан — помощник отвечает из базы знаний сайта"
        return info

    global _last_model_error
    _last_model_error = ""
    answer = _ask_model("Ответь одним словом: работает", [], {}, [])

    info["working"] = bool(answer)
    info["answer"] = (answer or "")[:200]
    info["error"] = _last_model_error
    return info


@router.get("/suggestions")
def suggestions():
    """Подсказки, которые показываются в пустом чате."""
    return {
        "suggestions": [
            "Сколько стоит вода?",
            "Как быстро привезёте?",
            "Как оформить заказ?",
            "Нужен ли залог за бутыли?",
            "Даёте кулер в аренду?",
        ]
    }
