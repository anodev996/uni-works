from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    PROJECT_NAME: str = "AutoDealership API"
    SECRET_KEY: str = "SECRET_KEY_FOR_JWT_TOKEN_GENERATION_AUTODEALERSHIP"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    DATABASE_URL: str = (
        "postgresql+asyncpg://postgres:postgres@localhost:5432/autodealership_db"
    )

    class Config:
        env_file = ".env"


settings = Settings()
