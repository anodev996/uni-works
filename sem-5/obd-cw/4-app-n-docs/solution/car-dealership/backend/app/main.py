import re
import logging
from pathlib import Path
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy.exc import DataError, IntegrityError
from starlette.exceptions import HTTPException as StarletteHTTPException
from app.api import auth, bookings, cars, dictionaries, sales, service
from app.core.config import settings

logger = logging.getLogger(__name__)

BASE_DIR = Path(__file__).resolve().parent.parent
STATIC_DIR = BASE_DIR / "static"
STATIC_DIR.mkdir(parents=True, exist_ok=True)

FIELD_LABELS: dict[str, str] = {
    "email": "Электронная почта",
    "username": "Электронная почта",
    "phone": "Телефон",
    "password": "Пароль",
    "first_name": "Имя",
    "last_name": "Фамилия",
    "patronymic": "Отчество",
    "role": "Роль",
    "position_id": "Должность",
    "vin": "VIN-номер",
    "car_vin": "VIN автомобиля",
    "year": "Год выпуска",
    "mileage": "Пробег",
    "price": "Цена",
    "amount": "Сумма",
    "total_amount": "Итоговая сумма",
    "payment_type": "Способ оплаты",
    "booking_date": "Дата тест-драйва",
    "booking_time": "Время тест-драйва",
    "entry_date": "Дата приема",
    "planned_issue_date": "Плановая дата выдачи",
    "comment": "Комментарий",
    "quantity": "Количество",
    "car_id": "Автомобиль",
    "client_id": "Клиент",
    "model_id": "Марка и модель",
    "body_type_id": "Тип кузова",
    "drive_type_id": "Тип привода",
    "transmission_type_id": "Тип КПП",
    "color_id": "Цвет",
    "country_id": "Страна производства",
    "status_id": "Статус автомобиля",
    "service_type_id": "Тип услуги",
    "details": "Перечень услуг",
    "image_url": "URL изображения",
    "brand": "Марка",
    "min_price": "Минимальная цена",
    "max_price": "Максимальная цена",
    "name": "Наименование",
    "model": "Модель",
    "hex_code": "HEX-код цвета",
    "base_price": "Базовая стоимость",
}

HTTP_DETAIL_TRANSLATIONS: dict[str, str] = {
    "Not authenticated": "Требуется авторизация",
    "Not Found": "Запрашиваемый ресурс не найден",
    "Method Not Allowed": "Метод запроса не поддерживается",
    "Forbidden": "Доступ запрещен",
    "Unauthorized": "Требуется авторизация",
    "Bad Request": "Некорректный запрос",
    "Internal Server Error": "Внутренняя ошибка сервера",
}


def _translate_validation_error(err: dict) -> str:
    loc = err.get("loc", ())
    raw_field = next(
        (
            str(part)
            for part in reversed(loc)
            if isinstance(part, str) and part not in ("body", "query", "path")
        ),
        None,
    )
    field_label = FIELD_LABELS.get(raw_field, raw_field)
    err_type = err.get("type", "")
    ctx = err.get("ctx") or {}
    raw_msg = str(err.get("msg", ""))

    if err_type == "missing":
        reason = "обязательное поле не заполнено"
    elif "email" in raw_msg.lower() or (
        raw_field == "email" and err_type == "value_error"
    ):
        reason = "некорректный адрес электронной почты"
    elif err_type in ("int_parsing", "int_type"):
        reason = "ожидается целое число"
    elif err_type in ("float_parsing", "float_type", "decimal_parsing"):
        reason = "ожидается число"
    elif err_type == "string_type":
        reason = "ожидается текстовое значение"
    elif err_type in ("date_parsing", "date_from_datetime_parsing", "date_type"):
        reason = "некорректный формат даты (ожидается ГГГГ-ММ-ДД)"
    elif err_type in ("time_parsing", "time_type"):
        reason = "некорректный формат времени (ожидается ЧЧ:ММ)"
    elif err_type == "enum":
        reason = "указано недопустимое значение"
    elif err_type in ("greater_than", "greater_than_equal"):
        bound = ctx.get("ge", ctx.get("gt", ""))
        reason = f"значение должно быть не меньше {bound}".strip()
    elif err_type in ("less_than", "less_than_equal"):
        bound = ctx.get("le", ctx.get("lt", ""))
        reason = f"значение должно быть не больше {bound}".strip()
    elif err_type == "string_too_short":
        min_len = ctx.get("min_length", "")
        reason = (
            "поле не может быть пустым"
            if min_len == 1
            else f"минимальная длина — {min_len} симв."
        )
    elif err_type == "string_pattern_mismatch":
        reason = (
            "некорректный HEX-код цвета (ожидается формат #RRGGBB)"
            if raw_field == "hex_code"
            else "значение не соответствует ожидаемому формату"
        )
    elif err_type == "decimal_max_places":
        reason = f"укажите не более {ctx.get('decimal_places', 2)} знаков после запятой"
    elif err_type == "decimal_max_digits":
        reason = f"допускается не более {ctx.get('max_digits', '')} цифр в числе"
    elif err_type == "value_error":
        cleaned = raw_msg.removeprefix("Value error, ").strip()
        reason = (
            cleaned if re.search(r"[А-Яа-яЁё]", cleaned) else "некорректное значение"
        )
    elif err_type == "string_too_long":
        reason = f"максимальная длина — {ctx.get('max_length', '')} симв."
    elif err_type == "list_type":
        reason = "ожидается список"
    elif err_type == "json_invalid":
        reason = "некорректный формат JSON"
    else:
        reason = "некорректное значение"

    return f"{field_label}: {reason}" if field_label else reason


