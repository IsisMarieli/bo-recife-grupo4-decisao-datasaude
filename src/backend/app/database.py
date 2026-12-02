import os

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from sqlalchemy.pool import StaticPool

load_dotenv()

DATABASE_URL = os.getenv(
    "DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/saude_estrategica"
)

# SQLite só é usado nos testes automatizados (ver tests/backend/conftest.py);
# em produção a conexão é sempre PostgreSQL via DATABASE_URL. StaticPool faz
# todas as sessões reaproveitarem a mesma conexão física, evitando conflitos
# de lock entre o seed e as chamadas feitas pelo TestClient.
_engine_kwargs = (
    {"connect_args": {"check_same_thread": False}, "poolclass": StaticPool}
    if DATABASE_URL.startswith("sqlite")
    else {}
)

engine = create_engine(DATABASE_URL, **_engine_kwargs)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
