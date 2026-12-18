import os
from io import BytesIO
from pathlib import Path
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.pdfmetrics import stringWidth
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas
from app.core.localization import (
    format_car_name,
    format_rub,
    format_user_fio,
    translate_payment_status,
    translate_payment_type,
)
from app.models.models import BookingPayment, SalesContract

FONT_REGULAR_NAME = "AppCyrillic"
FONT_BOLD_NAME = "AppCyrillic-Bold"
_fonts_registered = False

BASE_DIR = Path(__file__).resolve().parent.parent.parent
PROJECT_FONTS_DIR = BASE_DIR / "app" / "assets" / "fonts"


def _font_candidates() -> list[tuple[Path, Path | None]]:
    windir = Path(os.environ.get("WINDIR", r"C:\Windows")) / "Fonts"
    return [
        (
            PROJECT_FONTS_DIR / "DejaVuSans.ttf",
            PROJECT_FONTS_DIR / "DejaVuSans-Bold.ttf",
        ),
        (
            PROJECT_FONTS_DIR / "NotoSans-Regular.ttf",
            PROJECT_FONTS_DIR / "NotoSans-Bold.ttf",
        ),
        (windir / "arial.ttf", windir / "arialbd.ttf"),
        (windir / "segoeui.ttf", windir / "segoeuib.ttf"),
        (windir / "calibri.ttf", windir / "calibrib.ttf"),
        (
            Path("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"),
            Path("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"),
        ),
        (
            Path("/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf"),
            Path("/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"),
        ),
        (
            Path("/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf"),
            Path("/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf"),
        ),
        (
            Path("/System/Library/Fonts/Supplemental/Arial.ttf"),
            Path("/System/Library/Fonts/Supplemental/Arial Bold.ttf"),
        ),
        (
            Path("/Library/Fonts/Arial.ttf"),
            Path("/Library/Fonts/Arial Bold.ttf"),
        ),
    ]


def _ensure_cyrillic_fonts() -> None:
    global _fonts_registered
    if _fonts_registered:
        return

    for regular_path, bold_path in _font_candidates():
        if regular_path.is_file():
            pdfmetrics.registerFont(TTFont(FONT_REGULAR_NAME, str(regular_path)))
            if bold_path and bold_path.is_file():
                pdfmetrics.registerFont(TTFont(FONT_BOLD_NAME, str(bold_path)))
            else:
                pdfmetrics.registerFont(TTFont(FONT_BOLD_NAME, str(regular_path)))
            _fonts_registered = True
            return

    raise RuntimeError(
        "Не найден TTF-шрифт с поддержкой кириллицы для формирования PDF. "
        "Поместите DejaVuSans.ttf (и DejaVuSans-Bold.ttf) в папку app/assets/fonts/."
    )


def _format_datetime(dt) -> str:
    if not dt:
        return "—"
    return dt.strftime("%d.%m.%Y %H:%M")


def _draw_wrapped(
    p: canvas.Canvas,
    text: str,
    x: float,
    y: float,
    max_width: float,
    font_name: str,
    font_size: int,
    leading: float = 19,
    bottom_margin: float = 60,
    page_height: float = A4[1],
) -> float:
    words = text.split(" ")
    lines: list[str] = []
    current = ""
    for word in words:
        candidate = word if not current else f"{current} {word}"
        if stringWidth(candidate, font_name, font_size) <= max_width or not current:
            current = candidate
        else:
            lines.append(current)
            current = word
    if current:
        lines.append(current)

    for line in lines:
        if y < bottom_margin:
            p.showPage()
            y = page_height - 70
        p.setFont(font_name, font_size)
        p.drawString(x, y, line)
        y -= leading
    return y


def _format_contacts(user) -> str:
    if not user:
        return "Не указаны"
    parts = [getattr(user, "phone", None), getattr(user, "email", None)]
    cleaned = [p.strip() for p in parts if p and str(p).strip()]
    return ", ".join(cleaned) or "Не указаны"