app = FastAPI(title=settings.PROJECT_NAME)


@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request: Request, exc: StarletteHTTPException):
    detail = exc.detail
    if isinstance(detail, str):
        detail = HTTP_DETAIL_TRANSLATIONS.get(detail, detail)
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": detail},
        headers=exc.headers,
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    localized_errors = [
        {
            "loc": list(err.get("loc", ())),
            "msg": _translate_validation_error(err),
            "type": err.get("type", "validation_error"),
        }
        for err in exc.errors()
    ]
    return JSONResponse(status_code=422, content={"detail": localized_errors})


@app.exception_handler(IntegrityError)
async def integrity_error_handler(request: Request, exc: IntegrityError):
    raw = str(getattr(exc, "orig", exc)).lower()
    if "positions_name_key" in raw or ("positions" in raw and "unique" in raw):
        return JSONResponse(
            status_code=409,
            content={"detail": "Должность с таким наименованием уже существует"},
        )
    if "cars_vin_key" in raw or ("vin" in raw and "unique" in raw):
        return JSONResponse(
            status_code=409,
            content={"detail": "Автомобиль с таким VIN-номером уже существует"},
        )
    if "sales_contracts_car_id_key" in raw or (
        "sales_contracts" in raw and "car_id" in raw
    ):
        return JSONResponse(
            status_code=409,
            content={
                "detail": "Договор купли-продажи для этого автомобиля уже оформлен"
            },
        )
    if "users_email_key" in raw or ("email" in raw and "unique" in raw):
        return JSONResponse(
            status_code=409,
            content={"detail": "Пользователь с таким email уже зарегистрирован"},
        )
    if "foreign key" in raw:
        return JSONResponse(
            status_code=400,
            content={
                "detail": "Указана несуществующая связанная запись в справочнике или базе данных"
            },
        )
    if "unique" in raw or "duplicate key" in raw:
        return JSONResponse(
            status_code=409,
            content={"detail": "Запись с такими данными уже существует"},
        )
    logger.exception("Ошибка целостности БД: %s", exc)
    return JSONResponse(
        status_code=400,
        content={"detail": "Ошибка целостности данных при сохранении"},
    )


@app.exception_handler(DataError)
async def data_error_handler(request: Request, exc: DataError):
    raw = str(getattr(exc, "orig", exc)).lower()
    if "too long" in raw or "right truncation" in raw:
        return JSONResponse(
            status_code=400,
            content={
                "detail": "Превышена допустимая длина текстового поля (например, VIN должен содержать не более 17 символов)"
            },
        )
    logger.exception("Ошибка формата данных БД: %s", exc)
    return JSONResponse(
        status_code=400,
        content={"detail": "Некорректный формат данных при сохранении"},
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    logger.exception("Необработанная ошибка сервера: %s", exc)
    return JSONResponse(
        status_code=500,
        content={"detail": "Внутренняя ошибка сервера. Попробуйте позже."},
    )


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")

app.include_router(auth.router, prefix="/api")
app.include_router(cars.router, prefix="/api")
app.include_router(bookings.router, prefix="/api")
app.include_router(sales.router, prefix="/api")
app.include_router(service.router, prefix="/api")
app.include_router(dictionaries.router, prefix="/api")
