import re
from datetime import date, datetime, time
from decimal import Decimal
from typing import List, Optional
from pydantic import BaseModel, EmailStr, Field, field_validator
from app.models.models import UserRole


class PositionShortOut(BaseModel):
    name: str

    class Config:
        from_attributes = True


class PositionOut(BaseModel):
    id: int
    name: str

    class Config:
        from_attributes = True


class UserCreate(BaseModel):
    email: EmailStr
    phone: str
    password: str
    first_name: str
    last_name: str
    patronymic: Optional[str] = None
    role: UserRole = UserRole.CLIENT
    position_id: Optional[int] = None


class UserOut(BaseModel):
    id: int
    email: str  # str вместо EmailStr, чтобы пропускать .local из БД
    phone: str
    first_name: str
    last_name: str
    patronymic: Optional[str] = None
    role: UserRole
    position: Optional[PositionOut] = None

    class Config:
        from_attributes = True


class UserShortOut(BaseModel):
    last_name: str
    first_name: str
    patronymic: Optional[str] = None
    phone: str
    email: str  # str вместо EmailStr
    position: Optional[PositionShortOut] = None

    class Config:
        from_attributes = True


class ClientOptionOut(BaseModel):
    id: int
    last_name: str
    first_name: str
    patronymic: Optional[str] = None
    phone: str
    email: str  # str вместо EmailStr

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class CarLookupItem(BaseModel):
    id: int
    name: str

    class Config:
        from_attributes = True


class LookupItemCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)

    @field_validator("name", mode="before")
    @classmethod
    def strip_name(cls, value):
        if isinstance(value, str):
            return value.strip()
        return value


class CarModelOut(BaseModel):
    id: int
    brand: str
    model: str

    class Config:
        from_attributes = True


class CarModelCreate(BaseModel):
    brand: str = Field(..., min_length=1, max_length=100)
    model: str = Field(..., min_length=1, max_length=100)

    @field_validator("brand", "model", mode="before")
    @classmethod
    def strip_text(cls, value):
        if isinstance(value, str):
            return value.strip()
        return value


class ColorOut(BaseModel):
    id: int
    name: str
    hex_code: Optional[str] = None

    class Config:
        from_attributes = True


class ColorCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    hex_code: Optional[str] = Field(default=None, max_length=7)

    @field_validator("name", mode="before")
    @classmethod
    def strip_name(cls, value):
        if isinstance(value, str):
            return value.strip()
        return value

    @field_validator("hex_code", mode="before")
    @classmethod
    def normalize_hex_code(cls, value):
        if value is None:
            return None
        if isinstance(value, str):
            cleaned = value.strip().upper()
            if not cleaned:
                return None
            if not re.fullmatch(r"#[0-9A-F]{6}", cleaned):
                raise ValueError(
                    "некорректный HEX-код цвета (ожидается формат #RRGGBB, например #1E3A8A)"
                )
            return cleaned
        return value


class CarShortOut(BaseModel):
    id: int
    vin: str
    year: int
    model_ref: CarModelOut
    color: Optional[ColorOut] = None

    class Config:
        from_attributes = True


class CarOut(BaseModel):
    id: int
    vin: str
    year: int
    mileage: int
    price: float
    image_url: Optional[str] = None
    model_ref: CarModelOut
    body_type: CarLookupItem
    drive_type: CarLookupItem
    transmission_type: CarLookupItem
    color: ColorOut
    country: CarLookupItem
    status: CarLookupItem

    class Config:
        from_attributes = True


class CarCreate(BaseModel):
    model_id: int
    body_type_id: int
    drive_type_id: int
    transmission_type_id: int
    color_id: int
    country_id: int
    status_id: int
    vin: str
    year: int
    mileage: int
    price: float
    image_url: Optional[str] = None


class TestDriveCreate(BaseModel):
    car_id: int
    booking_date: date
    booking_time: time
    comment: Optional[str] = None


class TestDriveOut(BaseModel):
    id: int
    car_id: int
    client_id: int
    booking_date: date
    booking_time: time
    comment: Optional[str]
    status: str
    car: Optional[CarShortOut] = None
    client: Optional[UserShortOut] = None

    class Config:
        from_attributes = True


class PaymentCreate(BaseModel):
    car_id: int
    amount: float


class PaymentOut(BaseModel):
    id: int
    car_id: int
    client_id: int
    amount: float
    payment_timestamp: datetime
    status: str
    car: Optional[CarShortOut] = None
    client: Optional[UserShortOut] = None

    class Config:
        from_attributes = True


class ContractCreate(BaseModel):
    car_id: int
    client_id: int
    total_amount: float
    payment_type: str


class ContractOut(BaseModel):
    id: int
    car_id: int
    client_id: int
    manager_id: int
    contract_timestamp: datetime
    total_amount: float
    payment_type: str
    car: Optional[CarShortOut] = None
    client: Optional[UserShortOut] = None
    manager: Optional[UserShortOut] = None

    class Config:
        from_attributes = True


class ServiceTypeOut(BaseModel):
    id: int
    name: str
    base_price: float

    class Config:
        from_attributes = True


class ServiceTypeCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=150)
    base_price: Decimal = Field(
        ..., ge=Decimal("0"), le=Decimal("99999999.99"), decimal_places=2
    )

    @field_validator("name", mode="before")
    @classmethod
    def strip_name(cls, value):
        if isinstance(value, str):
            return value.strip()
        return value


class ServiceTypeShortOut(BaseModel):
    name: str

    class Config:
        from_attributes = True


class ServiceOrderDetailCreate(BaseModel):
    service_type_id: int
    quantity: int = 1
    price: float


class ServiceOrderDetailOut(BaseModel):
    service_type: Optional[ServiceTypeShortOut] = None
    quantity: int
    price: float

    class Config:
        from_attributes = True


class ServiceOrderCreate(BaseModel):
    client_id: int
    car_vin: str
    entry_date: date
    planned_issue_date: Optional[date] = None
    details: List[ServiceOrderDetailCreate]


class ServiceOrderOut(BaseModel):
    id: int
    client_id: int
    manager_id: int
    car_vin: str
    entry_date: date
    planned_issue_date: Optional[date]
    status: str
    client: Optional[UserShortOut] = None
    manager: Optional[UserShortOut] = None
    details: List[ServiceOrderDetailOut] = Field(default_factory=list)

    class Config:
        from_attributes = True
