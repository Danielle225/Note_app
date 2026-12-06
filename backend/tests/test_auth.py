"""Authentification : inscription, connexion et accès protégé."""
from conftest import API, PASSWORD


def test_register_then_login(client):
    response = client.post(f"{API}/auth/register", json={"email": "new@example.com", "mot_de_passe": PASSWORD})
    assert response.status_code == 201
    assert response.json()["user"]["email"] == "new@example.com"

    response = client.post(f"{API}/auth/login", json={"email": "new@example.com", "mot_de_passe": PASSWORD})
    assert response.status_code == 200
    assert response.json()["token_type"] == "bearer"


def test_duplicate_email_is_rejected(client, alice):
    response = client.post(f"{API}/auth/register", json={"email": "alice@example.com", "mot_de_passe": PASSWORD})
    assert response.status_code == 400


def test_short_password_is_rejected(client):
    response = client.post(f"{API}/auth/register", json={"email": "court@example.com", "mot_de_passe": "1234"})
    assert response.status_code == 422


def test_wrong_password_returns_401_with_message(client, alice):
    """Le frontend (bug 6) doit afficher ce message au lieu de recharger la page."""
    response = client.post(f"{API}/auth/login", json={"email": "alice@example.com", "mot_de_passe": "mauvais"})

    assert response.status_code == 401
    assert response.json()["detail"] == "Identifiants invalides."


def test_protected_routes_require_token(client):
    assert client.get(f"{API}/notes/notes/").status_code == 401
    assert client.get(f"{API}/auth/me").status_code == 401


def test_invalid_token_is_rejected(client):
    response = client.get(f"{API}/notes/notes/", headers={"Authorization": "Bearer jeton-invalide"})
    assert response.status_code == 401


def test_me_returns_current_user(client, alice):
    response = client.get(f"{API}/auth/me", headers=alice)
    assert response.status_code == 200
    assert response.json()["email"] == "alice@example.com"
