from datetime import date, datetime, time
from typing import List, Optional
from sqlalchemy import (
    ForeignKey,
    String,
    Integer,
    Numeric,
    Text,
    Date,
    Time,
    DateTime,
    Enum as SQLEnum,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.database import Base
import enum


class UserRole(str, enum.Enum):
    CLIENT = "CLIENT"
    MANAGER = "MANAGER"


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    email: Mapped[str] = mapped_column(
        String(255), unique=True, index=True, nullable=False
    )
    phone: Mapped[str] = mapped_column(String(50), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    first_name: Mapped[str] = mapped_column(String(100), nullable=False)
    last_name: Mapped[str] = mapped_column(String(100), nullable=False)
    patronymic: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    role: Mapped[UserRole] = mapped_column(
        SQLEnum(UserRole), default=UserRole.CLIENT, nullable=False
    )
    position_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("positions.id", ondelete="SET NULL"), nullable=True, index=True
    )
    position: Mapped[Optional["Position"]] = relationship(back_populates="users")
    test_drives: Mapped[List["TestDriveBooking"]] = relationship(
        back_populates="client"
    )
    payments: Mapped[List["BookingPayment"]] = relationship(back_populates="client")
    client_contracts: Mapped[List["SalesContract"]] = relationship(
        foreign_keys="SalesContract.client_id", back_populates="client"
    )
    manager_contracts: Mapped[List["SalesContract"]] = relationship(
        foreign_keys="SalesContract.manager_id", back_populates="manager"
    )
    client_service_orders: Mapped[List["ServiceOrder"]] = relationship(
        foreign_keys="ServiceOrder.client_id", back_populates="client"
    )
    manager_service_orders: Mapped[List["ServiceOrder"]] = relationship(
        foreign_keys="ServiceOrder.manager_id", back_populates="manager"
    )


class CarModel(Base):
    __tablename__ = "car_models"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    brand: Mapped[str] = mapped_column(String(100), nullable=False)
    model: Mapped[str] = mapped_column(String(100), nullable=False)
    cars: Mapped[List["Car"]] = relationship(back_populates="model_ref")


class BodyType(Base):
    __tablename__ = "body_types"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    cars: Mapped[List["Car"]] = relationship(back_populates="body_type")


class DriveType(Base):
    __tablename__ = "drive_types"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    cars: Mapped[List["Car"]] = relationship(back_populates="drive_type")


class TransmissionType(Base):
    __tablename__ = "transmission_types"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    cars: Mapped[List["Car"]] = relationship(back_populates="transmission_type")


class Color(Base):
    __tablename__ = "colors"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    hex_code: Mapped[Optional[str]] = mapped_column(String(7), nullable=True)
    cars: Mapped[List["Car"]] = relationship(back_populates="color")


class Country(Base):
    __tablename__ = "countries"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    cars: Mapped[List["Car"]] = relationship(back_populates="country")


class CarStatus(Base):
    __tablename__ = "car_statuses"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    cars: Mapped[List["Car"]] = relationship(back_populates="status")


class Position(Base):
    __tablename__ = "positions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)

    users: Mapped[List["User"]] = relationship(back_populates="position")


class Car(Base):
    __tablename__ = "cars"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    model_id: Mapped[int] = mapped_column(ForeignKey("car_models.id"), nullable=False)
    body_type_id: Mapped[int] = mapped_column(
        ForeignKey("body_types.id"), nullable=False
    )
    drive_type_id: Mapped[int] = mapped_column(
        ForeignKey("drive_types.id"), nullable=False
    )
    transmission_type_id: Mapped[int] = mapped_column(
        ForeignKey("transmission_types.id"), nullable=False
    )
    color_id: Mapped[int] = mapped_column(ForeignKey("colors.id"), nullable=False)
    country_id: Mapped[int] = mapped_column(ForeignKey("countries.id"), nullable=False)
    status_id: Mapped[int] = mapped_column(
        ForeignKey("car_statuses.id"), nullable=False
    )
    vin: Mapped[str] = mapped_column(String(17), unique=True, nullable=False)
    year: Mapped[int] = mapped_column(Integer, nullable=False)
    mileage: Mapped[int] = mapped_column(Integer, nullable=False)
    price: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    image_url: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)

    model_ref: Mapped["CarModel"] = relationship(back_populates="cars")
    body_type: Mapped["BodyType"] = relationship(back_populates="cars")
    drive_type: Mapped["DriveType"] = relationship(back_populates="cars")
    transmission_type: Mapped["TransmissionType"] = relationship(back_populates="cars")
    color: Mapped["Color"] = relationship(back_populates="cars")
    country: Mapped["Country"] = relationship(back_populates="cars")
    status: Mapped["CarStatus"] = relationship(back_populates="cars")

    test_drives: Mapped[List["TestDriveBooking"]] = relationship(back_populates="car")
    payments: Mapped[List["BookingPayment"]] = relationship(back_populates="car")
    contract: Mapped[Optional["SalesContract"]] = relationship(
        back_populates="car", uselist=False
    )


