from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from app.api.deps import get_current_manager, get_current_user
from app.core.database import get_db
from app.core.security import create_access_token, get_password_hash, verify_password
from app.models.models import User, UserRole, Position
from app.schemas.schemas import ClientOptionOut, Token, UserCreate, UserOut

router = APIRouter(prefix="/auth", tags=["Авторизация"])


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
async def register(user_in: UserCreate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == user_in.email))
    if result.scalar_one_or_none():
        raise HTTPException(
            status_code=400, detail="Пользователь с таким email уже зарегистрирован"
        )

    position_id = None
    if user_in.role == UserRole.MANAGER and user_in.position_id is not None:
        pos_res = await db.execute(
            select(Position).where(Position.id == user_in.position_id)
        )
        if not pos_res.scalar_one_or_none():
            raise HTTPException(
                status_code=404, detail="Выбранная должность не найдена"
            )
        position_id = user_in.position_id

    db_user = User(
        email=user_in.email,
        phone=user_in.phone,
        password_hash=get_password_hash(user_in.password),
        first_name=user_in.first_name,
        last_name=user_in.last_name,
        patronymic=user_in.patronymic,
        role=user_in.role,
        position_id=position_id,
    )
    db.add(db_user)
    await db.commit()

    loaded = await db.execute(
        select(User).options(selectinload(User.position)).where(User.id == db_user.id)
    )
    return loaded.scalar_one()


@router.post("/login", response_model=Token)
async def login(
    form_data: OAuth2PasswordRequestForm = Depends(), db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(User).where(User.email == form_data.username))
    user = result.scalar_one_or_none()
    if not user or not verify_password(form_data.password, user.password_hash):
        raise HTTPException(status_code=400, detail="Неверный email или пароль")

    access_token = create_access_token(
        data={"sub": str(user.id), "role": user.role.value}
    )
    return {"access_token": access_token, "token_type": "bearer"}


@router.get("/me", response_model=UserOut)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user


@router.get("/clients", response_model=List[ClientOptionOut])
async def list_clients(
    db: AsyncSession = Depends(get_db),
    manager: User = Depends(get_current_manager),
):
    stmt = (
        select(User)
        .where(User.role == UserRole.CLIENT)
        .order_by(
            func.lower(User.last_name),
            func.lower(User.first_name),
            User.id,
        )
    )
    result = await db.execute(stmt)
    return result.scalars().all()
