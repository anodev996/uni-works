from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from app.api.deps import get_current_manager
from app.core.database import get_db
from app.models.models import Car, User
from app.schemas.schemas import CarCreate, CarOut

router = APIRouter(prefix="/cars", tags=["Автомобили"])


@router.get("", response_model=List[CarOut])
async def list_cars(
    brand: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    year: Optional[int] = None,
    body_type_id: Optional[int] = None,
    db: AsyncSession = Depends(get_db),
):
    stmt = select(Car).options(
        selectinload(Car.model_ref),
        selectinload(Car.body_type),
        selectinload(Car.drive_type),
        selectinload(Car.transmission_type),
        selectinload(Car.color),
        selectinload(Car.country),
        selectinload(Car.status),
    )
    if min_price is not None:
        stmt = stmt.where(Car.price >= min_price)
    if max_price is not None:
        stmt = stmt.where(Car.price <= max_price)
    if year is not None:
        stmt = stmt.where(Car.year == year)
    if body_type_id is not None:
        stmt = stmt.where(Car.body_type_id == body_type_id)

    result = await db.execute(stmt)
    cars = result.scalars().all()
    if brand:
        cars = [c for c in cars if brand.lower() in c.model_ref.brand.lower()]
    return cars


@router.get("/{car_id}", response_model=CarOut)
async def get_car(car_id: int, db: AsyncSession = Depends(get_db)):
    stmt = (
        select(Car)
        .options(
            selectinload(Car.model_ref),
            selectinload(Car.body_type),
            selectinload(Car.drive_type),
            selectinload(Car.transmission_type),
            selectinload(Car.color),
            selectinload(Car.country),
            selectinload(Car.status),
        )
        .where(Car.id == car_id)
    )
    result = await db.execute(stmt)
    car = result.scalar_one_or_none()
    if not car:
        raise HTTPException(status_code=404, detail="Автомобиль не найден")
    return car


@router.post("", response_model=CarOut, status_code=status.HTTP_201_CREATED)
async def create_car(
    car_in: CarCreate,
    db: AsyncSession = Depends(get_db),
    manager: User = Depends(get_current_manager),
):
    car = Car(**car_in.model_dump())
    db.add(car)
    await db.commit()
    await db.refresh(car)
    stmt = (
        select(Car)
        .options(
            selectinload(Car.model_ref),
            selectinload(Car.body_type),
            selectinload(Car.drive_type),
            selectinload(Car.transmission_type),
            selectinload(Car.color),
            selectinload(Car.country),
            selectinload(Car.status),
        )
        .where(Car.id == car.id)
    )
    result = await db.execute(stmt)
    return result.scalar_one()


@router.put("/{car_id}", response_model=CarOut)
async def update_car(
    car_id: int,
    car_in: CarCreate,
    db: AsyncSession = Depends(get_db),
    manager: User = Depends(get_current_manager),
):
    result = await db.execute(select(Car).where(Car.id == car_id))
    car = result.scalar_one_or_none()
    if not car:
        raise HTTPException(status_code=404, detail="Автомобиль не найден")
    for key, value in car_in.model_dump().items():
        setattr(car, key, value)
    await db.commit()
    stmt = (
        select(Car)
        .options(
            selectinload(Car.model_ref),
            selectinload(Car.body_type),
            selectinload(Car.drive_type),
            selectinload(Car.transmission_type),
            selectinload(Car.color),
            selectinload(Car.country),
            selectinload(Car.status),
        )
        .where(Car.id == car_id)
    )
    res = await db.execute(stmt)
    return res.scalar_one()