def generate_contract_pdf(contract: SalesContract) -> bytes:
    _ensure_cyrillic_fonts()
    buffer = BytesIO()
    width, height = A4
    p = canvas.Canvas(buffer, pagesize=A4)
    p.setTitle(f"Договор купли-продажи №{contract.id}")

    x = 56
    max_width = width - x * 2
    y = height - 68

    p.setFont(FONT_BOLD_NAME, 16)
    p.drawString(x, y, f"Договор купли-продажи №{contract.id}")
    y -= 14
    p.setStrokeColorRGB(0.75, 0.78, 0.84)
    p.line(x, y, width - x, y)
    y -= 28

    y = _draw_wrapped(
        p,
        f"Дата оформления: {_format_datetime(contract.contract_timestamp)}",
        x,
        y,
        max_width,
        FONT_REGULAR_NAME,
        11,
        leading=22,
    )

    car = contract.car
    client = contract.client
    manager = contract.manager

    p.setFont(FONT_BOLD_NAME, 12)
    p.drawString(x, y - 4, "Сведения об автомобиле")
    y -= 24

    if car:
        mileage_str = f"{int(car.mileage):,}".replace(",", " ")
        car_lines = [
            f"Автомобиль: {format_car_name(car)}",
            f"VIN-номер: {car.vin}",
            f"Тип кузова: {car.body_type.name if car.body_type else 'Не указан'}",
            f"Привод: {car.drive_type.name if car.drive_type else 'Не указан'}",
            f"Коробка передач: {car.transmission_type.name if car.transmission_type else 'Не указана'}",
            f"Цвет: {car.color.name if car.color else 'Не указан'}",
            f"Страна производства: {car.country.name if car.country else 'Не указана'}",
            f"Пробег: {mileage_str} км",
        ]
    else:
        car_lines = ["Автомобиль: Не указан"]

    for line in car_lines:
        y = _draw_wrapped(p, line, x, y, max_width, FONT_REGULAR_NAME, 11, leading=19)

    y -= 10
    p.setFont(FONT_BOLD_NAME, 12)
    p.drawString(x, y, "Стороны договора")
    y -= 20

    manager_label = format_user_fio(manager)
    position_name = manager.position.name if manager and manager.position else None
    if position_name:
        manager_label = f"{manager_label} ({position_name})"

    party_lines = [
        f"Покупатель: {format_user_fio(client)}",
        f"Контакты покупателя: {_format_contacts(client)}",
        f"Менеджер (продавец): {manager_label}",
    ]
    for line in party_lines:
        y = _draw_wrapped(p, line, x, y, max_width, FONT_REGULAR_NAME, 11, leading=19)

    y -= 10
    p.setFont(FONT_BOLD_NAME, 12)
    p.drawString(x, y, "Условия оплаты")
    y -= 20

    y = _draw_wrapped(
        p,
        f"Способ оплаты: {translate_payment_type(contract.payment_type)}",
        x,
        y,
        max_width,
        FONT_REGULAR_NAME,
        11,
        leading=20,
    )
    y = _draw_wrapped(
        p,
        f"Итоговая сумма: {format_rub(contract.total_amount)}",
        x,
        y,
        max_width,
        FONT_BOLD_NAME,
        12,
        leading=24,
    )

    y -= 36
    if y < 90:
        p.showPage()
        y = height - 80

    p.setFont(FONT_BOLD_NAME, 12)
    p.drawString(x, y, "Подписи сторон:")
    y -= 36

    p.setFont(FONT_REGULAR_NAME, 11)
    p.drawString(
        x,
        y,
        "Продавец: _____________________     Покупатель: _____________________",
    )

    p.showPage()
    p.save()
    buffer.seek(0)
    return buffer.getvalue()


def generate_receipt_pdf(payment: BookingPayment) -> bytes:
    _ensure_cyrillic_fonts()
    buffer = BytesIO()
    width, height = A4
    p = canvas.Canvas(buffer, pagesize=A4)
    p.setTitle(f"Чек оплаты бронирования №{payment.id}")

    x = 56
    max_width = width - x * 2
    y = height - 68

    p.setFont(FONT_BOLD_NAME, 16)
    p.drawString(x, y, f"Чек оплаты бронирования №{payment.id}")
    y -= 14
    p.setStrokeColorRGB(0.75, 0.78, 0.84)
    p.line(x, y, width - x, y)
    y -= 30

    car = payment.car
    client = payment.client

    lines = [
        f"Дата и время оплаты: {_format_datetime(payment.payment_timestamp)}",
        f"Автомобиль: {format_car_name(car)}",
    ]
    if car:
        lines.append(f"VIN-номер: {car.vin}")
        if car.color:
            lines.append(f"Цвет: {car.color.name}")

    lines.extend(
        [
            f"Клиент: {format_user_fio(client)}",
            f"Контакты клиента: {_format_contacts(client)}",
            f"Статус оплаты: {translate_payment_status(payment.status)}",
        ]
    )

    for line in lines:
        y = _draw_wrapped(p, line, x, y, max_width, FONT_REGULAR_NAME, 12, leading=23)

    y -= 6
    _draw_wrapped(
        p,
        f"Сумма оплаты: {format_rub(payment.amount)}",
        x,
        y,
        max_width,
        FONT_BOLD_NAME,
        13,
        leading=24,
    )

    p.showPage()
    p.save()
    buffer.seek(0)
    return buffer.getvalue()
