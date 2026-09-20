from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List, Optional

from dotenv import load_dotenv

load_dotenv()

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", case_sensitive=False, extra="ignore")

    app_name: str = "Notes Management API"
    debug: bool = True
    environment: str = "development"
    
    database_url: Optional[str] = None
    
    secret_key: str = "dev-secret-key-a-change-absolument"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 30

    cors_origins: List[str] = [
        "http://localhost:3000",
        "http://localhost:3001", 
        "http://localhost:3002",  
        "http://localhost:8080",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:3001",
        "http://127.0.0.1:3002",
        "http://127.0.0.1:8080"
    ]
    
    default_page_size: int = 20
    max_page_size: int = 100

settings = Settings()

