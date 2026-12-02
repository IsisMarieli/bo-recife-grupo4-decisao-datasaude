"""Configuração compartilhada dos testes da API.

Aponta a aplicação para um banco SQLite isolado (arquivo temporário, apagado
antes e depois da suíte) em vez do PostgreSQL de produção, e popula esse
banco com os mesmos dados de referência/demonstrativos usados localmente
(`app.seed`), garantindo que os testes rodem sem depender do Docker Compose.

O arquivo é removido ANTES de importar `app.*` (e não depois): `app.main`
já roda `Base.metadata.create_all` no momento do import, então apagar o
arquivo só depois disso apagaria o banco por baixo de uma conexão (via
StaticPool) que já estava aberta nele.
"""
import os
from pathlib import Path

TEST_DB_PATH = Path(__file__).resolve().parent / "_test_saude_estrategica.db"
if TEST_DB_PATH.exists():
    TEST_DB_PATH.unlink()

os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB_PATH}"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.database import SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402  (import cria as tabelas no banco de teste)
from app.seed import seed  # noqa: E402


@pytest.fixture(scope="session", autouse=True)
def banco_de_teste():
    db = SessionLocal()
    try:
        seed(db)
    finally:
        db.close()

    yield

    engine.dispose()
    if TEST_DB_PATH.exists():
        TEST_DB_PATH.unlink()


@pytest.fixture()
def client():
    with TestClient(app) as test_client:
        yield test_client
