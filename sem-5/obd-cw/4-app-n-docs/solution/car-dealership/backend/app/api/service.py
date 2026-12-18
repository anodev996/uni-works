from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from app.api.deps import get_current_manager, get_current_user
from app.core.database import get_db
from app.models.models import ServiceOrder, ServiceOrderDetail, ServiceType, User
from app.schemas.schemas import ServiceOrderCreate, ServiceOrderOut

router = APIRouter(prefix="/service", tags=["Сервисное обслуживание"])


def _order_options():
    return (
        selectinload(ServiceOrder.client).selectinload(User.position),
        selectinload(ServiceOrder.manager).selectinload(User.position),
        selectinload(ServiceOrder.details).selectinload(
            ServiceOrderDetail.service_type
        ),
    )


@router.post("", response_model=ServiceOrderOut, status_code=status.HTTP_201_CREATED)
async def create_service_order(
    order_in: ServiceOrderCreate,
    db: AsyncSession = Depends(get_db),
    manager: User = Depends(get_current_manager),
):
    client_res = await db.execute(select(User).where(User.id == order_in.client_id))
    if not client_res.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Клиент не найден")

    if not order_in.details:
        raise HTTPException(
            status_code=400, detail="Добавьте хотя бы одну услугу в заказ-наряд"
        )

    service_ids = {item.service_type_id for item in order_in.details}
    found_services = await db.execute(
        select(ServiceType.id).where(ServiceType.id.in_(service_ids))
    )
    if len(set(found_services.scalars().all())) != len(service_ids):
        raise HTTPException(
            status_code=404,
            detail="Один или несколько выбранных типов услуг не найдены",
        )

    order = ServiceOrder(
        client_id=order_in.client_id,
        manager_id=manager.id,
        car_vin=order_in.car_vin,
        entry_date=order_in.entry_date,
        planned_issue_date=order_in.planned_issue_date,
        status="IN_PROGRESS",
    )
    db.add(order)
    await db.flush()

    for item in order_in.details:
        detail = ServiceOrderDetail(
            order_id=order.id,
            service_type_id=item.service_type_id,
            quantity=item.quantity,
            price=item.price,
        )
        db.add(detail)

    await db.commit()

    loaded = await db.execute(
        select(ServiceOrder)
        .options(*_order_options())
        .where(ServiceOrder.id == order.id)
    )
    return loaded.scalar_one()


@router.get("/my", response_model=List[ServiceOrderOut])
async def get_my_service_orders(
    db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)
):
    stmt = (
        select(ServiceOrder)
        .options(*_order_options())
        .where(ServiceOrder.client_id == current_user.id)
        .order_by(ServiceOrder.entry_date.desc(), ServiceOrder.id.desc())
    )
    result = await db.execute(stmt)
    return result.scalars().all()