class TestDriveBooking(Base):
    __tablename__ = "test_drive_bookings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    car_id: Mapped[int] = mapped_column(ForeignKey("cars.id"), nullable=False)
    client_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    booking_date: Mapped[date] = mapped_column(Date, nullable=False)
    booking_time: Mapped[time] = mapped_column(Time, nullable=False)
    comment: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(String(50), default="PENDING")

    car: Mapped["Car"] = relationship(back_populates="test_drives")
    client: Mapped["User"] = relationship(back_populates="test_drives")


class BookingPayment(Base):
    __tablename__ = "booking_payments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    car_id: Mapped[int] = mapped_column(ForeignKey("cars.id"), nullable=False)
    client_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    amount: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    payment_timestamp: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow
    )
    status: Mapped[str] = mapped_column(String(50), default="PAID")

    car: Mapped["Car"] = relationship(back_populates="payments")
    client: Mapped["User"] = relationship(back_populates="payments")


class SalesContract(Base):
    __tablename__ = "sales_contracts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    car_id: Mapped[int] = mapped_column(
        ForeignKey("cars.id"), unique=True, nullable=False
    )
    client_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    manager_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    contract_timestamp: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow
    )
    total_amount: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    payment_type: Mapped[str] = mapped_column(String(50), nullable=False)

    car: Mapped["Car"] = relationship(back_populates="contract")
    client: Mapped["User"] = relationship(
        foreign_keys=[client_id], back_populates="client_contracts"
    )
    manager: Mapped["User"] = relationship(
        foreign_keys=[manager_id], back_populates="manager_contracts"
    )


class ServiceType(Base):
    __tablename__ = "service_types"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    base_price: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)


class ServiceOrder(Base):
    __tablename__ = "service_orders"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    client_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    manager_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    car_vin: Mapped[str] = mapped_column(String(17), nullable=False)
    entry_date: Mapped[date] = mapped_column(Date, nullable=False)
    planned_issue_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    status: Mapped[str] = mapped_column(String(50), default="IN_PROGRESS")

    client: Mapped["User"] = relationship(
        foreign_keys=[client_id], back_populates="client_service_orders"
    )
    manager: Mapped["User"] = relationship(
        foreign_keys=[manager_id], back_populates="manager_service_orders"
    )
    details: Mapped[List["ServiceOrderDetail"]] = relationship(
        back_populates="order", cascade="all, delete-orphan"
    )


class ServiceOrderDetail(Base):
    __tablename__ = "service_order_details"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    order_id: Mapped[int] = mapped_column(
        ForeignKey("service_orders.id"), nullable=False
    )
    service_type_id: Mapped[int] = mapped_column(
        ForeignKey("service_types.id"), nullable=False
    )
    quantity: Mapped[int] = mapped_column(Integer, default=1)
    price: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)

    order: Mapped["ServiceOrder"] = relationship(back_populates="details")
    service_type: Mapped["ServiceType"] = relationship()
