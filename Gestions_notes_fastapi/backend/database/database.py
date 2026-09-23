from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from config import settings

# URL de la base de données : Neon/PostgreSQL si définie, sinon SQLite en dev.
# Si aucune variable n'est chargée, on bascule sur SQLite avec un avertissement.
SQLALCHEMY_DATABASE_URL = settings.database_url or "sqlite:///./notes.db"
if not settings.database_url:
    print("AVERTISSEMENT: DATABASE_URL non définie — bascule sur SQLite (notes.db).")

# connect_args spécifique à SQLite (ignoré pour PostgreSQL)
engine_kwargs = {}
if SQLALCHEMY_DATABASE_URL.startswith("sqlite"):
    engine_kwargs["connect_args"] = {"check_same_thread": False}
else:
    engine_kwargs["pool_pre_ping"] = True

engine = create_engine(SQLALCHEMY_DATABASE_URL, **engine_kwargs)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()
def init_db():
    Base.metadata.create_all(bind=engine)
    print("Base de données initialisée.")

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
        
def show_tables():
    from sqlalchemy import inspect
    inspector = inspect(engine)
    tables = inspector.get_table_names()
    print("Tables créées:", tables)
    return tables        
