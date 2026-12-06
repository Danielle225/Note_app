"""
Configuration des tests : base SQLite en mémoire, isolée pour chaque test.

Les variables d'environnement sont fixées AVANT l'import de l'application,
pour que la base Neon définie dans .env ne soit jamais utilisée.
"""
import os
import sys

os.environ["DATABASE_URL"] = "sqlite://"
os.environ["SECRET_KEY"] = "cle-de-test-uniquement"

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

import models  # noqa: F401 - enregistre tous les modèles dans Base.metadata
from database.database import Base, get_db
from main import app

API = "/api/v1"
PASSWORD = "MotDePasse123!"


@pytest.fixture()
def client():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSession = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    def override_get_db():
        db = TestingSession()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)
    engine.dispose()


def register_and_login(client: TestClient, email: str) -> dict:
    """Crée un compte et renvoie les en-têtes d'authentification."""
    response = client.post(f"{API}/auth/register", json={"email": email, "mot_de_passe": PASSWORD})
    assert response.status_code == 201, response.text
    response = client.post(f"{API}/auth/login", json={"email": email, "mot_de_passe": PASSWORD})
    assert response.status_code == 200, response.text
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


@pytest.fixture()
def alice(client):
    return register_and_login(client, "alice@example.com")


@pytest.fixture()
def bob(client):
    return register_and_login(client, "bob@example.com")


@pytest.fixture()
def eve(client):
    return register_and_login(client, "eve@example.com")


def create_note(client: TestClient, headers: dict, **overrides) -> dict:
    payload = {"titre": "Note d'Alice", "contenu": "Contenu confidentiel", "visibilite": "prive", "tags": []}
    payload.update(overrides)
    response = client.post(f"{API}/notes/notes/", json=payload, headers=headers)
    assert response.status_code == 201, response.text
    return response.json()


def share(client: TestClient, headers: dict, note_id: int, email: str, permission: str = "read"):
    return client.post(
        f"{API}/sharing/{note_id}/share/{email}",
        params={"permission": permission},
        headers=headers,
    )
