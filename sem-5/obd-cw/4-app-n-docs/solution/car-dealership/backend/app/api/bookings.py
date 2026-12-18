from typing import List
from urllib.parse import quote
from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.models import BookingPayment, Car, TestDriveBooking, User
from app.schemas.schemas import PaymentCreate, PaymentOut, TestDriveCreate, TestDriveOut
from app.services.pdf_service import generate_receipt_pdf

router = APIRouter(prefix="/bookings", tags=["Бронирование и платежи"])


def _test_drive_options():
    return (
        selectinload(TestDriveBooking.car).selectinload(Car.model_ref),
        selectinload(TestDriveBooking.car).selectinload(Car.color),
        selectinload(TestDriveBooking.client).selectinload(User.position),
    )


def _payment_options():
    return (
        selectinload(BookingPayment.car).selectinload(Car.model_ref),
        selectinload(BookingPayment.car).selectinload(Car.color),
        selectinload(BookingPayment.client).selectinload(User.position),
    )


@router.post(
    "/test-drive", response_model=TestDriveOut, status_code=status.HTTP_201_CREATED
)
async def create_test_drive(
    booking_in: TestDriveCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    car_res = await db.execute(select(Car).where(Car.id == booking_in.car_id))
    if not car_res.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Автомобиль не найден")

    stmt = select(TestDriveBooking).where(
        TestDriveBooking.car_id == booking_in.car_id,
        TestDriveBooking.booking_date == booking_in.booking_date,
        TestDriveBooking.booking_time == booking_in.booking_time,
        TestDriveBooking.status != "CANCELLED",
    )
    existing = await db.execute(stmt)
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=400,
            detail="Выбранное время для этого автомобиля уже забронировано",
        )

    booking = TestDriveBooking(
        car_id=booking_in.car_id,
        client_id=current_user.id,
        booking_date=booking_in.booking_date,
        booking_time=booking_in.booking_time,
        comment=booking_in.comment,
        status="PENDING",
    )
    db.add(booking)
    await db.commit()

    loaded = await db.execute(
        select(TestDriveBooking)
        .options(*_test_drive_options())
        .where(TestDriveBooking.id == booking.id)
    )
    return loaded.scalar_one()


@router.get("/test-drive/my", response_model=List[TestDriveOut])
async def get_my_test_drives(
    db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)
):
    stmt = (
        select(TestDriveBooking)
        .options(*_test_drive_options())
        .where(TestDriveBooking.client_id == current_user.id)
        .order_by(
            TestDriveBooking.booking_date.desc(),
            TestDriveBooking.booking_time.desc(),
            TestDriveBooking.id.desc(),
        )
    )
    result = await db.execute(stmt)
    return result.scalars().all()


@router.post("/payment", response_model=PaymentOut, status_code=status.HTTP_201_CREATED)
async def process_booking_payment(
    payment_in: PaymentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    car_res = await db.execute(select(Car).where(Car.id == payment_in.car_id))
    car = car_res.scalar_one_or_none()
    if not car:
        raise HTTPException(status_code=404, detail="Автомобиль не найден")

    payment = BookingPayment(
        car_id=payment_in.car_id,
        client_id=current_user.id,
        amount=payment_in.amount,
        status="PAID",
    )
    db.add(payment)
    await db.commit()

    loaded = await db.execute(
        select(BookingPayment)
        .options(*_payment_options())
        .where(BookingPayment.id == payment.id)
    )
    return loaded.scalar_one()


@router.get("/payment/my", response_model=List[PaymentOut])
async def get_my_payments(
    db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)
):
    stmt = (
        select(BookingPayment)
        .options(*_payment_options())
        .where(BookingPayment.client_id == current_user.id)
        .order_by(BookingPayment.payment_timestamp.desc(), BookingPayment.id.desc())
    )
    result = await db.execute(stmt)
    return result.scalars().all()


@router.get("/payment/{payment_id}/pdf")
async def download_payment_receipt(
    payment_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    stmt = (
        select(BookingPayment)
        .options(*_payment_options())
        .where(
            BookingPayment.id == payment_id,
            BookingPayment.client_id == current_user.id,
        )
    )
    res = await db.execute(stmt)
    payment = res.scalar_one_or_none()
    if not payment:
        raise HTTPException(status_code=404, detail="Чек об оплате не найден")

    pdf_bytes = generate_receipt_pdf(payment)
    ru_filename = quote(f"чек-бронирования-{payment.id}.pdf")
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": (
                f"attachment; filename=receipt_{payment.id}.pdf; "
                f"filename*=UTF-8''{ru_filename}"
            )
        },
    )
