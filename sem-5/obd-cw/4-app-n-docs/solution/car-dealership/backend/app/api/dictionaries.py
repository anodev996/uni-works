from typing import List, Type
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import get_current_manager
from app.core.database import get_db
from app.models.models import (
    BodyType,
    CarModel,
    Color,
    Country,
    DriveType,
    Position,
    ServiceType,
    TransmissionType,
    User,
    CarStatus,
)
from app.schemas.schemas import (
    CarLookupItem,
    CarModelCreate,
    CarModelOut,
    ColorCreate,
    ColorOut,
    LookupItemCreate,
    ServiceTypeCreate,
    ServiceTypeOut,
)

router = APIRouter(prefix="/dictionaries", tags=["Справочники"])


async def _list_named(db: AsyncSession, model: Type):
    stmt = select(model).order_by(func.lower(model.name), model.id)
    result = await db.execute(stmt)
    return result.scalars().all()


async def _ensure_unique_name(
    db: AsyncSession,
    model: Type,
    name: str,
    duplicate_detail: str,
    exclude_id: int | None = None,
) -> None:
    stmt = select(model).where(func.lower(func.trim(model.name)) == func.lower(name))
    if exclude_id is not None:
        stmt = stmt.where(model.id != exclude_id)
    existing = await db.execute(stmt)
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail=duplicate_detail)


async def _create_named(
    db: AsyncSession, model: Type, name: str, duplicate_detail: str
):
    await _ensure_unique_name(db, model, name, duplicate_detail)
    item = model(name=name)
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return item


