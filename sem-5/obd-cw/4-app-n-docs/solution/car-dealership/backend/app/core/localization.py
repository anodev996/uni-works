from decimal import Decimal, InvalidOperation
from typing import Any

PAYMENT_STATUS_LABELS: dict[str, str] = {
    "PAID": "Оплачено",
    "PENDING": "Ожидает оплаты",
    "CANCELLED": "Отменено",
    "REFUNDED": "Возврат средств",
    "FAILED": "Ошибка оплаты",
}

PAYMENT_TYPE_LABELS: dict[str, str] = {
    "BANK_TRANSFER": "Безналичный расчет",
    "CASH": "Наличный расчет",
    "CREDIT": "Автокредит",
    "AUTO_CREDIT": "Автокредит",
    "CARD": "Банковская карта",
}

TEST_DRIVE_STATUS_LABELS: dict[str, str] = {
    "PENDING": "Ожидает подтверждения",
    "CONFIRMED": "Подтвержден",
    "CANCELLED": "Отменен",
    "COMPLETED": "Завершен",
}

SERVICE_ORDER_STATUS_LABELS: dict[str, str] = {
    "PENDING": "Ожидает",
    "IN_PROGRESS": "В работе",
    "READY": "Готов к выдаче",
    "COMPLETED": "Завершен",
    "CANCELLED": "Отменен",
}


def _translate_code(value: str | None, mapping: dict[str, str], default: str) -> str:
    if not value:
        return default
    cleaned = value.strip()
    return mapping.get(cleaned.upper(), cleaned)


def translate_payment_status(status: str | None) -> str:
    return _translate_code(status, PAYMENT_STATUS_LABELS, "Не указан")


def translate_payment_type(payment_type: str | None) -> str:
    return _translate_code(payment_type, PAYMENT_TYPE_LABELS, "Не указан")


def format_rub(amount: Any) -> str:
    try:
        dec = Decimal(str(amount))
    except (InvalidOperation, ValueError, TypeError):
        return f"{amount} руб."
    return f"{dec:,.2f}".replace(",", " ").replace(".", ",") + " руб."


def format_user_fio(user: Any) -> str:
    if not user:
        return "Не указан"
    parts = [
        getattr(user, "last_name", None),
        getattr(user, "first_name", None),
        getattr(user, "patronymic", None),
    ]
    fio = " ".join(part.strip() for part in parts if part and str(part).strip())
    return fio or "Не указан"


def format_car_name(car: Any) -> str:
    if not car:
        return "Не указан"
    model_ref = getattr(car, "model_ref", None)
    brand = getattr(model_ref, "brand", "") if model_ref else ""
    model = getattr(model_ref, "model", "") if model_ref else ""
    year = getattr(car, "year", "")
    title = " ".join(part for part in (brand, model) if part).strip() or "Автомобиль"
    return f"{title}, {year} г.в." if year else title
