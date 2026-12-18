from typing import List
from urllib.parse import quote
from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from app.api.deps import get_current_manager, get_current_user
from app.core.database import get_db
from app.models.models import Car, CarStatus, SalesContract, User, UserRole
from app.schemas.schemas import ContractCreate, ContractOut
from app.services.pdf_service import generate_contract_pdf

router = APIRouter(prefix="/sales", tags=["Договоры продажи"])


def _contract_options():
    return (
        selectinload(SalesContract.car).selectinload(Car.model_ref),
        selectinload(SalesContract.car).selectinload(Car.body_type),
        selectinload(SalesContract.car).selectinload(Car.drive_type),
        selectinload(SalesContract.car).selectinload(Car.transmission_type),
        selectinload(SalesContract.car).selectinload(Car.color),
        selectinload(SalesContract.car).selectinload(Car.country),
        selectinload(SalesContract.client).selectinload(User.position),
        selectinload(SalesContract.manager).selectinload(User.position),
    )


@router.post("", response_model=ContractOut, status_code=status.HTTP_201_CREATED)
async def create_sales_contract(
    contract_in: ContractCreate,
    db: AsyncSession = Depends(get_db),
    manager: User = Depends(get_current_manager),
):
    car_res = await db.execute(select(Car).where(Car.id == contract_in.car_id))
    car = car_res.scalar_one_or_none()
    if not car:
        raise HTTPException(status_code=404, detail="Автомобиль не найден")

    client_res = await db.execute(select(User).where(User.id == contract_in.client_id))
    if not client_res.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Клиент не найден")

    existing_contract = await db.execute(
        select(SalesContract).where(SalesContract.car_id == contract_in.car_id)
    )
    if existing_contract.scalar_one_or_none():
        raise HTTPException(
            status_code=409,
            detail="Договор купли-продажи для этого автомобиля уже оформлен",
        )

    sold_status = await db.execute(select(CarStatus).where(CarStatus.name == "Продан"))
    status_obj = sold_status.scalar_one_or_none()
    if status_obj:
        car.status_id = status_obj.id

    contract = SalesContract(
        car_id=contract_in.car_id,
        client_id=contract_in.client_id,
        manager_id=manager.id,
        total_amount=contract_in.total_amount,
        payment_type=contract_in.payment_type,
    )
    db.add(contract)
    await db.commit()

    loaded = await db.execute(
        select(SalesContract)
        .options(*_contract_options())
        .where(SalesContract.id == contract.id)
    )
    return loaded.scalar_one()


@router.get("/my", response_model=List[ContractOut])
async def get_my_contracts(
    db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)
):
    stmt = (
        select(SalesContract)
        .options(*_contract_options())
        .where(SalesContract.client_id == current_user.id)
        .order_by(SalesContract.contract_timestamp.desc(), SalesContract.id.desc())
    )
    result = await db.execute(stmt)
    return result.scalars().all()


@router.get("/{contract_id}/pdf")
async def download_contract_pdf(
    contract_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    stmt = (
        select(SalesContract)
        .options(*_contract_options())
        .where(SalesContract.id == contract_id)
    )
    res = await db.execute(stmt)
    contract = res.scalar_one_or_none()
    if not contract:
        raise HTTPException(status_code=404, detail="Договор не найден")
    if current_user.role != UserRole.MANAGER and contract.client_id != current_user.id:
        raise HTTPException(status_code=403, detail="Доступ запрещен")

    pdf_bytes = generate_contract_pdf(contract)
    ru_filename = quote(f"договор-купли-продажи-{contract.id}.pdf")
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": (
                f"attachment; filename=contract_{contract.id}.pdf; "
                f"filename*=UTF-8''{ru_filename}"
            )
        },
    )