async def _update_named(
    db: AsyncSession,
    model: Type,
    item_id: int,
    name: str,
    not_found_detail: str,
    duplicate_detail: str,
):
    result = await db.execute(select(model).where(model.id == item_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail=not_found_detail)

    await _ensure_unique_name(db, model, name, duplicate_detail, exclude_id=item_id)
    item.name = name
    await db.commit()
    await db.refresh(item)
    return item


# --- Марки и модели ---


@router.get(
    "/models", response_model=List[CarModelOut], summary="Список марок и моделей"
)
async def list_car_models(db: AsyncSession = Depends(get_db)):
    stmt = select(CarModel).order_by(
        func.lower(CarModel.brand), func.lower(CarModel.model), CarModel.id
    )
    result = await db.execute(stmt)
    return result.scalars().all()


@router.post(
    "/models",
    response_model=CarModelOut,
    status_code=status.HTTP_201_CREATED,
    summary="Добавить марку и модель",
)
async def create_car_model(
    payload: CarModelCreate,
    db: AsyncSession = Depends(get_db),
    manager: User = Depends(get_current_manager),
):
    dup_stmt = select(CarModel).where(
        func.lower(func.trim(CarModel.brand)) == func.lower(payload.brand),
        func.lower(func.trim(CarModel.model)) == func.lower(payload.model),
    )
    if (await db.execute(dup_stmt)).scalar_one_or_none():
        raise HTTPException(
            status_code=409, detail="Такая пара марка и модель уже существует"
        )

    item = CarModel(brand=payload.brand, model=payload.model)
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return item


@router.put(
    "/models/{item_id}",
    response_model=CarModelOut,
    summary="Редактировать марку и модель",
)
async def update_car_model(
    item_id: int,
    payload: CarModelCreate,
    db: AsyncSession = Depends(get_db),
    manager: User = Depends(get_current_manager),
):
    result = await db.execute(select(CarModel).where(CarModel.id == item_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Марка и модель не найдены")

    dup_stmt = select(CarModel).where(
        CarModel.id != item_id,
        func.lower(func.trim(CarModel.brand)) == func.lower(payload.brand),
        func.lower(func.trim(CarModel.model)) == func.lower(payload.model),
    )
    if (await db.execute(dup_stmt)).scalar_one_or_none():
        raise HTTPException(
            status_code=409, detail="Такая пара марка и модель уже существует"
        )

    item.brand = payload.brand
    item.model = payload.model
    await db.commit()
    await db.refresh(item)
    return item


# --- Страны производства ---


@router.get(
    "/countries",
    response_model=List[CarLookupItem],
    summary="Список стран производства",
)
async def list_countries(db: AsyncSession = Depends(get_db)):
    return await _list_named(db, Country)


@router.post(
    "/countries",
    response_model=CarLookupItem,
    status_code=status.HTTP_201_CREATED,
    summary="Добавить страну производства",
)
async def create_country(
    payload: LookupItemCreate,
    db: AsyncSession = Depends(get_db),
    manager: User = Depends(get_current_manager),
):
    return await _create_named(
        db, Country, payload.name, "Страна с таким наименованием уже существует"
    )


@router.put(
    "/countries/{item_id}",
    response_model=CarLookupItem,
    summary="Редактировать страну производства",
)
async def update_country(
    item_id: int,
    payload: LookupItemCreate,
    db: AsyncSession = Depends(get_db),
    manager: User = Depends(get_current_manager),
):
    return await _update_named(
        db,
        Country,
        item_id,
        payload.name,
        "Страна производства не найдена",
        "Страна с таким наименованием уже существует",
    )


# --- Типы кузовов ---


@router.get(
    "/body-types", response_model=List[CarLookupItem], summary="Список типов кузовов"
)
async def list_body_types(db: AsyncSession = Depends(get_db)):
    return await _list_named(db, BodyType)


@router.post(
    "/body-types",
    response_model=CarLookupItem,
    status_code=status.HTTP_201_CREATED,
    summary="Добавить тип кузова",
)
async def create_body_type(
    payload: LookupItemCreate,
    db: AsyncSession = Depends(get_db),
    manager: User = Depends(get_current_manager),
):
    return await _create_named(
        db, BodyType, payload.name, "Тип кузова с таким наименованием уже существует"
    )


@router.put(
    "/body-types/{item_id}",
    response_model=CarLookupItem,
    summary="Редактировать тип кузова",
)
async def update_body_type(
    item_id: int,
    payload: LookupItemCreate,
    db: AsyncSession = Depends(get_db),
    manager: User = Depends(get_current_manager),
):
    return await _update_named(
        db,
        BodyType,
        item_id,
        payload.name,
        "Тип кузова не найден",
        "Тип кузова с таким наименованием уже существует",
    )


# --- Типы привода ---


@router.get(
    "/drive-types", response_model=List[CarLookupItem], summary="Список типов привода"
)
async def list_drive_types(db: AsyncSession = Depends(get_db)):
    return await _list_named(db, DriveType)


@router.post(
    "/drive-types",
    response_model=CarLookupItem,
    status_code=status.HTTP_201_CREATED,
    summary="Добавить тип привода",
)
async def create_drive_type(
    payload: LookupItemCreate,
    db: AsyncSession = Depends(get_db),
    manager: User = Depends(get_current_manager),
):
    return await _create_named(
        db, DriveType, payload.name, "Тип привода с таким наименованием уже существует"
    )


@router.put(
    "/drive-types/{item_id}",
    response_model=CarLookupItem,
    summary="Редактировать тип привода",
)
async def update_drive_type(
    item_id: int,
    payload: LookupItemCreate,
    db: AsyncSession = Depends(get_db),
    manager: User = Depends(get_current_manager),
):
    return await _update_named(
        db,
        DriveType,
        item_id,
        payload.name,
        "Тип привода не найден",
        "Тип привода с таким наименованием уже существует",
    )


# --- Типы КПП ---


@router.get(
    "/transmission-types",
    response_model=List[CarLookupItem],
    summary="Список типов КПП",
)
async def list_transmission_types(db: AsyncSession = Depends(get_db)):
    return await _list_named(db, TransmissionType)


@router.post(
    "/transmission-types",
    response_model=CarLookupItem,
    status_code=status.HTTP_201_CREATED,
    summary="Добавить тип КПП",
)
async def create_transmission_type(
    payload: LookupItemCreate,
    db: AsyncSession = Depends(get_db),
    manager: User = Depends(get_current_manager),
):
    return await _create_named(
        db,
        TransmissionType,
        payload.name,
        "Тип КПП с таким наименованием уже существует",
    )


@router.put(
    "/transmission-types/{item_id}",
    response_model=CarLookupItem,
    summary="Редактировать тип КПП",
)
async def update_transmission_type(
    item_id: int,
    payload: LookupItemCreate,
    db: AsyncSession = Depends(get_db),
    manager: User = Depends(get_current_manager),
):
    return await _update_named(
        db,
        TransmissionType,
        item_id,
        payload.name,
        "Тип КПП не найден",
        "Тип КПП с таким наименованием уже существует",
    )


# --- Цвета ---


@router.get("/colors", response_model=List[ColorOut], summary="Список цветов")
async def list_colors(db: AsyncSession = Depends(get_db)):
    return await _list_named(db, Color)


@router.post(
    "/colors",
    response_model=ColorOut,
    status_code=status.HTTP_201_CREATED,
    summary="Добавить цвет",
)
async def create_color(
    payload: ColorCreate,
    db: AsyncSession = Depends(get_db),
    manager: User = Depends(get_current_manager),
):
    await _ensure_unique_name(
        db, Color, payload.name, "Цвет с таким наименованием уже существует"
    )
    item = Color(name=payload.name, hex_code=payload.hex_code)
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return item


@router.put(
    "/colors/{item_id}",
    response_model=ColorOut,
    summary="Редактировать цвет",
)
async def update_color(
    item_id: int,
    payload: ColorCreate,
    db: AsyncSession = Depends(get_db),
    manager: User = Depends(get_current_manager),
):
    result = await db.execute(select(Color).where(Color.id == item_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Цвет не найден")

    await _ensure_unique_name(
        db,
        Color,
        payload.name,
        "Цвет с таким наименованием уже существует",
        exclude_id=item_id,
    )
    item.name = payload.name
    item.hex_code = payload.hex_code
    await db.commit()
    await db.refresh(item)
    return item


# --- Должности ---


@router.get(
    "/positions", response_model=List[CarLookupItem], summary="Список должностей"
)
async def list_positions(db: AsyncSession = Depends(get_db)):
    return await _list_named(db, Position)


@router.post(
    "/positions",
    response_model=CarLookupItem,
    status_code=status.HTTP_201_CREATED,
    summary="Добавить должность",
)
async def create_position(
    payload: LookupItemCreate,
    db: AsyncSession = Depends(get_db),
    manager: User = Depends(get_current_manager),
):
    return await _create_named(
        db, Position, payload.name, "Должность с таким наименованием уже существует"
    )


@router.put(
    "/positions/{item_id}",
    response_model=CarLookupItem,
    summary="Редактировать должность",
)
async def update_position(
    item_id: int,
    payload: LookupItemCreate,
    db: AsyncSession = Depends(get_db),
    manager: User = Depends(get_current_manager),
):
    return await _update_named(
        db,
        Position,
        item_id,
        payload.name,
        "Должность не найдена",
        "Должность с таким наименованием уже существует",
    )


# --- Типы услуг ---


@router.get(
    "/service-types", response_model=List[ServiceTypeOut], summary="Список типов услуг"
)
async def list_service_types(db: AsyncSession = Depends(get_db)):
    return await _list_named(db, ServiceType)


@router.post(
    "/service-types",
    response_model=ServiceTypeOut,
    status_code=status.HTTP_201_CREATED,
    summary="Добавить тип услуги",
)
async def create_service_type(
    payload: ServiceTypeCreate,
    db: AsyncSession = Depends(get_db),
    manager: User = Depends(get_current_manager),
):
    await _ensure_unique_name(
        db,
        ServiceType,
        payload.name,
        "Услуга с таким наименованием уже существует",
    )
    item = ServiceType(name=payload.name, base_price=payload.base_price)
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return item


@router.put(
    "/service-types/{item_id}",
    response_model=ServiceTypeOut,
    summary="Редактировать тип услуги",
)
async def update_service_type(
    item_id: int,
    payload: ServiceTypeCreate,
    db: AsyncSession = Depends(get_db),
    manager: User = Depends(get_current_manager),
):
    result = await db.execute(select(ServiceType).where(ServiceType.id == item_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Тип услуги не найден")

    await _ensure_unique_name(
        db,
        ServiceType,
        payload.name,
        "Услуга с таким наименованием уже существует",
        exclude_id=item_id,
    )
    item.name = payload.name
    item.base_price = payload.base_price
    await db.commit()
    await db.refresh(item)
    return item


# --- Статусы автомобилей (только чтение) ---


@router.get(
    "/car-statuses",
    response_model=List[CarLookupItem],
    summary="Список статусов автомобилей",
)
async def list_car_statuses(db: AsyncSession = Depends(get_db)):
    return await _list_named(db, CarStatus)
